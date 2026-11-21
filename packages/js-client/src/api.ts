import type { BlockkitClient, BlockkitErrorShape } from './types'

/**
 * Where the elements send requests when `api-url` isn't set.
 * TODO: placeholder until the public API origin is decided.
 */
export const DEFAULT_API_URL = 'https://api.getblockkit.com'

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
	/** The client token the merchant's server got from the API; sent as a bearer token. */
	token: string
	/** Origin of the API, without a trailing slash. Defaults to `DEFAULT_API_URL`. */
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

/** The BlockKit API over HTTP, authenticated with the client token. */
export const createClient = (options: CreateClientOptions): BlockkitClient => {
	return {
		getCheckoutSession: () => {
			return request(options, 'GET', '/v1/checkout/session')
		},
		pay: (input) => {
			return request(options, 'POST', '/v1/checkout/payment', input)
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

/** Sends one request and returns its JSON body, or throws a `BlockkitError`. */
async function request<T>(
	options: CreateClientOptions,
	method: 'GET' | 'POST',
	path: string,
	body?: unknown,
): Promise<T> {
	const origin = (options.apiUrl || DEFAULT_API_URL).replace(/\/+$/, '')
	const send = options.fetch ?? globalThis.fetch.bind(globalThis)
	let response: Response

	try {
		response = await send(`${origin}${path}`, {
			method,
			headers: {
				accept: 'application/json',
				authorization: `Bearer ${options.token}`,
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
