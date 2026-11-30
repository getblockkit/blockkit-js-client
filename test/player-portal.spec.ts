// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BlockkitError } from '../src/api'
import { BillingInterval, BlockkitEvent, SubscriptionStatus } from '../src/enums'
import { BlockkitPlayerPortal } from '../src/player-portal'
import type { BlockkitClient, PortalSession, Subscription } from '../src/types'
import { mountElement, settle } from './helpers'

const subscription = (overrides: Partial<Subscription> = {}): Subscription => {
	return {
		id: 'sub_1',
		productLabel: 'VIP rank',
		status: SubscriptionStatus.Active,
		amount: 500,
		currency: 'EUR',
		interval: BillingInterval.Month,
		intervalCount: 1,
		currentPeriodEnd: '2026-02-01T00:00:00Z',
		...overrides,
	}
}

const session = (overrides: Partial<PortalSession> = {}): PortalSession => {
	return {
		player: { id: 'p1', name: 'alex' },
		subscriptions: [subscription()],
		purchases: [
			{
				id: 'o1',
				productLabel: 'Diamond crate',
				amount: 1000,
				currency: 'EUR',
				purchasedAt: '2026-01-05T12:00:00Z',
			},
		],
		...overrides,
	}
}

const clientWith = (overrides: Partial<BlockkitClient>): BlockkitClient => {
	return {
		getPortalSession: vi.fn(async () => {
			return session()
		}),
		cancelSubscription: vi.fn(async () => {
			return subscription({ status: SubscriptionStatus.Cancelling })
		}),
		...overrides,
	} as BlockkitClient
}

const portal = (client: BlockkitClient) => {
	return mountElement<BlockkitPlayerPortal>('blockkit-player-portal', (element) => {
		element.client = client
	})
}

const text = (element: BlockkitPlayerPortal) => {
	return element.shadowRoot?.textContent?.replace(/\s+/g, ' ') ?? ''
}

const button = (element: BlockkitPlayerPortal, label: string) => {
	return [...(element.shadowRoot?.querySelectorAll('button') ?? [])].find((candidate) => {
		return candidate.textContent?.trim() === label
	})
}

beforeEach(() => {
	document.body.innerHTML = ''
})

describe('BlockkitPlayerPortal', () => {
	it('is registered as <blockkit-player-portal>', () => {
		expect(customElements.get('blockkit-player-portal')).toBe(BlockkitPlayerPortal)
	})

	it('shows the player, their subscriptions and purchases', async () => {
		const element = await portal(clientWith({}))

		expect(text(element)).toContain('Your account')
		expect(text(element)).toContain('alex')
		expect(text(element)).toContain('VIP rank')
		expect(text(element)).toContain('Diamond crate')
	})

	it('shows an initial when the player has no avatar', async () => {
		const element = await portal(clientWith({}))

		expect(element.shadowRoot?.querySelector('.avatar')?.textContent?.trim()).toBe('A')
	})

	it('says when there is nothing to show', async () => {
		const element = await portal(
			clientWith({
				getPortalSession: async () => {
					return session({ subscriptions: [], purchases: [] })
				},
			}),
		)

		expect(text(element)).toContain('You have no subscriptions.')
		expect(text(element)).toContain('You have no purchases yet.')
	})

	it('shows the load error with a way to try again', async () => {
		const getPortalSession = vi
			.fn<BlockkitClient['getPortalSession']>()
			.mockRejectedValueOnce(new BlockkitError({ code: 'x', message: 'Nope' }))
			.mockResolvedValue(session())
		const element = await portal(clientWith({ getPortalSession }))

		expect(text(element)).toContain('Nope')

		button(element, 'Try again')?.click()
		await settle(element)

		expect(getPortalSession).toHaveBeenCalledTimes(2)
		expect(text(element)).toContain('VIP rank')
	})

	it('only shows a badge for a subscription that is no longer active', async () => {
		const element = await portal(
			clientWith({
				getPortalSession: async () => {
					return session({
						subscriptions: [subscription({ status: SubscriptionStatus.Cancelled })],
					})
				},
			}),
		)

		expect(button(element, 'Cancel')).toBeUndefined()
		expect(element.shadowRoot?.querySelector('.badge')?.textContent?.trim()).toBe('Cancelled')
	})

	describe('cancelling', () => {
		it('asks to confirm, and can be backed out of', async () => {
			const cancelSubscription = vi.fn<BlockkitClient['cancelSubscription']>()
			const element = await portal(clientWith({ cancelSubscription }))

			button(element, 'Cancel')?.click()
			await settle(element)

			expect(button(element, 'Confirm cancel')).toBeDefined()

			button(element, 'Keep')?.click()
			await settle(element)

			expect(button(element, 'Cancel')).toBeDefined()
			expect(cancelSubscription).not.toHaveBeenCalled()
		})

		it('cancels on confirm, swaps in the updated subscription and says so', async () => {
			const element = await portal(clientWith({}))
			const event = vi.fn()
			const onSubscriptionCancelled = vi.fn()
			element.addEventListener(BlockkitEvent.SubscriptionCancelled, event)
			element.callbacks.onSubscriptionCancelled = onSubscriptionCancelled

			button(element, 'Cancel')?.click()
			await settle(element)
			button(element, 'Confirm cancel')?.click()
			await settle(element)

			expect(event.mock.calls[0]?.[0].detail.subscription.status).toBe(
				SubscriptionStatus.Cancelling,
			)
			expect(onSubscriptionCancelled).toHaveBeenCalledTimes(1)
			expect(text(element)).toContain('Cancelling')
			expect(button(element, 'Confirm cancel')).toBeUndefined()
		})

		it('shows the error when cancelling fails', async () => {
			const element = await portal(
				clientWith({
					cancelSubscription: async () => {
						throw new BlockkitError({
							code: 'x',
							message: 'Could not cancel',
							diagnosticsId: 'trace-9',
						})
					},
				}),
			)
			const error = vi.fn()
			const onError = vi.fn()
			element.addEventListener(BlockkitEvent.Error, error)
			element.callbacks.onError = onError

			button(element, 'Cancel')?.click()
			await settle(element)
			button(element, 'Confirm cancel')?.click()
			await settle(element)

			expect(text(element)).toContain('Could not cancel')
			expect(text(element)).toContain('Reference: trace-9')
			expect(error).toHaveBeenCalledTimes(1)
			expect(onError).toHaveBeenCalledTimes(1)
		})
	})
})
