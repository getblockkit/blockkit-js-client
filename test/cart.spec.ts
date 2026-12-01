// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import {
	addCartLine,
	cartCount,
	EMPTY_CART,
	MAX_LINE_QUANTITY,
	readCart,
	setCartLineQuantity,
	writeCart,
} from '../src/cart'

beforeEach(() => {
	localStorage.clear()
})

describe('cart lines', () => {
	it('adds a new price at the end', () => {
		expect(addCartLine([{ priceId: 'price_1', quantity: 1 }], 'price_2', 2)).toEqual([
			{ priceId: 'price_1', quantity: 1 },
			{ priceId: 'price_2', quantity: 2 },
		])
	})

	it('adds to the quantity of a price already in the cart', () => {
		expect(addCartLine([{ priceId: 'price_1', quantity: 1 }], 'price_1', 2)).toEqual([
			{ priceId: 'price_1', quantity: 3 },
		])
	})

	it('caps a line at the most the API allows', () => {
		expect(addCartLine([{ priceId: 'price_1', quantity: 98 }], 'price_1', 5)).toEqual([
			{ priceId: 'price_1', quantity: MAX_LINE_QUANTITY },
		])
	})

	it('removes a line set to 0', () => {
		expect(setCartLineQuantity([{ priceId: 'price_1', quantity: 2 }], 'price_1', 0)).toEqual([])
	})

	it('counts the units', () => {
		expect(
			cartCount([
				{ priceId: 'price_1', quantity: 2 },
				{ priceId: 'price_2', quantity: 3 },
			]),
		).toBe(5)
	})
})

describe('cart storage', () => {
	it('keeps a cart per shop', () => {
		const cart = {
			checkoutSessionId: 'checkout_session_1',
			lines: [{ priceId: 'price_1', quantity: 1 }],
		}

		writeCart('shop_1', cart)

		expect(readCart('shop_1')).toEqual(cart)
		expect(readCart('shop_2')).toEqual(EMPTY_CART)
	})

	it('forgets an empty cart', () => {
		writeCart('shop_1', {
			checkoutSessionId: 'checkout_session_1',
			lines: [{ priceId: 'price_1', quantity: 1 }],
		})
		writeCart('shop_1', EMPTY_CART)

		expect(localStorage.length).toBe(0)
	})

	it('reads a broken cart as empty', () => {
		localStorage.setItem('blockkit:cart:shop_1', '{not json')

		expect(readCart('shop_1')).toEqual(EMPTY_CART)
	})
})
