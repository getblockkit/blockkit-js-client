import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/**
 * Preview of `<blockkit-add-to-cart>`, `<blockkit-open-cart>` and `<blockkit-checkout>` as a cart,
 * against the local backend (`npx wrangler dev` in blockkit-backend) and the demo shop's real
 * catalog. Run `npx vite --config vite.preview.config.ts` and open the root page.
 *
 * The cart needs no credentials: the browser creates it with `createCart`. Reading the catalog
 * does, so this server reads it with the demo shop's API credentials, from the package's `.env.local`
 * (copy `.env.example`), and hands the page only what it shows.
 */

/** The package root: the preview's Vite root, and where its `.env.local` lives. */
const PACKAGE_DIRECTORY = fileURLToPath(new URL('.', import.meta.url))

/** Trailing slashes on an origin. */
const TRAILING_SLASHES_REGEX = /\/+$/

const PRODUCTS_QUERY = /* GraphQL */ `
	query PreviewProducts {
		products(first: 50) {
			edges {
				node {
					label
					variants {
						label
						thumbnailUrl
						prices {
							id
							currency
							amount
							interval
						}
					}
				}
			}
		}
	}
`

type Price = { id: string; currency: string; amount: number; interval: string | null }

type ProductsData = {
	products: {
		edges: {
			node: {
				label: string
				variants: { label: string; thumbnailUrl: string | null; prices: Price[] }[]
			}
		}[]
	}
}

/** One thing the preview sells: a variant's one-off price in the shop's currency. */
type PreviewProduct = {
	priceId: string
	label: string
	amount: number
	currency: string
	thumbnailUrl: string | null
}

/** The local backend and the demo shop's credentials. */
type PreviewConfig = {
	apiUrl: string
	clientId: string
	clientSecret: string
	shopId: string
	currency: string
}

/** Reads the shop's settings from the preview's env files. */
function readConfig(mode: string): PreviewConfig {
	const env = loadEnv(mode, PACKAGE_DIRECTORY, 'BLOCKKIT_')

	return {
		apiUrl: (env.BLOCKKIT_API_URL || 'http://localhost:8787').replace(TRAILING_SLASHES_REGEX, ''),
		clientId: env.BLOCKKIT_CLIENT_ID ?? '',
		clientSecret: env.BLOCKKIT_CLIENT_SECRET ?? '',
		shopId: env.BLOCKKIT_SHOP_ID ?? '',
		currency: env.BLOCKKIT_CURRENCY || 'EUR',
	}
}

/** Gets an access token for the API credentials with the client credentials grant. */
async function getAccessToken(config: PreviewConfig): Promise<string> {
	const response = await fetch(`${config.apiUrl}/token`, {
		method: 'POST',
		headers: { 'content-type': 'application/x-www-form-urlencoded' },
		body: new URLSearchParams({
			grant_type: 'client_credentials',
			provider: 'api_credentials',
			client_id: config.clientId,
			client_secret: config.clientSecret,
		}),
	})
	const body = (await response.json().catch(() => {
		return {}
	})) as { access_token?: string; error_description?: string }

	if (!response.ok || !body.access_token) {
		throw new Error(
			`Signing in with the API credentials failed: ${body.error_description ?? `HTTP ${response.status}`}`,
		)
	}

	return body.access_token
}

/** Whether a price is a one-off one in `currency`. */
function isOneOffIn(price: Price, currency: string): boolean {
	return price.currency === currency && !price.interval
}

/** Each variant with a one-off price in the shop's currency, named after its product and itself. */
function toPreviewProducts(data: ProductsData, currency: string): PreviewProduct[] {
	return data.products.edges.flatMap((edge) => {
		const product = edge.node

		return product.variants.flatMap((variant) => {
			const price = variant.prices.find((candidate) => {
				return isOneOffIn(candidate, currency)
			})

			if (!price) {
				return []
			}

			return [
				{
					priceId: price.id,
					label:
						variant.label && variant.label !== product.label
							? `${product.label} · ${variant.label}`
							: product.label,
					amount: price.amount,
					currency: price.currency,
					thumbnailUrl: variant.thumbnailUrl,
				},
			]
		})
	})
}

/** The shop's catalog, read with its API credentials. */
async function readCatalog(config: PreviewConfig): Promise<PreviewProduct[]> {
	const token = await getAccessToken(config)
	const response = await fetch(`${config.apiUrl}/graphql`, {
		method: 'POST',
		headers: {
			'content-type': 'application/json',
			authorization: `Bearer ${token}`,
			'X-BlockKit-Shop-Id': config.shopId,
		},
		body: JSON.stringify({ query: PRODUCTS_QUERY }),
	})
	const payload = (await response.json()) as { data?: ProductsData; errors?: { message: string }[] }

	if (payload.errors?.length || !payload.data) {
		throw new Error(payload.errors?.[0]?.message ?? `HTTP ${response.status}`)
	}

	return toPreviewProducts(payload.data, config.currency)
}

/** Serves `/products`: the shop's ID, the API's origin and what the shop sells. */
function previewCatalogPlugin(mode: string): Plugin {
	return {
		name: 'blockkit-preview-catalog',
		configureServer(server) {
			server.middlewares.use('/products', (_request, response) => {
				const config = readConfig(mode)

				response.setHeader('content-type', 'application/json')
				readCatalog(config)
					.then((products) => {
						response.end(JSON.stringify({ shopId: config.shopId, apiUrl: config.apiUrl, products }))
					})
					.catch((error: unknown) => {
						response.statusCode = 502
						response.end(
							JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
						)
					})
			})
		},
	}
}

export default defineConfig(({ mode }) => {
	return {
		root: PACKAGE_DIRECTORY,
		plugins: [previewCatalogPlugin(mode)],
		server: { port: 5199, strictPort: true },
	}
})
