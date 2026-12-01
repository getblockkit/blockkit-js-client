import type { CartLineInput } from './types'

/** Most units of one price in a cart, as the API allows. */
export const MAX_LINE_QUANTITY = 99

/** What a cart keeps in `localStorage`: its checkout session and lines, to carry across pages. */
export interface CartState {
	/** The checkout session the cart is, or null before the first item is added. */
	checkoutSessionId: string | null
	/** The cart's lines, to recreate it once its checkout session expires. */
	lines: CartLineInput[]
}

/** The cart with nothing in it. */
export const EMPTY_CART: CartState = { checkoutSessionId: null, lines: [] }

/** The `localStorage` key of a shop's cart. */
function cartKey(shopId: string): string {
	return `blockkit:cart:${shopId}`
}

/** Whether a stored value is a cart line. */
function isCartLine(value: unknown): value is CartLineInput {
	const line = value as Partial<CartLineInput> | null

	return typeof line?.priceId === 'string' && typeof line.quantity === 'number'
}

/** The shop's cart from `localStorage`, or an empty one when there is none or it can't be read. */
export function readCart(shopId: string): CartState {
	try {
		const raw = localStorage.getItem(cartKey(shopId))
		const state = raw ? (JSON.parse(raw) as Partial<CartState>) : null

		if (!state || !Array.isArray(state.lines)) {
			return EMPTY_CART
		}

		return {
			checkoutSessionId:
				typeof state.checkoutSessionId === 'string' ? state.checkoutSessionId : null,
			lines: state.lines.filter(isCartLine),
		}
	} catch {
		return EMPTY_CART
	}
}

/** Saves the shop's cart, or forgets it once it's empty. */
export function writeCart(shopId: string, state: CartState): void {
	try {
		if (state.lines.length === 0) {
			localStorage.removeItem(cartKey(shopId))
		} else {
			localStorage.setItem(cartKey(shopId), JSON.stringify(state))
		}
	} catch {
		// Storage can be blocked; the cart then lasts until the page unloads.
	}
}

/** The lines with `quantity` more of `priceId`, as a new line at the end if it isn't there yet. */
export function addCartLine(
	lines: CartLineInput[],
	priceId: string,
	quantity: number,
): CartLineInput[] {
	const existing = lines.find((line) => {
		return line.priceId === priceId
	})

	if (!existing) {
		return [...lines, { priceId, quantity: Math.min(quantity, MAX_LINE_QUANTITY) }]
	}

	return setCartLineQuantity(lines, priceId, existing.quantity + quantity)
}

/** The lines with `priceId` at `quantity`, capped at the most allowed; 0 or less removes it. */
export function setCartLineQuantity(
	lines: CartLineInput[],
	priceId: string,
	quantity: number,
): CartLineInput[] {
	if (quantity <= 0) {
		return lines.filter((line) => {
			return line.priceId !== priceId
		})
	}

	return lines.map((line) => {
		return line.priceId === priceId
			? { priceId, quantity: Math.min(quantity, MAX_LINE_QUANTITY) }
			: line
	})
}

/** How many units the lines add up to. */
export function cartCount(lines: CartLineInput[]): number {
	return lines.reduce((total, line) => {
		return total + line.quantity
	}, 0)
}

/** The `<blockkit-checkout>` a cart button acts on: the one with ID `forId`, or the page's first. */
export function findCheckout(forId: string): HTMLElement | null {
	return forId
		? document.getElementById(forId)
		: document.querySelector<HTMLElement>('blockkit-checkout')
}
