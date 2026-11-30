// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import * as client from '../src/index'

describe('index', () => {
	it('exports the elements, the client and the enums', () => {
		expect(client).toMatchObject({
			BlockkitCheckout: expect.any(Function),
			BlockkitPlayerPortal: expect.any(Function),
			BlockkitError: expect.any(Function),
			createClient: expect.any(Function),
			toBlockkitError: expect.any(Function),
			DEFAULT_CHECKOUT_API_URL: expect.any(String),
			DEFAULT_PORTAL_API_URL: expect.any(String),
			BlockkitEvent: expect.any(Object),
			Presentation: expect.any(Object),
			SubscriptionStatus: expect.any(Object),
		})
	})

	it('registers both elements on import', () => {
		expect(customElements.get('blockkit-checkout')).toBe(client.BlockkitCheckout)
		expect(customElements.get('blockkit-player-portal')).toBe(client.BlockkitPlayerPortal)
	})
})
