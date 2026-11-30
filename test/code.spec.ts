// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import '../src/ui/components/code'
import { mountElement } from './helpers'

describe('blockkit-code', () => {
	it('wraps a slot in a <code>', async () => {
		const element = await mountElement('blockkit-code')

		expect(element.shadowRoot?.querySelector('code > slot')).not.toBeNull()
	})
})
