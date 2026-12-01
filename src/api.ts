import { Network, PaymentSourceType } from './enums'
import {
	ApplyCartCouponDocument,
	type ApplyCartCouponMutation,
	type CheckoutSessionFieldsFragment,
	CreateCartDocument,
	CreateCartLineDocument,
	type CreateCartLineMutation,
	type CreateCartMutation,
	CreatePaymentDocument,
	type CreatePaymentMutation,
	DecreaseCartLineQuantityDocument,
	type DecreaseCartLineQuantityMutation,
	DeleteCartDocument,
	DeleteCartLineDocument,
	type DeleteCartLineMutation,
	type DeleteCartMutation,
	GetCheckoutSessionDocument,
	type GetCheckoutSessionQuery,
	GetTransactionDocument,
	type GetTransactionQuery,
	IncreaseCartLineQuantityDocument,
	type IncreaseCartLineQuantityMutation,
	PaymentMethod,
	RemoveCartCouponDocument,
	type RemoveCartCouponMutation,
} from './graphql/generated/checkout/graphql'
import type {
	BlockkitClient,
	BlockkitErrorShape,
	CheckoutLine,
	CheckoutSession,
	PlayerSignInUrlInput,
} from './types'

/** The card network or wallet of each payment method a checkout can pay with; others have none. */
const NETWORK_BY_PAYMENT_METHOD: Partial<Record<PaymentMethod, Network>> = {
	[PaymentMethod.Visa]: Network.Visa,
	[PaymentMethod.Mastercard]: Network.Mastercard,
	[PaymentMethod.ApplePay]: Network.ApplePay,
	[PaymentMethod.GooglePay]: Network.GooglePay,
	[PaymentMethod.MbWay]: Network.MbWay,
}

/**
 * Where `<blockkit-checkout>` sends requests when `api-url` isn't set: the origin of the checkout API.
 * TODO: placeholder until the public origin is decided.
 */
export const DEFAULT_CHECKOUT_API_URL = 'https://checkout.api.getblockkit.com'

/**
 * Where `<blockkit-player-portal>` sends requests when `api-url` isn't set: the origin of the player portal API.
 * TODO: placeholder until the public origin is decided.
 */
export const DEFAULT_PORTAL_API_URL = 'https://portal.api.getblockkit.com'

/** Path every GraphQL API answers at on its origin. */
const GRAPHQL_PATH = '/graphql'

/** Trailing slashes on an origin. */
const TRAILING_SLASHES_REGEX = /\/+$/

/** An error from the BlockKit API or the network. */
export class BlockkitError extends Error implements BlockkitErrorShape {
	/** Stable machine-readable code, e.g. `card_declined` or `network_error`. */
	readonly code: string
	/** ID to quote to support. */
	readonly diagnosticsId?: string

	constructor(shape: BlockkitErrorShape) {
		super(shape.message)
		this.name = 'BlockkitError'
		this.code = shape.code
		this.diagnosticsId = shape.diagnosticsId
	}
}

/** Options for `createClient`. */
export interface CreateClientOptions {
	/**
	 * The client token the merchant's server got from the API, sent as a bearer token. The checkout
	 * needs none: its checkout session ID is what authorizes it.
	 */
	token?: string
	/**
	 * Origin of the API the element talks to (the checkout API for the checkout, the portal API for
	 * the portal), without a trailing slash. Defaults to `DEFAULT_CHECKOUT_API_URL` or
	 * `DEFAULT_PORTAL_API_URL`.
	 */
	apiUrl?: string
	/** Replaces `fetch`, for tests. */
	fetch?: typeof fetch
}

/** Turns anything thrown into a `BlockkitError`, so callers can rely on `code` and `message`. */
export const toBlockkitError = (error: unknown): BlockkitError => {
	if (error instanceof BlockkitError) {
		return error
	}

	return new BlockkitError({
		code: 'unknown_error',
		message: error instanceof Error ? error.message : 'Something went wrong.',
	})
}

/** A cart line from the API, named after its product, and its variant when that differs. */
function toCheckoutLine(line: {
	priceId: string
	productLabel: string
	variantLabel: string
	thumbnailUrl?: string | null
	quantity: number
	amount: number
}): CheckoutLine {
	const { productLabel, variantLabel, ...rest } = line
	const label =
		variantLabel && variantLabel !== productLabel
			? `${productLabel} · ${variantLabel}`
			: productLabel

	return { ...rest, label: label || null, thumbnailUrl: line.thumbnailUrl ?? null }
}

/** A checkout session from the API, with its lines named and whether it takes cards. */
function toCheckoutSession(session: CheckoutSessionFieldsFragment): CheckoutSession {
	const { paymentMethods, lines, ...rest } = session

	return {
		...rest,
		lines: lines.map(toCheckoutLine),
		acceptsCards:
			paymentMethods.visa.enabled ||
			paymentMethods.mastercard.enabled ||
			paymentMethods.cartesBancaires.enabled,
	}
}

/** The BlockKit API over HTTP, authenticated with the client token. */
export const createClient = (options: CreateClientOptions): BlockkitClient => {
	return {
		getCheckoutSession: async (checkoutSessionId) => {
			const data = await postGraphQL<GetCheckoutSessionQuery>(options, GetCheckoutSessionDocument, {
				id: checkoutSessionId,
			})

			return data.checkoutSession ? toCheckoutSession(data.checkoutSession) : null
		},
		createCart: async (input) => {
			const data = await postGraphQL<CreateCartMutation>(options, CreateCartDocument, { input })

			return toCheckoutSession(data.createCart)
		},
		createCartLine: async (input) => {
			const data = await postGraphQL<CreateCartLineMutation>(options, CreateCartLineDocument, {
				input,
			})

			return toCheckoutSession(data.createCartLine)
		},
		increaseCartLineQuantity: async (input) => {
			const data = await postGraphQL<IncreaseCartLineQuantityMutation>(
				options,
				IncreaseCartLineQuantityDocument,
				{ input },
			)

			return toCheckoutSession(data.increaseCartLineQuantity)
		},
		decreaseCartLineQuantity: async (input) => {
			const data = await postGraphQL<DecreaseCartLineQuantityMutation>(
				options,
				DecreaseCartLineQuantityDocument,
				{ input },
			)

			return toCheckoutSession(data.decreaseCartLineQuantity)
		},
		deleteCartLine: async (input) => {
			const data = await postGraphQL<DeleteCartLineMutation>(options, DeleteCartLineDocument, {
				input,
			})

			return toCheckoutSession(data.deleteCartLine)
		},
		applyCartCoupon: async (input) => {
			const data = await postGraphQL<ApplyCartCouponMutation>(options, ApplyCartCouponDocument, {
				input,
			})

			return toCheckoutSession(data.applyCartCoupon)
		},
		removeCartCoupon: async (input) => {
			const data = await postGraphQL<RemoveCartCouponMutation>(options, RemoveCartCouponDocument, {
				input,
			})

			return toCheckoutSession(data.removeCartCoupon)
		},
		deleteCart: async (input) => {
			const data = await postGraphQL<DeleteCartMutation>(options, DeleteCartDocument, { input })

			return data.deleteCart
		},
		getPaymentMethods: async () => {
			// The checkout API takes new cards only: it has no saved cards or wallets yet.
			return { savedCards: [], wallets: [] }
		},
		createPayment: async ({ checkoutSessionId, source }) => {
			if (source.type !== PaymentSourceType.CardToken) {
				throw new BlockkitError({
					code: 'payment_method_unsupported',
					message: 'This payment method is not available. Pay with a new card instead.',
				})
			}

			const data = await postGraphQL<CreatePaymentMutation>(options, CreatePaymentDocument, {
				input: { checkoutSessionId, token: source.token },
			})

			return data.createPayment
		},
		getPayment: async (transactionId) => {
			const data = await postGraphQL<GetTransactionQuery>(options, GetTransactionDocument, {
				id: transactionId,
			})

			if (!data.transaction) {
				return null
			}

			const { id, paymentMethod, ...transaction } = data.transaction

			return {
				transactionId: id,
				...transaction,
				network: paymentMethod ? (NETWORK_BY_PAYMENT_METHOD[paymentMethod] ?? null) : null,
			}
		},
		playerSignInUrl: (input) => {
			return toPlayerSignInUrl(apiOrigin(options, DEFAULT_CHECKOUT_API_URL), input)
		},
		getPortalSession: () => {
			return request(options, 'GET', '/v1/portal/session')
		},
		cancelSubscription: (subscriptionId) => {
			return request(
				options,
				'POST',
				`/v1/portal/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`,
			)
		},
	}
}

/** The API origin from the options, or `fallback`, without trailing slashes. */
function apiOrigin(options: CreateClientOptions, fallback: string): string {
	return (options.apiUrl || fallback).replace(TRAILING_SLASHES_REGEX, '')
}

/** The `Authorization` header for the client token, when there is one. */
function authorizationHeader(options: CreateClientOptions): Record<string, string> {
	return options.token ? { authorization: `Bearer ${options.token}` } : {}
}

/** The sign-in route of the checkout API for a provider, e.g. `/players/oauth/<shop>/microsoft/authorize`. */
function toPlayerSignInUrl(origin: string, input: PlayerSignInUrlInput): string {
	const url = new URL(
		`/players/oauth/${encodeURIComponent(input.shopId)}/${input.provider.toLowerCase()}/authorize`,
		origin,
	)
	url.searchParams.set('checkout_session_id', input.checkoutSessionId)
	url.searchParams.set('redirect_url', input.returnUrl)

	return url.toString()
}

/** What a GraphQL server answers: data, or errors with a machine-readable `extensions.code`. */
type GraphQLResponse<T> = {
	data?: T | null
	errors?: { message: string; extensions?: { code?: string; diagnosticsId?: string } }[]
}

/** A GraphQL document as codegen emits it: it prints as its query text. */
type GraphQLDocument = { toString: () => string }

/** Sends one GraphQL operation to the checkout API and returns its data, or throws a `BlockkitError`. */
async function postGraphQL<T>(
	options: CreateClientOptions,
	document: GraphQLDocument,
	variables?: Record<string, unknown>,
): Promise<T> {
	const origin = apiOrigin(options, DEFAULT_CHECKOUT_API_URL)
	const send = options.fetch ?? globalThis.fetch.bind(globalThis)
	let response: Response

	try {
		response = await send(`${origin}${GRAPHQL_PATH}`, {
			method: 'POST',
			headers: {
				accept: 'application/json',
				...authorizationHeader(options),
				'content-type': 'application/json',
			},
			body: JSON.stringify({ query: document.toString(), variables }),
		})
	} catch {
		throw new BlockkitError({
			code: 'network_error',
			message: 'Could not reach the server. Check your connection and try again.',
		})
	}

	const payload = (await response.json().catch(() => {
		return undefined
	})) as GraphQLResponse<T> | undefined

	const [error] = payload?.errors ?? []
	if (error || !response.ok || !payload?.data) {
		throw new BlockkitError({
			code: error?.extensions?.code ?? `http_${response.status}`,
			message: error?.message ?? 'Something went wrong. Please try again.',
			diagnosticsId: error?.extensions?.diagnosticsId,
		})
	}

	return payload.data
}

/** Sends one request and returns its JSON body, or throws a `BlockkitError`. */
async function request<T>(
	options: CreateClientOptions,
	method: 'GET' | 'POST',
	path: string,
	body?: unknown,
): Promise<T> {
	const origin = apiOrigin(options, DEFAULT_PORTAL_API_URL)
	const send = options.fetch ?? globalThis.fetch.bind(globalThis)
	let response: Response

	try {
		response = await send(`${origin}${path}`, {
			method,
			headers: {
				accept: 'application/json',
				...authorizationHeader(options),
				...(body === undefined ? {} : { 'content-type': 'application/json' }),
			},
			body: body === undefined ? undefined : JSON.stringify(body),
		})
	} catch {
		throw new BlockkitError({
			code: 'network_error',
			message: 'Could not reach the server. Check your connection and try again.',
		})
	}

	const payload: unknown = await response.json().catch(() => {
		return undefined
	})

	if (!response.ok) {
		throw new BlockkitError(readErrorShape(payload, response.status))
	}

	return payload as T
}

/** Reads `{ error: { code, message, diagnosticsId } }` from an error body, with a fallback. */
function readErrorShape(payload: unknown, status: number): BlockkitErrorShape {
	const error = (payload as { error?: Partial<BlockkitErrorShape> } | undefined)?.error

	return {
		code: error?.code ?? `http_${status}`,
		message: error?.message ?? 'Something went wrong. Please try again.',
		diagnosticsId: error?.diagnosticsId,
	}
}
