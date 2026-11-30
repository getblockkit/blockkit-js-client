// @vitest-environment happy-dom
import { html, type TemplateResult } from 'lit'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BlockkitError } from '../src/api'
import { BlockkitElement } from '../src/base-element'
import { BlockkitEvent, Presentation } from '../src/enums'
import type { BlockkitClient } from '../src/types'

class TestElement extends BlockkitElement<{ onThing?: () => void }> {
	loads = 0
	loadImpl: () => Promise<void> = async () => {}

	protected get heading() {
		return 'Test'
	}

	protected async load(): Promise<void> {
		this.loads++
		await this.loadImpl()
	}

	protected renderContent(): TemplateResult {
		return html`<p id="content">Loaded</p>`
	}

	protected renderLoadError(error: BlockkitError): TemplateResult {
		return html`<p id="error">${error.message}</p>`
	}
}

customElements.define('test-element', TestElement)

const fakeClient = {} as BlockkitClient

const mount = async (setup?: (element: TestElement) => void) => {
	const element = document.createElement('test-element') as TestElement
	setup?.(element)
	document.body.append(element)
	await element.updateComplete
	// Let the load promise settle, then the update it triggers.
	await new Promise((resolve) => {
		setTimeout(resolve, 0)
	})
	await element.updateComplete

	return element
}

const listen = (element: Element, name: BlockkitEvent) => {
	const handler = vi.fn()
	element.addEventListener(name, handler)

	return handler
}

beforeEach(() => {
	document.body.innerHTML = ''
})

describe('BlockkitElement', () => {
	it('defaults to inline and closed', () => {
		const element = new TestElement()

		expect(element.presentation).toBe(Presentation.Inline)
		expect(element.open).toBe(false)
	})

	it('does not load without credentials', async () => {
		const element = await mount()

		expect(element.loads).toBe(0)
	})

	it('loads with a client token, then shows the content and says it is ready', async () => {
		const element = document.createElement('test-element') as TestElement
		const ready = listen(element, BlockkitEvent.Ready)
		element.clientToken = 'token'
		document.body.append(element)
		await element.updateComplete
		await new Promise((resolve) => {
			setTimeout(resolve, 0)
		})
		await element.updateComplete

		expect(element.loads).toBe(1)
		expect(ready).toHaveBeenCalledTimes(1)
		expect(ready.mock.calls[0]?.[0].detail).toBe(element.callbacks)
		expect(element.shadowRoot?.querySelector('#content')).not.toBeNull()
	})

	it('loads with a client even without a token', async () => {
		const element = await mount((el) => {
			el.client = fakeClient
		})

		expect(element.loads).toBe(1)
	})

	it('shows the error and says so when the load fails', async () => {
		const element = document.createElement('test-element') as TestElement
		element.loadImpl = async () => {
			throw new BlockkitError({ code: 'x', message: 'It broke' })
		}
		const error = listen(element, BlockkitEvent.Error)
		element.clientToken = 'token'
		document.body.append(element)
		await element.updateComplete
		await new Promise((resolve) => {
			setTimeout(resolve, 0)
		})
		await element.updateComplete

		expect(element.shadowRoot?.querySelector('#error')?.textContent).toBe('It broke')
		expect(error.mock.calls[0]?.[0].detail.error).toMatchObject({ code: 'x' })
	})

	it('loads again when the client token changes', async () => {
		const element = await mount((el) => {
			el.clientToken = 'a'
		})

		element.clientToken = 'b'
		await element.updateComplete
		await new Promise((resolve) => {
			setTimeout(resolve, 0)
		})

		expect(element.loads).toBe(2)
	})

	describe('modal', () => {
		it('waits to load until it is opened', async () => {
			const element = await mount((el) => {
				el.clientToken = 'token'
				el.presentation = Presentation.Modal
			})

			expect(element.loads).toBe(0)

			element.show()
			await element.updateComplete
			await new Promise((resolve) => {
				setTimeout(resolve, 0)
			})

			expect(element.loads).toBe(1)
			expect(element.open).toBe(true)
		})

		it('says when it opens and closes', async () => {
			const element = await mount((el) => {
				el.presentation = Presentation.Modal
			})
			const opened = listen(element, BlockkitEvent.Open)
			const closed = listen(element, BlockkitEvent.Close)

			element.show()
			await element.updateComplete
			element.close()
			await element.updateComplete

			expect(opened).toHaveBeenCalledTimes(1)
			expect(closed).toHaveBeenCalledTimes(1)
		})

		it('renders a close button inside a dialog', async () => {
			const element = await mount((el) => {
				el.presentation = Presentation.Modal
			})

			expect(element.shadowRoot?.querySelector('dialog')).not.toBeNull()
			expect(element.shadowRoot?.querySelector('[aria-label="Close"]')).not.toBeNull()
		})
	})

	describe('custom-styles', () => {
		it('sets camelCase tokens as CSS variables', async () => {
			const element = await mount((el) => {
				el.customStyles = '{"blockkitColorBrand":"#ff0000"}'
			})

			expect(element.style.getPropertyValue('--blockkit-color-brand')).toBe('#ff0000')
		})

		it('removes the old variables when it changes', async () => {
			const element = await mount((el) => {
				el.customStyles = '{"blockkitColorBrand":"#ff0000"}'
			})

			element.customStyles = '{"blockkitRadiusMedium":"4px"}'
			await element.updateComplete

			expect(element.style.getPropertyValue('--blockkit-color-brand')).toBe('')
			expect(element.style.getPropertyValue('--blockkit-radius-medium')).toBe('4px')
		})

		it('warns and ignores invalid JSON', async () => {
			const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

			await mount((el) => {
				el.customStyles = 'not json'
			})

			expect(warn).toHaveBeenCalledWith(expect.stringContaining('custom-styles'))
		})
	})
})
