'use server'

import { cookies, headers } from 'next/headers'
import {
	type CartCookieLine,
	createCheckoutSession,
	getProducts,
	readCartCookie,
} from '@/lib/blockkit'
import { CART_COOKIE, CHECKOUT_SESSION_COOKIE, MAX_LINE_QUANTITY } from '@/lib/constants'
import { baseUrl } from '@/lib/utils'

/** How long the cart cookie lives: 30 days. */
const CART_MAX_AGE_SECONDS = 60 * 60 * 24 * 30

/** Saves the cart in its cookie. */
async function writeCart(lines: CartCookieLine[]): Promise<void> {
	;(await cookies()).set(CART_COOKIE, JSON.stringify(lines), {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		maxAge: CART_MAX_AGE_SECONDS,
	})
}

/** The price IDs the catalog sells. */
async function sellablePriceIds(): Promise<Set<string>> {
	const products = await getProducts()

	return new Set(
		products.map((product) => {
			return product.price.id
		}),
	)
}

/**
 * The cart's lines whose price the catalog still sells. A price can leave the catalog while it's in
 * a cart, and the API refuses a checkout session with a price that isn't the shop's.
 */
async function readSellableLines(): Promise<CartCookieLine[]> {
	const [lines, sellable] = await Promise.all([readCartCookie(), sellablePriceIds()])

	return lines.filter((line) => {
		return sellable.has(line.priceId)
	})
}

export async function addItem(_previousState: unknown, priceId: string | undefined) {
	if (!priceId) {
		return 'Error adding item to cart'
	}

	try {
		if (!(await sellablePriceIds()).has(priceId)) {
			return 'This product is no longer sold'
		}

		const lines = await readSellableLines()
		const line = lines.find((candidate) => {
			return candidate.priceId === priceId
		})

		if (line) {
			line.quantity = Math.min(line.quantity + 1, MAX_LINE_QUANTITY)
		} else {
			lines.push({ priceId, quantity: 1 })
		}

		await writeCart(lines)
	} catch {
		return 'Error adding item to cart'
	}
}

export async function removeItem(_previousState: unknown, priceId: string) {
	try {
		const lines = await readSellableLines()

		await writeCart(
			lines.filter((line) => {
				return line.priceId !== priceId
			}),
		)
	} catch {
		return 'Error removing item from cart'
	}
}

export async function updateItemQuantity(
	_previousState: unknown,
	payload: { priceId: string; quantity: number },
) {
	const { priceId, quantity } = payload

	try {
		const lines = await readSellableLines()
		const others = lines.filter((line) => {
			return line.priceId !== priceId
		})

		await writeCart(
			quantity > 0
				? [...others, { priceId, quantity: Math.min(quantity, MAX_LINE_QUANTITY) }]
				: others,
		)
	} catch (error) {
		console.error(error)

		return 'Error updating item quantity'
	}
}

/** The origin the player is on, which the checkout session sends them back to after 3-D Secure. */
async function requestOrigin(): Promise<string> {
	const requestHeaders = await headers()
	const host = requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host')

	if (!host) {
		return baseUrl
	}

	const protocol =
		requestHeaders.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')

	return `${protocol}://${host}`
}

/**
 * Creates a checkout session for the cart with the BlockKit API, and remembers it so the checkout
 * can reopen after the player signs in or comes back from 3-D Secure.
 */
export async function startCheckout(): Promise<{ checkoutSessionId: string } | { error: string }> {
	const lines = await readSellableLines()

	if (!lines.length) {
		return { error: 'Your cart is empty.' }
	}

	try {
		// Drop what the catalog no longer sells, so the cookie matches the cart the player sees.
		await writeCart(lines)

		const checkoutSessionId = await createCheckoutSession(lines, `${await requestOrigin()}/`)

		;(await cookies()).set(CHECKOUT_SESSION_COOKIE, checkoutSessionId, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			maxAge: 60 * 30,
		})

		return { checkoutSessionId }
	} catch (error) {
		console.error(error)

		return { error: error instanceof Error ? error.message : 'Could not start the checkout.' }
	}
}
