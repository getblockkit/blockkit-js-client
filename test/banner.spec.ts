// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import type { BlockkitBanner } from '../src/ui/components/banner'
import '../src/ui/components/banner'
import { mountElement, settle } from './helpers'

describe('blockkit-banner', () => {
	it('is a neutral status by default', async () => {
		const element = await mountElement<BlockkitBanner>('blockkit-banner')

		expect(element.tone).toBe('neutral')
		expect(element.getAttribute('role')).toBe('status')
	})

	it('is an alert when it is danger, and a status again when it stops being', async () => {
		const element = await mountElement<BlockkitBanner>('blockkit-banner', (el) => {
			el.tone = 'danger'
		})

		expect(element.getAttribute('role')).toBe('alert')

		element.tone = 'info'
		await settle(element)

		expect(element.getAttribute('role')).toBe('status')
	})

	it('shows a heading only when it has one', async () => {
		const element = await mountElement<BlockkitBanner>('blockkit-banner')

		expect(element.shadowRoot?.querySelector('.heading')).toBeNull()
		expect(element.shadowRoot?.querySelector('.content')?.classList.contains('no-heading')).toBe(
			true,
		)

		element.heading = 'Careful'
		await settle(element)

		expect(element.shadowRoot?.querySelector('.heading')?.textContent?.trim()).toBe('Careful')
		expect(element.shadowRoot?.querySelector('.content')?.classList.contains('no-heading')).toBe(
			false,
		)
	})

	it('picks a different icon for a different tone', async () => {
		const iconFor = async (tone: BlockkitBanner['tone']) => {
			const element = await mountElement<BlockkitBanner>('blockkit-banner', (el) => {
				el.tone = tone
			})

			const icon = element.shadowRoot?.querySelector('blockkit-icon') as unknown as {
				icon: string
			} | null

			return icon?.icon
		}

		expect(await iconFor('success')).not.toBe(await iconFor('danger'))
		expect(await iconFor('neutral')).toBe(await iconFor('info'))
	})

	it('has a slot for an action', async () => {
		const element = await mountElement<BlockkitBanner>('blockkit-banner')

		expect(element.shadowRoot?.querySelector('slot[name="action"]')).not.toBeNull()
	})
})
