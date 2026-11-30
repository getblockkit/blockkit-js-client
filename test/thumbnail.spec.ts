// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import type { BlockkitThumbnail } from '../src/ui/components/thumbnail'
import '../src/ui/components/thumbnail'
import { mountElement, settle } from './helpers'

describe('blockkit-thumbnail', () => {
	it('is empty without a source or slotted content', async () => {
		const element = await mountElement<BlockkitThumbnail>('blockkit-thumbnail')

		expect(element.empty).toBe(true)
		expect(element.hasAttribute('empty')).toBe(true)
		expect(element.shadowRoot?.querySelector('img')).toBeNull()
	})

	it('shows an image and is no longer empty when it has a source', async () => {
		const element = await mountElement<BlockkitThumbnail>('blockkit-thumbnail', (el) => {
			el.src = 'https://cdn.test/crate.png'
			el.alt = 'Crate'
		})
		const image = element.shadowRoot?.querySelector('img')

		expect(element.empty).toBe(false)
		expect(image?.getAttribute('src')).toBe('https://cdn.test/crate.png')
		expect(image?.getAttribute('alt')).toBe('Crate')
		expect(image?.classList.contains('mark')).toBe(false)
	})

	it('draws an SVG source as a smaller mark', async () => {
		const element = await mountElement<BlockkitThumbnail>('blockkit-thumbnail', (el) => {
			el.src = 'https://cdn.test/logo.SVG'
		})

		expect(element.shadowRoot?.querySelector('img')?.classList.contains('mark')).toBe(true)
	})

	it('stops being empty once something is slotted', async () => {
		const element = await mountElement<BlockkitThumbnail>('blockkit-thumbnail')
		const child = document.createElement('svg')
		element.append(child)
		const slot = element.shadowRoot?.querySelector('slot') as HTMLSlotElement
		Object.defineProperty(slot, 'assignedElements', {
			value: () => {
				return [child]
			},
		})

		slot.dispatchEvent(new Event('slotchange'))
		await settle(element)

		expect(element.empty).toBe(false)
	})
})
