// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Component = { mount: ReturnType<typeof vi.fn>; unmount: ReturnType<typeof vi.fn> }

const setUpMollie = (token?: { token?: string; error?: { message: string } }) => {
	const component: Component = { mount: vi.fn(), unmount: vi.fn() }
	const instance = {
		createComponent: vi.fn(() => {
			return component
		}),
		createToken: vi.fn(async () => {
			return token ?? { token: 'tok_1' }
		}),
	}
	const factory = vi.fn(() => {
		return instance
	})
	;(window as unknown as { Mollie: unknown }).Mollie = factory

	return { component, instance, factory }
}

/** Keeps the script tags the module adds out of the document, so nothing tries to fetch them. */
const captureScripts = () => {
	const scripts: HTMLScriptElement[] = []
	vi.spyOn(document.head, 'append').mockImplementation((...nodes) => {
		for (const node of nodes) {
			scripts.push(node as HTMLScriptElement)
		}
	})

	return scripts
}

/** A fresh module, so its cached script promise starts empty. */
const loadModule = async () => {
	vi.resetModules()

	return import('../src/mollie')
}

beforeEach(() => {
	delete (window as unknown as { Mollie?: unknown }).Mollie
	document.head.innerHTML = ''
})

afterEach(() => {
	vi.restoreAllMocks()
})

describe('MollieCardField', () => {
	it('mounts a card component with the profile and test mode', async () => {
		const { factory, instance, component } = setUpMollie()
		const { MollieCardField } = await loadModule()
		const target = document.createElement('div')

		await new MollieCardField('pfl_1', true).mount(target)

		expect(factory).toHaveBeenCalledWith('pfl_1', expect.objectContaining({ testmode: true }))
		expect(instance.createComponent).toHaveBeenCalledWith('card')
		expect(component.mount).toHaveBeenCalledWith(target)
	})

	it('unmounts the old component when it mounts again', async () => {
		const { component } = setUpMollie()
		const { MollieCardField } = await loadModule()
		const field = new MollieCardField('pfl_1', false)

		await field.mount(document.createElement('div'))
		await field.mount(document.createElement('div'))

		expect(component.unmount).toHaveBeenCalledTimes(1)
	})

	it('unmounts on request', async () => {
		const { component } = setUpMollie()
		const { MollieCardField } = await loadModule()
		const field = new MollieCardField('pfl_1', false)

		await field.mount(document.createElement('div'))
		field.unmount()

		expect(component.unmount).toHaveBeenCalledTimes(1)
	})

	it('tokenizes the card', async () => {
		setUpMollie({ token: 'tok_42' })
		const { MollieCardField } = await loadModule()
		const field = new MollieCardField('pfl_1', false)

		await field.mount(document.createElement('div'))

		await expect(field.tokenize()).resolves.toBe('tok_42')
	})

	it('refuses to tokenize before it is mounted', async () => {
		const { MollieCardField } = await loadModule()

		await expect(new MollieCardField('pfl_1', false).tokenize()).rejects.toMatchObject({
			code: 'card_not_ready',
		})
	})

	it('throws Mollie’s message when the card is invalid', async () => {
		setUpMollie({ error: { message: 'Card number is invalid' } })
		const { MollieCardField } = await loadModule()
		const field = new MollieCardField('pfl_1', false)

		await field.mount(document.createElement('div'))

		await expect(field.tokenize()).rejects.toMatchObject({
			code: 'card_invalid',
			message: 'Card number is invalid',
		})
	})

	it('loads Mollie.js with a script tag when it is not on the page', async () => {
		const scripts = captureScripts()
		const { MollieCardField } = await loadModule()
		const mounting = new MollieCardField('pfl_1', false).mount(document.createElement('div'))

		expect(scripts[0]?.src).toBe('https://js.mollie.com/v1/mollie.js')

		setUpMollie()
		scripts[0]?.dispatchEvent(new Event('load'))

		await expect(mounting).resolves.toBeUndefined()
	})

	it('fails when the script loads without defining Mollie', async () => {
		const scripts = captureScripts()
		const { MollieCardField } = await loadModule()
		const mounting = new MollieCardField('pfl_1', false).mount(document.createElement('div'))

		scripts[0]?.dispatchEvent(new Event('load'))

		await expect(mounting).rejects.toThrow('without defining Mollie')
	})

	it('fails when the script fails, and tries again next time', async () => {
		const scripts = captureScripts()
		const { MollieCardField } = await loadModule()
		const field = new MollieCardField('pfl_1', false)
		const first = field.mount(document.createElement('div'))

		scripts[0]?.dispatchEvent(new Event('error'))

		await expect(first).rejects.toThrow('Failed to load https://js.mollie.com/v1/mollie.js')

		const second = field.mount(document.createElement('div'))

		expect(scripts).toHaveLength(2)

		setUpMollie()
		scripts[1]?.dispatchEvent(new Event('load'))

		await expect(second).resolves.toBeUndefined()
	})
})
