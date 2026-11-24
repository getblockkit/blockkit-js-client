import { cookies } from 'next/headers'
import { cache } from 'react'
import { CART_COOKIE, type SortFilterItem } from '@/lib/constants'
import {
	COLLECTIONS_QUERY,
	CREATE_CHECKOUT_SESSION_MUTATION,
	CREATE_PAYMENT_MUTATION,
	PRODUCTS_QUERY,
	TRANSACTION_QUERY,
} from './queries'
import type { Cart, CartItem, Collection, Menu, PriceInterval, Product } from './types'

/**
 * The storefront's side of the BlockKit headless API. It runs on the server only: it signs in
 * with the merchant's API credentials, which must never reach the browser.
 */

/** Header that picks the shop an API call acts on. */
const SHOP_ID_HEADER = 'X-BlockKit-Shop-Id'

/** How long the catalog is reused before it's fetched again. */
const CATALOG_TTL_MS = 60_000

/** Renew the access token this long before it expires, so a request never carries a stale one. */
const TOKEN_EXPIRY_MARGIN_MS = 30_000

/** Characters that aren't letters or digits, collapsed into one `-` in a slug. */
const NON_ALPHANUMERIC_REGEX = /[^a-z0-9]+/g

/** Dashes at the start or end of a slug. */
const EDGE_DASHES_REGEX = /^-+|-+$/g

/** Combining marks left by NFKD normalization, e.g. the accent of `é`. */
const COMBINING_MARKS_REGEX = /[̀-ͯ]/g

/** Trailing slashes on an origin. */
const TRAILING_SLASHES_REGEX = /\/+$/

/** An error answered by the BlockKit API, with its `extensions.code`. */
export class BlockkitApiError extends Error {
	readonly code: string
	readonly diagnosticsId?: string

	constructor(code: string, message: string, diagnosticsId?: string) {
		super(message)
		this.name = 'BlockkitApiError'
		this.code = code
		this.diagnosticsId = diagnosticsId
	}
}

/** The storefront's settings, from the environment (see `.env.example`). */
export function blockkitConfig() {
	return {
		apiUrl: (process.env.BLOCKKIT_API_URL || 'http://localhost:8787').replace(
			TRAILING_SLASHES_REGEX,
			'',
		),
		clientId: process.env.BLOCKKIT_CLIENT_ID ?? '',
		clientSecret: process.env.BLOCKKIT_CLIENT_SECRET ?? '',
		shopId: process.env.BLOCKKIT_SHOP_ID ?? '',
		currency: process.env.BLOCKKIT_CURRENCY || 'EUR',
		mollieProfileId: process.env.BLOCKKIT_MOLLIE_PROFILE_ID ?? '',
		mollieTestmode: process.env.BLOCKKIT_MOLLIE_TESTMODE !== 'false',
	}
}

/** Throws a readable error when a variable the API calls need is missing. */
function assertConfigured(config: ReturnType<typeof blockkitConfig>): void {
	const missing = [
		['BLOCKKIT_CLIENT_ID', config.clientId],
		['BLOCKKIT_CLIENT_SECRET', config.clientSecret],
		['BLOCKKIT_SHOP_ID', config.shopId],
	]
		.filter(([, value]) => {
			return !value
		})
		.map(([name]) => {
			return name
		})

	if (missing.length) {
		throw new Error(
			`Set ${missing.join(', ')} in apps/commerce/.env.development.local (see .env.example), or as Worker vars to load the shop.`,
		)
	}
}

/** The access token for the API credentials, reused until shortly before it expires. */
let accessToken: { value: string; expiresAt: number } | undefined

/** Gets an access token with the client credentials grant at the OpenAuth issuer's `/token`. */
async function getAccessToken(): Promise<string> {
	if (accessToken && accessToken.expiresAt > Date.now()) {
		return accessToken.value
	}

	const config = blockkitConfig()
	assertConfigured(config)

	const response = await fetch(`${config.apiUrl}/token`, {
		method: 'POST',
		headers: { 'content-type': 'application/x-www-form-urlencoded' },
		body: new URLSearchParams({
			grant_type: 'client_credentials',
			provider: 'api_credentials',
			client_id: config.clientId,
			client_secret: config.clientSecret,
		}),
		cache: 'no-store',
	})
	const body = (await response.json().catch(() => {
		return {}
	})) as { access_token?: string; expires_in?: number; error_description?: string }

	if (!response.ok || !body.access_token) {
		throw new BlockkitApiError(
			'UNAUTHENTICATED',
			`Signing in with the API credentials failed: ${body.error_description ?? `HTTP ${response.status}`}.`,
		)
	}

	accessToken = {
		value: body.access_token,
		expiresAt: Date.now() + (body.expires_in ?? 300) * 1000 - TOKEN_EXPIRY_MARGIN_MS,
	}

	return accessToken.value
}

type GraphQLResponse<T> = {
	data?: T | null
	errors?: { message: string; extensions?: { code?: string; diagnosticsId?: string } }[]
}

/**
 * Sends one GraphQL operation to the API for the configured shop and returns its data. With
 * `authenticated` (the default) it carries the API credentials' token, and retries once with a
 * new token if the old one was refused.
 */
export async function blockkitFetch<T>({
	query,
	variables,
	authenticated = true,
	retried = false,
}: {
	query: string
	variables?: Record<string, unknown>
	authenticated?: boolean
	retried?: boolean
}): Promise<T> {
	const config = blockkitConfig()
	const headers: Record<string, string> = {
		accept: 'application/json',
		'content-type': 'application/json',
	}

	if (authenticated) {
		headers.authorization = `Bearer ${await getAccessToken()}`
		headers[SHOP_ID_HEADER] = config.shopId
	}

	let response: Response
	try {
		response = await fetch(`${config.apiUrl}/graphql`, {
			method: 'POST',
			headers,
			body: JSON.stringify({ query, variables }),
			cache: 'no-store',
		})
	} catch {
		throw new BlockkitApiError(
			'network_error',
			`Could not reach the BlockKit API at ${config.apiUrl}. Is the backend running?`,
		)
	}

	const payload = (await response.json().catch(() => {
		return undefined
	})) as GraphQLResponse<T> | undefined
	const [error] = payload?.errors ?? []

	if (error?.extensions?.code === 'UNAUTHENTICATED' && authenticated && !retried) {
		accessToken = undefined

		return blockkitFetch({ query, variables, authenticated, retried: true })
	}

	if (error || !response.ok || !payload?.data) {
		throw new BlockkitApiError(
			error?.extensions?.code ?? `http_${response.status}`,
			error?.message ?? 'The BlockKit API answered with an error.',
			error?.extensions?.diagnosticsId,
		)
	}

	return payload.data
}

/** A Relay connection page, as the list queries return it. */
type Connection<T> = {
	edges: { node: T }[]
	pageInfo: { hasNextPage: boolean; endCursor: string | null }
}

/** Fetches every page of a connection by following `endCursor`. */
async function fetchAll<T, K extends string>(query: string, field: K): Promise<T[]> {
	const nodes: T[] = []
	let after: string | null = null

	do {
		const data: Record<K, Connection<T>> = await blockkitFetch({ query, variables: { after } })
		const page = data[field]

		nodes.push(
			...page.edges.map((edge) => {
				return edge.node
			}),
		)
		after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null
	} while (after)

	return nodes
}

type ApiProduct = {
	id: string
	label: string
	description: string
	createdAt: string
	thumbnails: { url: string }[]
	collections: { id: string }[]
	prices: {
		id: string
		currency: string
		amount: number
		interval: PriceInterval | null
		intervalCount: number | null
	}[]
}

type ApiCollection = {
	id: string
	label: string
	description: string
}

/** A label as a URL slug, e.g. `Gold Rank (30 days)` → `gold-rank-30-days`. */
function slugify(label: string): string {
	return (
		label
			.normalize('NFKD')
			.replace(COMBINING_MARKS_REGEX, '')
			.toLowerCase()
			.replace(NON_ALPHANUMERIC_REGEX, '-')
			.replace(EDGE_DASHES_REGEX, '') || 'item'
	)
}

/** A unique slug per item, in order: a repeated label gets `-2`, `-3`, and so on. */
function assignHandles<T extends { label: string }>(items: T[]): (T & { handle: string })[] {
	const seen = new Map<string, number>()

	return items.map((item) => {
		const slug = slugify(item.label)
		const count = (seen.get(slug) ?? 0) + 1
		seen.set(slug, count)

		return { ...item, handle: count === 1 ? slug : `${slug}-${count}` }
	})
}

/** A product as the store shows it, or null when it has no price in the store's currency. */
function reshapeProduct(
	product: ApiProduct & { handle: string },
	currency: string,
): Product | null {
	const price = product.prices.find((candidate) => {
		return candidate.currency === currency
	})

	if (!price) {
		return null
	}

	const images = product.thumbnails.map((thumbnail) => {
		return { url: thumbnail.url, altText: product.label }
	})

	return {
		id: product.id,
		handle: product.handle,
		title: product.label,
		description: product.description,
		featuredImage: images[0] ?? null,
		images,
		price: {
			id: price.id,
			amount: price.amount,
			currencyCode: price.currency,
			interval: price.interval,
			intervalCount: price.intervalCount,
		},
		collectionIds: product.collections.map((collection) => {
			return collection.id
		}),
		createdAt: product.createdAt,
	}
}

/** The shop's catalog: its collections and the products sold in the store's currency. */
type Catalog = { products: Product[]; collections: Collection[] }

/** The catalog, shared by requests for `CATALOG_TTL_MS`. */
let catalogCache: { catalog: Catalog; fetchedAt: number } | undefined

/** Fetches the whole catalog. A shop's catalog is small, so the store filters and sorts it itself. */
async function fetchCatalog(): Promise<Catalog> {
	const { currency } = blockkitConfig()
	const [apiProducts, apiCollections] = await Promise.all([
		fetchAll<ApiProduct, 'products'>(PRODUCTS_QUERY, 'products'),
		fetchAll<ApiCollection, 'collections'>(COLLECTIONS_QUERY, 'collections'),
	])

	const products = assignHandles(apiProducts)
		.map((product) => {
			return reshapeProduct(product, currency)
		})
		.filter((product): product is Product => {
			return product !== null
		})
	const collections = assignHandles(apiCollections).map((collection) => {
		return {
			id: collection.id,
			handle: collection.handle,
			title: collection.label,
			description: collection.description,
			path: `/search/${collection.handle}`,
		}
	})

	return { products, collections }
}

/**
 * The catalog, from the cache while it's fresh. `cache` shares one fetch between the components of
 * a request; across requests only the finished catalog is shared, never a pending fetch, because a
 * Worker can't hand one request's I/O to another.
 */
const getCatalog = cache(async (): Promise<Catalog> => {
	if (catalogCache && Date.now() - catalogCache.fetchedAt <= CATALOG_TTL_MS) {
		return catalogCache.catalog
	}

	const catalog = await fetchCatalog()
	catalogCache = { catalog, fetchedAt: Date.now() }

	return catalog
})

/** Sorts products by a sort option of the search page. `RELEVANCE` keeps the API's order. */
function sortProducts(products: Product[], sort?: Pick<SortFilterItem, 'sortKey' | 'reverse'>) {
	if (!sort || sort.sortKey === 'RELEVANCE') {
		return products
	}

	const sorted = [...products].sort((a, b) => {
		return sort.sortKey === 'PRICE'
			? a.price.amount - b.price.amount
			: a.createdAt.localeCompare(b.createdAt)
	})

	return sort.reverse ? sorted.reverse() : sorted
}

/** Products whose title or description contains `query`, case-insensitively, sorted. */
export async function getProducts({
	query,
	sortKey,
	reverse,
}: {
	query?: string
	sortKey?: SortFilterItem['sortKey']
	reverse?: boolean
} = {}): Promise<Product[]> {
	const { products } = await getCatalog()
	const needle = query?.trim().toLowerCase()
	const matches = needle
		? products.filter((product) => {
				return (
					product.title.toLowerCase().includes(needle) ||
					product.description.toLowerCase().includes(needle)
				)
			})
		: products

	return sortProducts(matches, sortKey ? { sortKey, reverse: Boolean(reverse) } : undefined)
}

export async function getProduct(handle: string): Promise<Product | undefined> {
	const { products } = await getCatalog()

	return products.find((product) => {
		return product.handle === handle
	})
}

/** Products that share a collection with the product, for the product page's related row. */
export async function getProductRecommendations(productId: string): Promise<Product[]> {
	const { products } = await getCatalog()
	const product = products.find((candidate) => {
		return candidate.id === productId
	})

	if (!product) {
		return []
	}

	return products.filter((candidate) => {
		return (
			candidate.id !== productId &&
			candidate.collectionIds.some((id) => {
				return product.collectionIds.includes(id)
			})
		)
	})
}

export async function getCollections(): Promise<Collection[]> {
	const { collections } = await getCatalog()

	return collections
}

export async function getCollection(handle: string): Promise<Collection | undefined> {
	const { collections } = await getCatalog()

	return collections.find((collection) => {
		return collection.handle === handle
	})
}

export async function getCollectionProducts({
	collection,
	sortKey,
	reverse,
}: {
	collection: string
	sortKey?: SortFilterItem['sortKey']
	reverse?: boolean
}): Promise<Product[]> {
	const [found, { products }] = await Promise.all([getCollection(collection), getCatalog()])

	if (!found) {
		return []
	}

	const inCollection = products.filter((product) => {
		return product.collectionIds.includes(found.id)
	})

	return sortProducts(inCollection, sortKey ? { sortKey, reverse: Boolean(reverse) } : undefined)
}

/** The navbar's links: the shop's first three collections. */
export async function getMenu(): Promise<Menu[]> {
	const collections = await getCollections()

	return collections.slice(0, 3).map((collection) => {
		return { title: collection.title, path: collection.path }
	})
}

/** A cart line as the `cart` cookie stores it. */
export type CartCookieLine = { priceId: string; quantity: number }

/** Reads the `cart` cookie, ignoring a malformed one. */
export async function readCartCookie(): Promise<CartCookieLine[]> {
	const raw = (await cookies()).get(CART_COOKIE)?.value

	if (!raw) {
		return []
	}

	try {
		const lines: unknown = JSON.parse(raw)

		return Array.isArray(lines) ? lines.filter(isCartCookieLine) : []
	} catch {
		return []
	}
}

/** Whether a value read from the cookie is a valid cart line. */
function isCartCookieLine(value: unknown): value is CartCookieLine {
	const line = value as Partial<CartCookieLine> | null

	return (
		typeof line?.priceId === 'string' &&
		typeof line.quantity === 'number' &&
		Number.isInteger(line.quantity) &&
		line.quantity > 0
	)
}

/** The cart from the `cart` cookie, with its products. Lines whose price left the catalog are dropped. */
export async function getCart(): Promise<Cart> {
	const { currency } = blockkitConfig()
	const [lines, { products }] = await Promise.all([readCartCookie(), getCatalog()])
	const items: CartItem[] = []

	for (const line of lines) {
		const product = products.find((candidate) => {
			return candidate.price.id === line.priceId
		})

		if (product) {
			items.push({
				priceId: line.priceId,
				quantity: line.quantity,
				cost: { amount: product.price.amount * line.quantity, currencyCode: currency },
				product: {
					id: product.id,
					handle: product.handle,
					title: product.title,
					featuredImage: product.featuredImage,
					price: product.price,
				},
			})
		}
	}

	return {
		lines: items,
		totalQuantity: items.reduce((sum, item) => {
			return sum + item.quantity
		}, 0),
		totalAmount: {
			amount: items.reduce((sum, item) => {
				return sum + item.cost.amount
			}, 0),
			currencyCode: currency,
		},
	}
}

/** Creates a checkout session for the cart; the player pays it in `<blockkit-checkout>`. */
export async function createCheckoutSession(
	lines: CartCookieLine[],
	redirectUrl: string,
): Promise<string> {
	const data = await blockkitFetch<{ createCheckoutSession: { id: string } }>({
		query: CREATE_CHECKOUT_SESSION_MUTATION,
		variables: { input: { lines, redirectUrl } },
	})

	return data.createCheckoutSession.id
}

/** Pays a checkout session with a card token from Mollie Components. */
export async function createPayment(input: {
	checkoutSessionId: string
	token: string
}): Promise<{ transactionId: string; redirectUrl: string | null }> {
	const data = await blockkitFetch<{
		createPayment: { transactionId: string; redirectUrl: string | null }
	}>({ query: CREATE_PAYMENT_MUTATION, variables: { input }, authenticated: false })

	return data.createPayment
}

/** A payment's transaction, or null if there is none. */
export async function getTransaction(id: string) {
	const data = await blockkitFetch<{
		transaction: {
			id: string
			status: string
			amount: number
			currency: string
			network: string | null
		} | null
	}>({ query: TRANSACTION_QUERY, variables: { id } })

	return data.transaction
}
