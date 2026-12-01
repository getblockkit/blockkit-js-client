// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest'
import type { BlockkitModal } from '../src/ui/components/modal'
import '../src/ui/components/modal'
import { mountElement, settle } from './helpers'

const dialog = (element: BlockkitModal) => {
	return element.shadowRoot?.querySelector('dialog') as HTMLDialogElement
}

describe('blockkit-modal', () => {
	it('is closed by default', async () => {
		const element = await mountElement<BlockkitModal>('blockkit-modal')

		expect(element.open).toBe(false)
		expect(dialog(element).open).toBe(false)
	})

	it('shows its heading and description, and labels the dialog with them', async () => {
		const element = await mountElement<BlockkitModal>('blockkit-modal', (el) => {
			el.heading = 'Pay'
			el.description = 'Choose a method'
		})

		expect(dialog(element).getAttribute('aria-label')).toBe('Pay')
		expect(dialog(element).getAttribute('aria-describedby')).toBe('description')
		expect(element.shadowRoot?.textContent).toContain('Choose a method')
	})

	it('reflects mobile, and has a drag handle for the bottom sheet', async () => {
		const element = await mountElement<BlockkitModal>('blockkit-modal', (el) => {
			el.mobile = true
		})

		expect(element.hasAttribute('mobile')).toBe(true)
		expect(element.shadowRoot?.querySelector('.handle')).not.toBeNull()
	})

	it('has no description reference without a description', async () => {
		const element = await mountElement<BlockkitModal>('blockkit-modal')

		expect(dialog(element).hasAttribute('aria-describedby')).toBe(false)
	})

	it('opens the native dialog on show() and closes it on close()', async () => {
		const element = await mountElement<BlockkitModal>('blockkit-modal')

		element.show()
		await settle(element)

		expect(element.hasAttribute('open')).toBe(true)
		expect(dialog(element).open).toBe(true)

		element.close()
		await settle(element)

		expect(dialog(element).open).toBe(false)
	})

	it('dismisses on Escape, and says so', async () => {
		const element = await mountElement<BlockkitModal>('blockkit-modal')
		const closed = vi.fn()
		element.addEventListener('blockkit-close', closed)
		element.show()
		await settle(element)

		const cancel = new Event('cancel', { cancelable: true })
		dialog(element).dispatchEvent(cancel)
		await settle(element)

		expect(cancel.defaultPrevented).toBe(true)
		expect(element.open).toBe(false)
		expect(closed).toHaveBeenCalledTimes(1)
	})

	it('dismisses on a click on the backdrop but not inside the dialog', async () => {
		const element = await mountElement<BlockkitModal>('blockkit-modal')
		element.show()
		await settle(element)

		element.shadowRoot
			?.querySelector('.body')
			?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
		await settle(element)

		expect(element.open).toBe(true)

		dialog(element).dispatchEvent(new MouseEvent('click', { bubbles: true }))
		await settle(element)

		expect(element.open).toBe(false)
	})

	it('dismisses from its close button', async () => {
		const element = await mountElement<BlockkitModal>('blockkit-modal')
		element.show()
		await settle(element)

		const close = element.shadowRoot?.querySelector<HTMLElement>('blockkit-button[label="Close"]')
		close?.click()
		await settle(element)

		expect(element.open).toBe(false)
	})

	it('has slots for a header, a body and a footer', async () => {
		const element = await mountElement<BlockkitModal>('blockkit-modal')

		expect(element.shadowRoot?.querySelector('slot[name="header"]')).not.toBeNull()
		expect(element.shadowRoot?.querySelector('slot[name="footer"]')).not.toBeNull()
		expect(element.shadowRoot?.querySelector('.body > slot:not([name])')).not.toBeNull()
	})
})
