// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import type { BlockkitButton } from '../src/ui/components/button'
import '../src/ui/components/button'
import { mountElement, settle } from './helpers'

const control = (element: BlockkitButton) => {
	return element.shadowRoot?.querySelector('.control') as HTMLElement
}

const withLabel = (setup?: (element: BlockkitButton) => void) => {
	return mountElement<BlockkitButton>('blockkit-button', (element) => {
		element.textContent = 'Pay'
		setup?.(element)
	})
}

describe('blockkit-button', () => {
	it('is a secondary, medium button of type button by default', async () => {
		const element = await withLabel()

		expect(element).toMatchObject({
			variant: 'secondary',
			size: 'md',
			type: 'button',
			disabled: false,
		})
		expect(control(element).tagName).toBe('BUTTON')
	})

	it('is icon-only when it has no label', async () => {
		const element = await mountElement<BlockkitButton>('blockkit-button')

		expect(element.iconOnly).toBe(true)
		expect(element.hasAttribute('icon-only')).toBe(true)
	})

	it('is not icon-only when it has text', async () => {
		const element = await withLabel()

		expect(element.iconOnly).toBe(false)
	})

	it('uses label as the accessible name', async () => {
		const element = await withLabel((el) => {
			el.label = 'Close'
		})

		expect(control(element).getAttribute('aria-label')).toBe('Close')
	})

	it('disables the inner button', async () => {
		const element = await withLabel((el) => {
			el.disabled = true
		})

		expect((control(element) as HTMLButtonElement).disabled).toBe(true)
	})

	it('swallows clicks while disabled or loading', async () => {
		for (const state of ['disabled', 'loading'] as const) {
			const element = await withLabel((el) => {
				el[state] = true
			})
			const handler = vi.fn()
			element.addEventListener('click', handler)

			control(element).dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }))

			expect(handler).not.toHaveBeenCalled()
		}
	})

	it('shows a spinner and aria-busy while loading', async () => {
		const element = await withLabel((el) => {
			el.loading = true
		})

		expect(element.shadowRoot?.querySelector('.spinner')).not.toBeNull()
		expect(control(element).getAttribute('aria-busy')).toBe('true')
	})

	it('describes a menu button through expanded', async () => {
		const element = await withLabel((el) => {
			el.expanded = true
		})

		expect(control(element).getAttribute('aria-haspopup')).toBe('menu')
		expect(control(element).getAttribute('aria-expanded')).toBe('true')
	})

	it('renders a link when it has an href', async () => {
		const element = await withLabel((el) => {
			el.href = 'https://example.test'
		})

		expect(control(element).tagName).toBe('A')
		expect(control(element).getAttribute('href')).toBe('https://example.test')
	})

	it('drops the href of a disabled link', async () => {
		const element = await withLabel((el) => {
			el.href = 'https://example.test'
			el.disabled = true
		})

		expect(control(element).hasAttribute('href')).toBe(false)
		expect(control(element).getAttribute('aria-disabled')).toBe('true')
	})

	it('follows its form being disabled', async () => {
		const element = await withLabel()

		element.formDisabledCallback(true)
		await settle(element)

		expect(element.disabled).toBe(true)
	})

	it('submits and resets the form it is in', async () => {
		const form = document.createElement('form')
		const submit = vi.spyOn(form, 'requestSubmit').mockImplementation(() => {})
		const reset = vi.spyOn(form, 'reset').mockImplementation(() => {})
		document.body.append(form)
		const make = async (type: 'submit' | 'reset') => {
			const element = document.createElement('blockkit-button') as BlockkitButton
			element.textContent = type
			element.type = type
			form.append(element)
			await settle(element)
			control(element).click()
		}

		await make('submit')
		await make('reset')

		expect(submit).toHaveBeenCalledTimes(1)
		expect(reset).toHaveBeenCalledTimes(1)
	})

	it('marks itself grouped inside a button group', async () => {
		const group = document.createElement('blockkit-button-group')
		const element = document.createElement('blockkit-button') as BlockkitButton
		group.append(element)
		document.body.append(group)
		await settle(element)

		expect(element.hasAttribute('grouped')).toBe(true)
	})
})
