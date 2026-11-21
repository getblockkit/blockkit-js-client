import {
	BillingInterval,
	type BlockkitCheckout,
	type BlockkitClient,
	BlockkitEvent,
	type BlockkitPlayerPortal,
	CheckoutStatus,
	PaymentOutcome,
	type Subscription,
	SubscriptionStatus,
} from '@getblockkit/js-client'

/** An in-memory stand-in for the BlockKit API, so the demo runs without a backend. */
function createDemoClient(): BlockkitClient {
	let subscription: Subscription = {
		id: 'sub_1',
		productLabel: 'Gold rank',
		status: SubscriptionStatus.Active,
		amount: 999,
		currency: 'EUR',
		interval: BillingInterval.Month,
		intervalCount: 1,
		currentPeriodEnd: '2026-12-21T00:00:00.000Z',
	}

	return {
		getCheckoutSession: async () => {
			await new Promise((resolve) => {
				setTimeout(resolve, 500)
			})

			return {
				id: 'cs_1',
				status: CheckoutStatus.Open,
				currency: 'EUR',
				amount: 1498,
				lineItems: [
					{ id: 'li_1', label: 'Diamond crate', quantity: 2, amount: 998 },
					{ id: 'li_2', label: 'Starter kit', quantity: 1, amount: 500 },
				],
				paymentMethods: [
					{ id: 'card', label: 'Card', description: 'Visa, Mastercard' },
					{ id: 'ideal', label: 'iDEAL' },
					{ id: 'declined', label: 'Always declined (demo)' },
				],
			}
		},
		pay: async ({ paymentMethodId }) => {
			await new Promise((resolve) => {
				setTimeout(resolve, 800)
			})

			if (paymentMethodId === 'declined') {
				return {
					outcome: PaymentOutcome.Failed,
					error: {
						code: 'card_declined',
						message: 'Your card was declined.',
						diagnosticsId: 'diag_123',
					},
				}
			}

			return {
				outcome: PaymentOutcome.Succeeded,
				payment: { id: 'pay_1', orderId: 'order-123', amount: 1498, currency: 'EUR' },
			}
		},
		getPortalSession: async () => {
			return {
				player: { id: 'p_1', name: 'Steve' },
				subscriptions: [subscription],
				purchases: [
					{
						id: 'pu_1',
						productLabel: 'Diamond crate',
						amount: 499,
						currency: 'EUR',
						purchasedAt: '2026-11-02T10:00:00.000Z',
					},
				],
			}
		},
		cancelSubscription: async () => {
			subscription = { ...subscription, status: SubscriptionStatus.Cancelling }

			return subscription
		},
	}
}

const client = createDemoClient()
const log = document.querySelector('#log')

for (const element of document.querySelectorAll<HTMLElement & { client?: BlockkitClient }>(
	'blockkit-checkout, blockkit-player-portal',
)) {
	element.client = client
}

for (const name of Object.values(BlockkitEvent)) {
	document.addEventListener(name, (event) => {
		if (log) {
			log.textContent = `${name} ${JSON.stringify((event as CustomEvent).detail ?? null)}\n${log.textContent}`
		}
	})
}

document.querySelector('#open-checkout')?.addEventListener('click', () => {
	document.querySelector<BlockkitCheckout>('#modal')?.show()
})
document.querySelector('#open-portal')?.addEventListener('click', () => {
	document.querySelector<BlockkitPlayerPortal>('#portal-modal')?.show()
})
