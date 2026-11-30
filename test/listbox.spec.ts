// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type {
	BlockkitListbox,
	BlockkitListboxItem,
	BlockkitListboxSubitem,
} from '../src/ui/components/listbox'
import '../src/ui/components/listbox'
import { settle } from './helpers'

const build = async (markup: string) => {
	document.body.innerHTML = `<blockkit-listbox>${markup}</blockkit-listbox>`
	const listbox = document.body.querySelector('blockkit-listbox') as BlockkitListbox
	const items = [
		...document.body.querySelectorAll('blockkit-listbox-item'),
	] as BlockkitListboxItem[]
	const subitems = [
		...document.body.querySelectorAll('blockkit-listbox-subitem'),
	] as BlockkitListboxSubitem[]
	await Promise.all(
		[listbox, ...items, ...subitems].map((element) => {
			return settle(element)
		}),
	)

	return { listbox, items, subitems }
}

beforeEach(() => {
	document.body.innerHTML = ''
})

describe('blockkit-listbox', () => {
	it('is a list of listitems', async () => {
		const { listbox, items } = await build('<blockkit-listbox-item>One</blockkit-listbox-item>')

		expect(listbox.getAttribute('role')).toBe('list')
		expect(items[0]?.getAttribute('role')).toBe('listitem')
	})
})

describe('blockkit-listbox-item', () => {
	it('is not selectable by default', async () => {
		const { items } = await build('<blockkit-listbox-item>One</blockkit-listbox-item>')

		items[0]?.click()
		await settle(items[0] as BlockkitListboxItem)

		expect(items[0]?.selected).toBe(false)
		expect(items[0]?.shadowRoot?.querySelector('input')).toBeNull()
	})

	it('renders a radio for single and a checkbox for multiple', async () => {
		const { items } = await build(`
			<blockkit-listbox-item selectable="single">A</blockkit-listbox-item>
			<blockkit-listbox-item selectable="multiple">B</blockkit-listbox-item>`)

		expect(items[0]?.shadowRoot?.querySelector('input')?.type).toBe('radio')
		expect(items[1]?.shadowRoot?.querySelector('input')?.type).toBe('checkbox')
	})

	it('selects on click and says so', async () => {
		const { items } = await build(
			'<blockkit-listbox-item selectable="single">A</blockkit-listbox-item>',
		)
		const selected = vi.fn()
		items[0]?.addEventListener('blockkit-select', selected)

		items[0]?.click()

		expect(items[0]?.selected).toBe(true)
		expect(selected.mock.calls[0]?.[0].detail).toEqual({ selected: true })
	})

	it('does not report a single item that is already selected again', async () => {
		const { items } = await build(
			'<blockkit-listbox-item selectable="single" selected>A</blockkit-listbox-item>',
		)
		const selected = vi.fn()
		items[0]?.addEventListener('blockkit-select', selected)

		items[0]?.click()

		expect(selected).not.toHaveBeenCalled()
	})

	it('toggles a multiple item', async () => {
		const { items } = await build(
			'<blockkit-listbox-item selectable="multiple">A</blockkit-listbox-item>',
		)

		items[0]?.click()
		items[0]?.click()

		expect(items[0]?.selected).toBe(false)
	})

	it('ignores a disabled item', async () => {
		const { items } = await build(
			'<blockkit-listbox-item selectable="single" disabled>A</blockkit-listbox-item>',
		)

		items[0]?.click()

		expect(items[0]?.selected).toBe(false)
	})

	it('ignores a click on its action', async () => {
		const { items } = await build(
			'<blockkit-listbox-item selectable="single">A<button slot="action">Go</button></blockkit-listbox-item>',
		)

		items[0]?.querySelector('button')?.click()

		expect(items[0]?.selected).toBe(false)
	})

	it('selects with Space and Enter', async () => {
		const { items } = await build(`
			<blockkit-listbox-item selectable="multiple">A</blockkit-listbox-item>
			<blockkit-listbox-item selectable="multiple">B</blockkit-listbox-item>`)

		items[0]?.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))
		items[1]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))

		expect(items[0]?.selected).toBe(true)
		expect(items[1]?.selected).toBe(true)
	})

	it('fully selects a half-ticked item', async () => {
		const { items } = await build(
			'<blockkit-listbox-item selectable="multiple" indeterminate>A</blockkit-listbox-item>',
		)

		items[0]?.click()

		expect(items[0]?.selected).toBe(true)
		expect(items[0]?.indeterminate).toBe(false)
	})
})

describe('blockkit-listbox-subitem', () => {
	const group = `
		<blockkit-listbox-item selectable="multiple">All</blockkit-listbox-item>
		<blockkit-listbox-subitem selectable>One</blockkit-listbox-subitem>
		<blockkit-listbox-subitem selectable>Two</blockkit-listbox-subitem>`

	it('selects all its subitems with its item', async () => {
		const { items, subitems } = await build(group)

		items[0]?.click()

		expect(
			subitems.map((subitem) => {
				return subitem.selected
			}),
		).toEqual([true, true])
	})

	it('half-ticks its item when only some are selected, and ticks it when all are', async () => {
		const { items, subitems } = await build(group)

		subitems[0]?.click()

		expect(items[0]?.selected).toBe(false)
		expect(items[0]?.indeterminate).toBe(true)

		subitems[1]?.click()

		expect(items[0]?.selected).toBe(true)
		expect(items[0]?.indeterminate).toBe(false)
	})

	it('clears its item when none are selected', async () => {
		const { items, subitems } = await build(group)

		subitems[0]?.click()
		subitems[0]?.click()

		expect(items[0]?.selected).toBe(false)
		expect(items[0]?.indeterminate).toBe(false)
	})
})
