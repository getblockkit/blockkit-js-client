// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BlockkitError } from '../src/api'
import type { BlockkitAddToCart, BlockkitOpenCart } from '../src/cart-buttons'
import '../src/cart-buttons'
import type { BlockkitCheckout } from '../src/checkout'
import '../src/checkout'
import { BlockkitEvent, PlayerSignInProvider } from '../src/enums'
import { formatMoney } from '../src/format'
import type { BlockkitClient, CartLineInput, CheckoutPlayer, CheckoutSession } from '../src/types'
import { mountElement, settle } from './helpers'

/** Each price costs €5 in the fake API. */
const UNIT_AMOUNT = 500

/** A fake checkout API that keeps carts, so they can be changed and expired; `player` is signed in to each. */
const fakeApi = (player: CheckoutPlayer | null = null) => {
	const sessions = new Map<string, CheckoutSession>()
	let created = 0

	const save = (id: string, lines: CartLineInput[]): CheckoutSession => {
		const amount = lines.reduce((total, line) => {
			return total + line.quantity * UNIT_AMOUNT
		}, 0)
		const session: CheckoutSession = {
			id,
			currency: 'EUR',
			amount,
			subtotalAmount: amount,
			discountAmount: 0,
			coupon: null,
			expiresAt: '2026-01-05T12:30:00Z',
			lines: lines.map((line) => {
				return {
					...line,
					amount: UNIT_AMOUNT,
					label: `Item ${line.priceId}`,
					thumbnailUrl: null,
				}
			}),
			signInProviders: [PlayerSignInProvider.Discord],
			acceptsCards: true,
			mollie: { profileId: 'pfl_test', testmode: true },
			player,
		}
		sessions.set(id, session)
		return session
	}

	/** Sets a line's quantity with `next`, as the API's line mutations do; 0 removes it. */
	const change = (id: string, priceId: string, next: (quantity: number) => number) => {
		const current = sessions.get(id)
		if (!current) {
			throw new BlockkitError({ code: 'CHECKOUT_SESSION_NOT_FOUND', message: 'Gone' })
		}
		const lines = current.lines.map((line) => {
			return { priceId: line.priceId, quantity: line.quantity }
		})
		const line = lines.find((candidate) => {
			return candidate.priceId === priceId
		})
		const quantity = next(line?.quantity ?? 0)
		const updated = line
			? lines.map((candidate) => {
					return candidate === line ? { priceId, quantity } : candidate
				})
			: [...lines, { priceId, quantity }]

		return save(
			id,
			updated.filter((candidate) => {
				return candidate.quantity > 0
			}),
		)
	}

	const client = {
		getCheckoutSession: vi.fn(async (id: string) => {
			return sessions.get(id) ?? null
		}),
		getPaymentMethods: vi.fn(async () => {
			return { savedCards: [], wallets: [] }
		}),
		createCart: vi.fn(async (input: { lines: CartLineInput[] }) => {
			created++
			return save(`checkout_session_${created}`, input.lines)
		}),
		createCartLine: vi.fn(
			async (input: { checkoutSessionId: string; priceId: string; quantity: number }) => {
				return change(input.checkoutSessionId, input.priceId, (quantity) => {
					return quantity + input.quantity
				})
			},
		),
		increaseCartLineQuantity: vi.fn(
			async (input: { checkoutSessionId: string; priceId: string }) => {
				return change(input.checkoutSessionId, input.priceId, (quantity) => {
					return quantity + 1
				})
			},
		),
		decreaseCartLineQuantity: vi.fn(
			async (input: { checkoutSessionId: string; priceId: string }) => {
				return change(input.checkoutSessionId, input.priceId, (quantity) => {
					return quantity - 1
				})
			},
		),
		deleteCartLine: vi.fn(async (input: { checkoutSessionId: string; priceId: string }) => {
			return change(input.checkoutSessionId, input.priceId, () => {
				return 0
			})
		}),
		deleteCart: vi.fn(async (input: { checkoutSessionId: string }) => {
			return sessions.delete(input.checkoutSessionId)
		}),
		playerSignInUrl: vi.fn(() => {
			return 'https://api.test/sign-in'
		}),
	} as unknown as BlockkitClient & {
		createCart: ReturnType<typeof vi.fn>
		createCartLine: ReturnType<typeof vi.fn>
		increaseCartLineQuantity: ReturnType<typeof vi.fn>
		deleteCart: ReturnType<typeof vi.fn>
		getCheckoutSession: ReturnType<typeof vi.fn>
	}

	return {
		client,
		/** Makes a checkout session expire, as KV does after 30 minutes. */
		expire: (id: string) => {
			sessions.delete(id)
		},
	}
}

const cart = (client: BlockkitClient, setup?: (element: BlockkitCheckout) => void) => {
	return mountElement<BlockkitCheckout>('blockkit-checkout', (element) => {
		element.client = client
		element.shopId = 'shop_1'
		setup?.(element)
	})
}

const text = (element: HTMLElement) => {
	return element.shadowRoot?.textContent?.replace(/\s+/g, ' ') ?? ''
}

const heading = (element: BlockkitCheckout) => {
	return (
		(element.shadowRoot as ShadowRoot).querySelector('blockkit-modal') as unknown as {
			heading: string
		}
	).heading
}

/** Clicks the checkout's button whose accessible label is `label`, e.g. a stepper's `Add one`. */
const pressLabel = async (element: BlockkitCheckout, label: string) => {
	const button = [...(element.shadowRoot?.querySelectorAll('blockkit-button') ?? [])].find(
		(candidate) => {
			return (candidate as unknown as { label: string }).label === label
		},
	)
	if (!button) {
		throw new Error(`No button labelled "${label}" in: ${text(element)}`)
	}
	;(button as HTMLElement).click()
	await settle(element)
	await settle(element)
}

beforeEach(() => {
	document.body.innerHTML = ''
	localStorage.clear()
	sessionStorage.clear()
})

describe('BlockkitCheckout as a cart', () => {
	it('shows an empty cart without asking the API', async () => {
		const { client } = fakeApi()
		const element = await cart(client, (el) => {
			el.open = true
		})

		expect(heading(element)).toBe('Your cart')
		expect(text(element)).toContain('Your cart is empty.')
		expect(client.getCheckoutSession).not.toHaveBeenCalled()
	})

	it('creates a cart for the first item, and says what is in it', async () => {
		const { client } = fakeApi()
		const element = await cart(client)
		const changed = vi.fn()
		element.addEventListener(BlockkitEvent.CartChange, changed)

		await element.addToCart('price_1', 2)

		expect(client.createCart).toHaveBeenCalledWith({
			shopId: 'shop_1',
			lines: [{ priceId: 'price_1', quantity: 2 }],
			redirectUrl: window.location.href,
		})
		expect(changed.mock.calls[0]?.[0].detail.count).toBe(2)
		expect(element.cartLines).toEqual([{ priceId: 'price_1', quantity: 2 }])
		expect(JSON.parse(localStorage.getItem('blockkit:cart:shop_1') ?? '{}')).toEqual({
			checkoutSessionId: 'checkout_session_1',
			lines: [{ priceId: 'price_1', quantity: 2 }],
		})
	})

	it('adds to the same cart after that', async () => {
		const { client } = fakeApi()
		const element = await cart(client)

		await element.addToCart('price_1')
		await element.addToCart('price_1')
		await element.addToCart('price_2')

		expect(client.createCart).toHaveBeenCalledTimes(1)
		expect(client.createCartLine).toHaveBeenLastCalledWith({
			checkoutSessionId: 'checkout_session_1',
			priceId: 'price_2',
			quantity: 1,
		})
		expect(element.cartLines).toEqual([
			{ priceId: 'price_1', quantity: 2 },
			{ priceId: 'price_2', quantity: 1 },
		])
	})

	it('shows the cart with a stepper on each line', async () => {
		const { client } = fakeApi()
		const element = await cart(client)
		await element.addToCart('price_1')

		element.show()
		await settle(element)
		await settle(element)

		expect(heading(element)).toBe('Your cart')
		expect(text(element)).toContain('Item price_1')
		expect(text(element)).toContain('Item price_1 €5.00')

		await pressLabel(element, 'Add one')

		expect(element.cartLines).toEqual([{ priceId: 'price_1', quantity: 2 }])
		expect(text(element)).toContain('Subtotal €10.00')
		expect(text(element)).toContain('€10.00')

		await pressLabel(element, 'Remove one')
		await pressLabel(element, 'Remove')

		expect(element.cartLines).toEqual([])
		expect(text(element)).toContain('Your cart is empty.')
		expect(localStorage.getItem('blockkit:cart:shop_1')).toBeNull()
		expect(client.deleteCart).toHaveBeenCalledWith({ checkoutSessionId: 'checkout_session_1' })
	})

	it('deletes the cart', async () => {
		const { client } = fakeApi()
		const element = await cart(client)
		await element.addToCart('price_1')
		await element.addToCart('price_2')

		await element.clearCart()

		expect(client.deleteCart).toHaveBeenCalledWith({ checkoutSessionId: 'checkout_session_1' })
		expect(element.cartLines).toEqual([])

		await element.addToCart('price_3')

		expect(client.createCart).toHaveBeenCalledTimes(2)
	})

	it('makes a new cart of the same lines once its session expired', async () => {
		const { client, expire } = fakeApi()
		const element = await cart(client)
		await element.addToCart('price_1')
		expire('checkout_session_1')

		await element.addToCart('price_2')

		expect(client.createCart).toHaveBeenLastCalledWith(
			expect.objectContaining({
				lines: [
					{ priceId: 'price_1', quantity: 1 },
					{ priceId: 'price_2', quantity: 1 },
				],
			}),
		)
		expect(element.cartLines).toHaveLength(2)
	})

	it('picks the cart up again on another page', async () => {
		const { client } = fakeApi()
		const first = await cart(client)
		await first.addToCart('price_1')
		first.remove()

		const element = await cart(client, (el) => {
			el.open = true
		})
		await settle(element)

		expect(client.getCheckoutSession).toHaveBeenCalledWith('checkout_session_1')
		expect(text(element)).toContain('Item price_1')
	})

	it('renews an expired cart when it opens', async () => {
		const { client, expire } = fakeApi()
		const first = await cart(client)
		await first.addToCart('price_1')
		first.remove()
		expire('checkout_session_1')

		const element = await cart(client, (el) => {
			el.open = true
		})
		await settle(element)

		expect(client.createCart).toHaveBeenCalledTimes(2)
		expect(text(element)).toContain('Item price_1')
		expect(element.cartLines).toEqual([{ priceId: 'price_1', quantity: 1 }])
	})

	it('has no cart when the page set a checkout session', async () => {
		const { client } = fakeApi()
		await client.createCart({
			shopId: 'shop_1',
			lines: [{ priceId: 'price_1', quantity: 1 }],
			redirectUrl: '',
		})
		const element = await cart(client, (el) => {
			el.checkoutSessionId = 'checkout_session_1'
			el.open = true
		})
		await settle(element)

		expect(heading(element)).toBe('Your order')
		expect(text(element)).toContain('€5.00')
		await expect(element.addToCart('price_2')).rejects.toMatchObject({ code: 'cart_unavailable' })
	})
})

describe('cart buttons', () => {
	it('adds the price to the page’s cart', async () => {
		const { client } = fakeApi()
		const checkout = await cart(client)
		const button = await mountElement<BlockkitAddToCart>('blockkit-add-to-cart', (el) => {
			el.priceId = 'price_1'
			el.quantity = 3
			el.textContent = 'Add to cart'
		})

		;((button.shadowRoot as ShadowRoot).querySelector('blockkit-button') as HTMLElement).click()
		await settle(button)
		await settle(checkout)

		expect(checkout.cartLines).toEqual([{ priceId: 'price_1', quantity: 3 }])
	})

	it('adds to the checkout `for` names', async () => {
		const { client } = fakeApi()
		await cart(client)
		const other = await cart(client, (el) => {
			el.id = 'other'
			el.shopId = 'shop_2'
		})
		const button = await mountElement<BlockkitAddToCart>('blockkit-add-to-cart', (el) => {
			el.priceId = 'price_1'
			el.for = 'other'
		})

		;((button.shadowRoot as ShadowRoot).querySelector('blockkit-button') as HTMLElement).click()
		await settle(button)

		expect(other.cartLines).toEqual([{ priceId: 'price_1', quantity: 1 }])
	})

	it('opens the cart', async () => {
		const { client } = fakeApi()
		const checkout = await cart(client)
		const button = await mountElement<BlockkitOpenCart>('blockkit-open-cart', (el) => {
			el.textContent = 'Cart'
		})

		;((button.shadowRoot as ShadowRoot).querySelector('blockkit-button') as HTMLElement).click()
		await settle(checkout)

		expect(checkout.open).toBe(true)
	})

	it('shows what the cart costs, zero while it is empty', async () => {
		const { client } = fakeApi()
		const checkout = await cart(client)
		const button = await mountElement<BlockkitOpenCart>('blockkit-open-cart', (el) => {
			el.textContent = 'Cart'
		})

		expect(button.shadowRoot?.querySelector('.total')?.textContent).toBe(formatMoney(0, 'EUR'))

		await checkout.addToCart('price_1', 2)
		await settle(checkout)
		await settle(button)

		expect(button.shadowRoot?.querySelector('.total')?.textContent).toBe(formatMoney(1000, 'EUR'))

		await checkout.clearCart()
		await settle(checkout)
		await settle(button)

		expect(button.shadowRoot?.querySelector('.total')?.textContent).toBe(formatMoney(0, 'EUR'))
	})
})
