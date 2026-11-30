// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'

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

/** A fresh module, so its cache of loads starts empty. */
const loadModule = async () => {
	vi.resetModules()

	return import('../src/load-script')
}

afterEach(() => {
	vi.restoreAllMocks()
})

describe('loadScript', () => {
	it('adds the script once for repeat calls', async () => {
		const scripts = captureScripts()
		const { loadScript } = await loadModule()

		const first = loadScript('https://example.com/a.js')
		const second = loadScript('https://example.com/a.js')
		scripts[0]?.dispatchEvent(new Event('load'))

		await expect(Promise.all([first, second])).resolves.toEqual([undefined, undefined])
		expect(scripts).toHaveLength(1)
	})

	it('sets the given attributes, such as a nonce', async () => {
		const scripts = captureScripts()
		const { loadScript } = await loadModule()

		const loading = loadScript('https://example.com/a.js', { attributes: { nonce: 'abc' } })
		scripts[0]?.dispatchEvent(new Event('load'))
		await loading

		expect(scripts[0]?.getAttribute('nonce')).toBe('abc')
	})

	it('rejects when the script fails, and adds it again next time', async () => {
		const scripts = captureScripts()
		const { loadScript } = await loadModule()

		const first = loadScript('https://example.com/a.js')
		scripts[0]?.dispatchEvent(new Event('error'))
		await expect(first).rejects.toThrow('Failed to load https://example.com/a.js')

		const second = loadScript('https://example.com/a.js')
		scripts[1]?.dispatchEvent(new Event('load'))

		await expect(second).resolves.toBeUndefined()
		expect(scripts).toHaveLength(2)
	})
})
