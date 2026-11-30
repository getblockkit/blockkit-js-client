// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import type { BlockkitIcon } from '../src/ui/components/icon'
import '../src/ui/components/icon'
import { mountElement, settle } from './helpers'

const SVG = '<svg viewBox="0 0 1 1"></svg>'

describe('blockkit-icon', () => {
	it('is hidden from assistive tech', async () => {
		const element = await mountElement<BlockkitIcon>('blockkit-icon')

		expect(element.getAttribute('aria-hidden')).toBe('true')
	})

	it('renders nothing without an icon', async () => {
		const element = await mountElement<BlockkitIcon>('blockkit-icon')

		expect(element.shadowRoot?.querySelector('svg')).toBeNull()
	})

	it('renders the SVG it is given', async () => {
		const element = await mountElement<BlockkitIcon>('blockkit-icon', (el) => {
			el.icon = SVG
		})

		expect(element.shadowRoot?.querySelector('svg')).not.toBeNull()
	})

	it('sets and clears its size', async () => {
		const element = await mountElement<BlockkitIcon>('blockkit-icon', (el) => {
			el.size = 14
		})

		expect(element.style.getPropertyValue('--_size')).toBe('14px')

		element.size = undefined
		await settle(element)

		expect(element.style.getPropertyValue('--_size')).toBe('')
	})

	it('reflects its tone', async () => {
		const element = await mountElement<BlockkitIcon>('blockkit-icon', (el) => {
			el.tone = 'danger'
		})

		expect(element.getAttribute('tone')).toBe('danger')
	})
})
