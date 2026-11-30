// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import type { BlockkitText } from '../src/ui/components/text'
import '../src/ui/components/text'
import { mountElement, settle } from './helpers'

describe('blockkit-text', () => {
	it('renders its content in a slot', async () => {
		const element = await mountElement<BlockkitText>('blockkit-text')

		expect(element.shadowRoot?.querySelector('slot')).not.toBeNull()
	})

	it('is block-level by default and reflects inline', async () => {
		const element = await mountElement<BlockkitText>('blockkit-text', (el) => {
			el.inline = true
		})

		expect(element.hasAttribute('inline')).toBe(true)
	})

	it('reflects size, weight and tone', async () => {
		const element = await mountElement<BlockkitText>('blockkit-text', (el) => {
			el.size = 'md'
			el.weight = 'semibold'
			el.tone = 'neutral'
		})

		expect(element.getAttribute('size')).toBe('md')
		expect(element.getAttribute('weight')).toBe('semibold')
		expect(element.getAttribute('tone')).toBe('neutral')
	})

	it('is a level 2 heading at the xl size, and only then', async () => {
		const element = await mountElement<BlockkitText>('blockkit-text', (el) => {
			el.size = 'xl'
		})

		expect(element.getAttribute('role')).toBe('heading')
		expect(element.getAttribute('aria-level')).toBe('2')

		element.size = 'sm'
		await settle(element)

		expect(element.hasAttribute('role')).toBe(false)
		expect(element.hasAttribute('aria-level')).toBe(false)
	})
})
