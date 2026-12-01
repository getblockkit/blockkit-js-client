import { describe, expect, it, vi } from 'vitest'
import {
	BlockkitError,
	createClient,
	DEFAULT_CHECKOUT_API_URL,
	DEFAULT_PORTAL_API_URL,
	toBlockkitError,
} from '../src/api'
import { PaymentSourceType, PlayerSignInProvider } from '../src/enums'

const json = (body: unknown, init?: ResponseInit) => {
	return new Response(JSON.stringify(body), {
		headers: { 'content-type': 'application/json' },
		...init,
	})
}

const fetchReturning = (response: Response) => {
	return vi.fn<typeof globalThis.fetch>(async () => {
		return response.clone()
	})
}

describe('BlockkitError', () => {
	it('carries the code, message and diagnostics ID', () => {
		const error = new BlockkitError({ code: 'x', message: 'Nope', diagnosticsId: 'd1' })

		expect(error).toBeInstanceOf(Error)
		expect(error).toMatchObject({
			name: 'BlockkitError',
			code: 'x',
			message: 'Nope',
			diagnosticsId: 'd1',
		})
	})
})

describe('toBlockkitError', () => {
	it('returns a BlockkitError unchanged', () => {
		const error = new BlockkitError({ code: 'x', message: 'Nope' })

		expect(toBlockkitError(error)).toBe(error)
	})

	it('wraps an Error', () => {
		expect(toBlockkitError(new Error('boom'))).toMatchObject({
			code: 'unknown_error',
			message: 'boom',
		})
	})

	it('wraps anything else with a generic message', () => {
		expect(toBlockkitError('boom')).toMatchObject({
			code: 'unknown_error',
			message: 'Something went wrong.',
		})
	})
})

describe('createClient', () => {
	describe('getCheckoutSession', () => {
		it('posts the query to the API’s /graphql and returns the session', async () => {
			const session = {
				id: 'checkout_session_1',
				mollie: { profileId: 'pfl_test', testmode: true },
			}
			const paymentMethods = {
				visa: { enabled: false },
				mastercard: { enabled: true },
				cartesBancaires: { enabled: false },
			}
			const lines = [
				{
					priceId: 'price_1',
					productLabel: 'Rank',
					variantLabel: 'Gold',
					thumbnailUrl: 'https://cdn.test/gold.png',
					quantity: 1,
					amount: 999,
				},
				{
					priceId: 'price_2',
					productLabel: 'Diamond crate',
					variantLabel: 'Diamond crate',
					thumbnailUrl: null,
					quantity: 2,
					amount: 500,
				},
			]
			const fetch = fetchReturning(
				json({ data: { checkoutSession: { ...session, lines, paymentMethods } } }),
			)
			const client = createClient({ apiUrl: 'https://api.test/', fetch })

			await expect(client.getCheckoutSession('checkout_session_1')).resolves.toEqual({
				...session,
				lines: [
					{
						priceId: 'price_1',
						label: 'Rank · Gold',
						thumbnailUrl: 'https://cdn.test/gold.png',
						quantity: 1,
						amount: 999,
					},
					{
						priceId: 'price_2',
						label: 'Diamond crate',
						thumbnailUrl: null,
						quantity: 2,
						amount: 500,
					},
				],
				acceptsCards: true,
			})

			const [url, init] = fetch.mock.calls[0] ?? []
			expect(url).toBe('https://api.test/graphql')
			expect(init?.method).toBe('POST')
			expect(JSON.parse(String(init?.body)).variables).toEqual({ id: 'checkout_session_1' })
		})

		it('uses the default checkout origin', async () => {
			const fetch = fetchReturning(json({ data: { checkoutSession: null } }))

			await createClient({ fetch }).getCheckoutSession('x')

			expect(fetch.mock.calls[0]?.[0]).toBe(`${DEFAULT_CHECKOUT_API_URL}/graphql`)
		})

		it('sends the token as a bearer token only when there is one', async () => {
			const fetch = fetchReturning(json({ data: { checkoutSession: null } }))

			await createClient({ fetch, token: 'abc' }).getCheckoutSession('x')
			await createClient({ fetch }).getCheckoutSession('x')

			expect(new Headers(fetch.mock.calls[0]?.[1]?.headers).get('authorization')).toBe('Bearer abc')
			expect(new Headers(fetch.mock.calls[1]?.[1]?.headers).has('authorization')).toBe(false)
		})

		it('throws the GraphQL error’s code, message and diagnostics ID', async () => {
			const fetch = fetchReturning(
				json({
					errors: [
						{
							message: 'Gone',
							extensions: { code: 'CHECKOUT_SESSION_NOT_FOUND', diagnosticsId: 'trace-1' },
						},
					],
				}),
			)

			await expect(createClient({ fetch }).getCheckoutSession('x')).rejects.toMatchObject({
				code: 'CHECKOUT_SESSION_NOT_FOUND',
				message: 'Gone',
				diagnosticsId: 'trace-1',
			})
		})

		it('falls back to the HTTP status when the body is not GraphQL', async () => {
			const fetch = fetchReturning(new Response('bad gateway', { status: 502 }))

			await expect(createClient({ fetch }).getCheckoutSession('x')).rejects.toMatchObject({
				code: 'http_502',
			})
		})

		it('throws network_error when fetch rejects', async () => {
			const fetch = vi.fn<typeof globalThis.fetch>(async () => {
				throw new TypeError('offline')
			})

			await expect(createClient({ fetch }).getCheckoutSession('x')).rejects.toMatchObject({
				code: 'network_error',
			})
		})
	})

	describe('getPaymentMethods', () => {
		it('has no saved cards or wallets yet', async () => {
			await expect(createClient({}).getPaymentMethods('x')).resolves.toEqual({
				savedCards: [],
				wallets: [],
			})
		})
	})

	describe('createPayment', () => {
		it('sends a card token and returns the payment', async () => {
			const result = { transactionId: 't1', redirectUrl: null }
			const fetch = fetchReturning(json({ data: { createPayment: result } }))

			await expect(
				createClient({ fetch }).createPayment({
					checkoutSessionId: 's1',
					source: { type: PaymentSourceType.CardToken, token: 'tok_1' },
				}),
			).resolves.toEqual(result)

			expect(JSON.parse(String(fetch.mock.calls[0]?.[1]?.body)).variables).toEqual({
				input: { checkoutSessionId: 's1', token: 'tok_1' },
			})
		})

		it('refuses other sources without calling the API', async () => {
			const fetch = vi.fn<typeof globalThis.fetch>()

			await expect(
				createClient({ fetch }).createPayment({
					checkoutSessionId: 's1',
					source: { type: PaymentSourceType.SavedCard, savedCardId: 'c1' },
				}),
			).rejects.toMatchObject({ code: 'payment_method_unsupported' })
			expect(fetch).not.toHaveBeenCalled()
		})
	})

	describe('getPayment', () => {
		it('renames id to transactionId', async () => {
			const fetch = fetchReturning(
				json({
					data: {
						transaction: { id: 't1', status: 'OK', amount: 100, currency: 'EUR', network: null },
					},
				}),
			)

			await expect(createClient({ fetch }).getPayment('t1')).resolves.toEqual({
				transactionId: 't1',
				status: 'OK',
				amount: 100,
				currency: 'EUR',
				network: null,
			})
		})

		it('is null when there is no such transaction', async () => {
			const fetch = fetchReturning(json({ data: { transaction: null } }))

			await expect(createClient({ fetch }).getPayment('t1')).resolves.toBeNull()
		})
	})

	describe('playerSignInUrl', () => {
		it('points at the provider’s authorize route on the API origin', () => {
			const url = new URL(
				createClient({ apiUrl: 'https://api.test//' }).playerSignInUrl({
					shopId: 'shop_1',
					provider: PlayerSignInProvider.Microsoft,
					checkoutSessionId: 's1',
					returnUrl: 'https://shop.test/checkout',
				}),
			)

			expect(url.origin).toBe('https://api.test')
			expect(url.pathname).toBe('/players/oauth/shop_1/microsoft/authorize')
			expect(url.searchParams.get('checkout_session_id')).toBe('s1')
			expect(url.searchParams.get('redirect_url')).toBe('https://shop.test/checkout')
		})
	})

	describe('portal calls', () => {
		it('gets the portal session from its own origin', async () => {
			const session = { player: { id: 'p', name: 'Alex' }, subscriptions: [], purchases: [] }
			const fetch = fetchReturning(json(session))

			await expect(createClient({ fetch, token: 't' }).getPortalSession()).resolves.toEqual(session)

			expect(fetch.mock.calls[0]?.[0]).toBe(`${DEFAULT_PORTAL_API_URL}/v1/portal/session`)
			expect(fetch.mock.calls[0]?.[1]?.method).toBe('GET')
		})

		it('posts a cancel with the ID encoded', async () => {
			const fetch = fetchReturning(json({ id: 'a/b' }))

			await createClient({ fetch, apiUrl: 'https://api.test' }).cancelSubscription('a/b')

			expect(fetch.mock.calls[0]?.[0]).toBe('https://api.test/v1/portal/subscriptions/a%2Fb/cancel')
			expect(fetch.mock.calls[0]?.[1]?.method).toBe('POST')
		})

		it('reads { error } from a failed response', async () => {
			const fetch = fetchReturning(
				json({ error: { code: 'nope', message: 'No', diagnosticsId: 'd' } }, { status: 403 }),
			)

			await expect(createClient({ fetch }).getPortalSession()).rejects.toMatchObject({
				code: 'nope',
				message: 'No',
				diagnosticsId: 'd',
			})
		})

		it('falls back to the status when the error body is empty', async () => {
			const fetch = fetchReturning(new Response('', { status: 500 }))

			await expect(createClient({ fetch }).getPortalSession()).rejects.toMatchObject({
				code: 'http_500',
			})
		})

		it('throws network_error when fetch rejects', async () => {
			const fetch = vi.fn<typeof globalThis.fetch>(async () => {
				throw new TypeError('offline')
			})

			await expect(createClient({ fetch }).getPortalSession()).rejects.toMatchObject({
				code: 'network_error',
			})
		})
	})
})
