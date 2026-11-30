import { describe, expect, it } from 'vitest'
import {
	BillingInterval,
	BlockkitEvent,
	Network,
	PaymentSourceType,
	PlayerSignInProvider,
	Presentation,
	SubscriptionStatus,
	TransactionStatus,
} from '../src/enums'

describe('enums', () => {
	it('keeps the billing intervals the API uses', () => {
		expect(Object.values(BillingInterval)).toEqual(['day', 'week', 'month', 'year'])
	})

	it('prefixes every event with blockkit:', () => {
		for (const name of Object.values(BlockkitEvent)) {
			expect(name.startsWith('blockkit:')).toBe(true)
		}
	})

	it('names the payment events the README documents', () => {
		expect(BlockkitEvent.PaymentSuccess).toBe('blockkit:payment-success')
		expect(BlockkitEvent.PaymentFailure).toBe('blockkit:payment-failure')
	})

	it('has the payment source types', () => {
		expect(Object.values(PaymentSourceType)).toEqual(['card_token', 'saved_card', 'wallet'])
	})

	it('has the presentations', () => {
		expect(Object.values(Presentation)).toEqual(['inline', 'modal'])
	})

	it('has the subscription statuses', () => {
		expect(Object.values(SubscriptionStatus)).toEqual(['active', 'cancelling', 'cancelled'])
	})

	it('re-exports the API enums', () => {
		expect(Network.Visa).toBeDefined()
		expect(PlayerSignInProvider.Microsoft).toBeDefined()
		expect(TransactionStatus.Ok).toBeDefined()
	})
})
