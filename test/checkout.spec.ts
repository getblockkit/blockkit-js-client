// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BlockkitError } from '../src/api'
import { BlockkitCheckout } from '../src/checkout'
import {
	BlockkitEvent,
	Network,
	PaymentSourceType,
	PlayerSignInProvider,
	Presentation,
	TransactionStatus,
} from '../src/enums'
import type { BlockkitClient, CheckoutSession, Payment } from '../src/types'
import { mountElement, settle } from './helpers'

const session = (overrides: Partial<CheckoutSession> = {}): CheckoutSession => {
	return {
		id: 'checkout_session_1',
		currency: 'EUR',
		amount: 2000,
		subtotalAmount: 2000,
		discountAmount: 0,
		coupon: null,
		expiresAt: '2026-01-05T12:30:00Z',
		lines: [
			{ priceId: 'price_1', quantity: 2, amount: 1000, label: 'Diamond crate', thumbnailUrl: null },
		],
		signInProviders: [PlayerSignInProvider.Microsoft, PlayerSignInProvider.Discord],
		acceptsCards: true,
		mollie: { profileId: 'pfl_test', testmode: true },
		player: null,
		...overrides,
	}
}

const signedIn = session({
	player: {
		id: 'player_1',
		provider: PlayerSignInProvider.Microsoft,
		references: ['abc123'],
		name: 'alex',
	},
})

const payment = (status: TransactionStatus): Payment => {
	return { transactionId: 'transaction_1', status, amount: 2000, currency: 'EUR', network: null }
}

const clientWith = (overrides: Partial<BlockkitClient> = {}): BlockkitClient => {
	return {
		getCheckoutSession: vi.fn(async () => {
			return session()
		}),
		getPaymentMethods: vi.fn(async () => {
			return { savedCards: [], wallets: [Network.ApplePay] }
		}),
		createPayment: vi.fn(async () => {
			return { transactionId: 'transaction_1', redirectUrl: null }
		}),
		getPayment: vi.fn(async () => {
			return payment(TransactionStatus.Ok)
		}),
		playerSignInUrl: vi.fn(() => {
			return 'https://api.test/sign-in'
		}),
		...overrides,
	} as BlockkitClient
}

const checkout = (client: BlockkitClient, setup?: (element: BlockkitCheckout) => void) => {
	return mountElement<BlockkitCheckout>('blockkit-checkout', (element) => {
		element.client = client
		element.checkoutSessionId = 'checkout_session_1'
		element.shopId = 'shop_1'
		element.open = true
		setup?.(element)
	})
}

const text = (element: BlockkitCheckout) => {
	return element.shadowRoot?.textContent?.replace(/\s+/g, ' ') ?? ''
}

/** The title and description the checkout hands its modal. */
const modal = (element: BlockkitCheckout) => {
	return element.shadowRoot?.querySelector('blockkit-modal') as unknown as {
		heading: string
		description: string
	}
}

/** The headings of the banners on the current screen. */
const bannerHeadings = (element: BlockkitCheckout) => {
	return [...(element.shadowRoot?.querySelectorAll('blockkit-banner') ?? [])].map((banner) => {
		return (banner as unknown as { heading?: string }).heading
	})
}

const press = async (element: BlockkitCheckout, label: string) => {
	const target = [...(element.shadowRoot?.querySelectorAll('blockkit-button') ?? [])].find(
		(candidate) => {
			return candidate.textContent?.replace(/\s+/g, ' ').trim() === label
		},
	)

	if (!target) {
		throw new Error(`No button "${label}" in: ${text(element)}`)
	}

	target.click()
	await settle(element)
}

beforeEach(() => {
	document.body.innerHTML = ''
	sessionStorage.clear()
})

describe('BlockkitCheckout', () => {
	it('is registered as <blockkit-checkout>', () => {
		expect(customElements.get('blockkit-checkout')).toBe(BlockkitCheckout)
	})

	it('is a modal by default', () => {
		expect(new BlockkitCheckout().presentation).toBe(Presentation.Modal)
	})

	it('shows its modal in the phone format', async () => {
		const element = await mountElement<BlockkitCheckout>('blockkit-checkout')

		expect(element.shadowRoot?.querySelector('blockkit-modal')?.hasAttribute('mobile')).toBe(true)
	})

	it('does not load without a checkout session ID', async () => {
		const fetch = vi.spyOn(globalThis, 'fetch')

		await mountElement<BlockkitCheckout>('blockkit-checkout', (element) => {
			element.open = true
		})

		expect(fetch).not.toHaveBeenCalled()
		fetch.mockRestore()
	})

	it('shows the order: lines, total and the reservation time', async () => {
		const element = await checkout(clientWith())

		expect(modal(element).heading).toBe('Your order')
		expect(text(element)).toContain('Diamond crate')
		expect(text(element)).toContain('Diamond crate €10.00 × 2')
		expect(text(element)).toContain('€20.00')
		expect(text(element)).toContain('Your order is reserved until')
	})

	it('says the checkout is unavailable when the session is gone', async () => {
		const element = await checkout(
			clientWith({
				getCheckoutSession: async () => {
					return null
				},
			}),
		)

		expect(modal(element).heading).toBe('Checkout unavailable')
		expect(bannerHeadings(element)).toContain('This checkout is no longer available')
	})

	it('shows the load error', async () => {
		const error = vi.fn()
		const element = await mountElement<BlockkitCheckout>('blockkit-checkout', (el) => {
			el.client = clientWith({
				getCheckoutSession: async () => {
					throw new BlockkitError({ code: 'x', message: 'Could not load' })
				},
			})
			el.checkoutSessionId = 'checkout_session_1'
			el.open = true
			el.addEventListener(BlockkitEvent.Error, error)
		})

		expect(text(element)).toContain('Could not load')
		expect(error).toHaveBeenCalledTimes(1)
	})

	describe('promo codes', () => {
		const discounted = session({
			amount: 1600,
			subtotalAmount: 2000,
			discountAmount: 400,
			coupon: { code: 'YELLOWCHICK', minBasketAmount: null },
		})

		/** Types `code` in the promo code field and submits it. */
		const enter = async (element: BlockkitCheckout, code: string) => {
			const input = element.shadowRoot?.querySelector('.promo-input') as HTMLInputElement

			input.value = code
			input.dispatchEvent(new InputEvent('input'))
			await settle(element)
			// happy-dom doesn't submit a form from a form-associated button, so submit it as Apply would.
			element.shadowRoot
				?.querySelector('form.promo')
				?.dispatchEvent(new Event('submit', { cancelable: true }))
			await settle(element)
		}

		it('applies a promo code and shows the discount and the new total', async () => {
			const applyCartCoupon = vi.fn(async () => {
				return discounted
			})
			const element = await checkout(clientWith({ applyCartCoupon }))

			await enter(element, 'yellowchick')

			expect(applyCartCoupon).toHaveBeenCalledWith({
				checkoutSessionId: 'checkout_session_1',
				code: 'yellowchick',
			})
			expect(text(element)).toContain('YELLOWCHICK Promo code applied')
			expect(text(element)).toContain('Subtotal €20.00 Discount −€4.00')
			expect(text(element)).toContain('Pay €16.00')
		})

		it('shows why a promo code was refused', async () => {
			const element = await checkout(
				clientWith({
					applyCartCoupon: async () => {
						throw new BlockkitError({
							code: 'COUPON_NOT_FOUND',
							message: 'This promo code does not exist',
						})
					},
				}),
			)

			await enter(element, 'NOPE')

			expect(text(element)).toContain('This promo code does not exist')
			expect(element.shadowRoot?.querySelector('.promo')?.hasAttribute('data-invalid')).toBe(true)
		})

		it('says what the cart needs while it is under the minimum', async () => {
			const element = await checkout(
				clientWith({
					getCheckoutSession: async () => {
						return session({ coupon: { code: 'BIG', minBasketAmount: 5000 } })
					},
				}),
			)

			expect(text(element)).toContain('BIG Applies from €50.00')
		})

		it('takes the promo code off', async () => {
			const removeCartCoupon = vi.fn(async () => {
				return session()
			})
			const element = await checkout(
				clientWith({
					getCheckoutSession: async () => {
						return discounted
					},
					removeCartCoupon,
				}),
			)
			const remove = element.shadowRoot?.querySelector(
				'blockkit-button[label="Remove promo code"]',
			) as HTMLElement

			remove.click()
			await settle(element)

			expect(removeCartCoupon).toHaveBeenCalledWith({ checkoutSessionId: 'checkout_session_1' })
			expect(text(element)).not.toContain('Discount')
			expect(text(element)).toContain('Pay €20.00')
		})
	})

	describe('signing in', () => {
		it('continues from the order to the sign-in providers', async () => {
			const element = await checkout(clientWith())

			expect(text(element)).not.toContain('Microsoft')

			await press(element, 'Pay €20.00')

			expect(modal(element).heading).toBe('Sign in')
			expect(text(element)).toContain('Microsoft')
			expect(text(element)).toContain('Discord')
			expect(text(element)).not.toContain('Twitch')
		})

		it('has no Pay button on the sign-in screen until the player signs in', async () => {
			const element = await checkout(clientWith())

			await press(element, 'Pay €20.00')

			await expect(press(element, 'Pay €20.00')).rejects.toThrow('No button "Pay €20.00"')
		})

		it('warns when the checkout has no shop ID', async () => {
			const element = await checkout(clientWith(), (el) => {
				el.shopId = ''
			})

			await press(element, 'Pay €20.00')

			expect(bannerHeadings(element)).toContain("Sign-in isn't set up")
		})

		it('shows the signed-in player and lets them continue', async () => {
			const element = await checkout(
				clientWith({
					getCheckoutSession: async () => {
						return signedIn
					},
				}),
			)

			await press(element, 'Pay €20.00')

			expect(text(element)).toContain('alex')
			expect(text(element)).toContain('abc123')
			expect(text(element)).toContain('Switch account')

			await press(element, 'Pay €20.00')

			expect(modal(element).heading).toBe('Payment')
		})

		it('goes back to the sign-in from the payment, then to the order', async () => {
			const element = await checkout(
				clientWith({
					getCheckoutSession: async () => {
						return signedIn
					},
				}),
			)
			const back = async () => {
				element.shadowRoot
					?.querySelector('blockkit-modal')
					?.shadowRoot?.querySelector<HTMLElement>('blockkit-button[label="Back"]')
					?.click()
				await settle(element)
			}

			await press(element, 'Pay €20.00')
			await press(element, 'Pay €20.00')
			await back()

			expect(modal(element).heading).toBe('Sign in')

			await back()

			expect(modal(element).heading).toBe('Your order')
		})
	})

	describe('paying', () => {
		const toPayment = async (client: BlockkitClient, payingSession: CheckoutSession = signedIn) => {
			const element = await checkout(client)
			// Use the signed-in session so the sign-in screen has a Pay button.
			;(element as unknown as { session: CheckoutSession }).session = payingSession
			await settle(element)
			await press(element, 'Pay €20.00')
			await press(element, 'Pay €20.00')

			return element
		}

		it('offers the shop’s wallets and the amount', async () => {
			const element = await toPayment(clientWith())

			expect(text(element)).toContain('Apple Pay')
			expect(text(element)).toContain('Pay €20.00')
		})

		it('offers a new card when the shop takes cards', async () => {
			const element = await toPayment(clientWith())

			expect(text(element)).toContain('New card')
		})

		it('hides the new card option when the shop turned cards off', async () => {
			const element = await toPayment(clientWith(), { ...signedIn, acceptsCards: false })

			expect(text(element)).not.toContain('New card')
		})

		it('hides the new card option without a Mollie profile', async () => {
			const element = await toPayment(clientWith(), {
				...signedIn,
				mollie: { profileId: null, testmode: false },
			})

			expect(text(element)).not.toContain('New card')
		})

		it('warns when there is no way to pay', async () => {
			const element = await toPayment(
				clientWith({
					getPaymentMethods: async () => {
						return { savedCards: [], wallets: [] }
					},
				}),
				{ ...signedIn, acceptsCards: false },
			)

			expect(bannerHeadings(element)).toContain('No payment methods')
		})

		it('pays with the selected wallet and says the payment succeeded', async () => {
			const client = clientWith()
			const element = await toPayment(client)
			const success = vi.fn()
			const onPaymentSuccess = vi.fn()
			element.addEventListener(BlockkitEvent.PaymentSuccess, success)
			element.callbacks.onPaymentSuccess = onPaymentSuccess

			await press(element, 'Pay €20.00')

			expect(client.createPayment).toHaveBeenCalledWith({
				checkoutSessionId: 'checkout_session_1',
				source: { type: PaymentSourceType.Wallet, network: Network.ApplePay },
			})
			expect(success.mock.calls[0]?.[0].detail.payment.status).toBe(TransactionStatus.Ok)
			expect(onPaymentSuccess).toHaveBeenCalledTimes(1)
			expect(modal(element).heading).toBe('Payment complete')
			expect(sessionStorage.length).toBe(0)
		})

		it('says the payment failed when the provider rejects it', async () => {
			const element = await toPayment(
				clientWith({
					getPayment: async () => {
						return payment(TransactionStatus.Failed)
					},
				}),
			)
			const failure = vi.fn()
			element.addEventListener(BlockkitEvent.PaymentFailure, failure)

			await press(element, 'Pay €20.00')

			expect(failure.mock.calls[0]?.[0].detail.error.code).toBe('payment_failed')
			expect(bannerHeadings(element)).toContain('Payment failed')
		})

		it('keeps the player on the payment step when creating the payment fails', async () => {
			const element = await toPayment(
				clientWith({
					createPayment: async () => {
						throw new BlockkitError({ code: 'card_declined', message: 'Card declined' })
					},
				}),
			)
			const failure = vi.fn()
			element.addEventListener(BlockkitEvent.PaymentFailure, failure)

			await press(element, 'Pay €20.00')

			expect(failure).toHaveBeenCalledTimes(1)
			expect(text(element)).toContain('Card declined')
			expect(text(element)).toContain('Pay €20.00')
		})
	})

	describe('resuming', () => {
		it('follows a payment that was in flight when the page was left', async () => {
			sessionStorage.setItem('blockkit:pending-transaction:checkout_session_1', 'transaction_1')
			const client = clientWith()

			const element = await checkout(client, (el) => {
				el.open = false
			})

			expect(element.open).toBe(true)
			expect(client.getCheckoutSession).not.toHaveBeenCalled()
			expect(client.getPayment).toHaveBeenCalledWith('transaction_1')
			expect(modal(element).heading).toBe('Payment complete')
		})
	})
})
