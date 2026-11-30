import { css, html, LitElement, nothing } from 'lit'
import { checkboxStyles } from '../misc/checkbox-styles'
import { radioStyles } from '../misc/radio-styles'

/**
 * A bordered list of rows, with a rule between them, e.g. sign-in methods or connected accounts.
 *
 * - `flush`: no border, corners or background of its own, a rule above the first row and between rows, for a
 *   list embedded edge to edge in a container such as a `flush` `blockkit-modal`
 *
 * A `multiple` item and the selectable subitems after it are kept in step: picking the item picks
 * or clears them all, and picking subitems ticks the item when all are picked, half-ticks it
 * (`indeterminate`) when some are, and clears it when none are. Their `blockkit-select` events
 * reach the page after this.
 *
 * @slot - `blockkit-listbox-item`s, each followed by its `blockkit-listbox-subitem`s if any.
 *
 * @example
 * <blockkit-listbox>
 *   <blockkit-listbox-item>
 *     <blockkit-thumbnail slot="thumbnail" style="width: 2.5rem; aspect-ratio: 1">…</blockkit-thumbnail>
 *     <blockkit-text weight="medium">Discord</blockkit-text>
 *     <blockkit-text tone="neutral">Players sign in with Discord.</blockkit-text>
 *     <blockkit-button slot="action" size="sm">Connect</blockkit-button>
 *   </blockkit-listbox-item>
 * </blockkit-listbox>
 */
/** The selectable subitems right after `item`, up to the next item. */
function subitemsOf(item: Element): BlockkitListboxSubitem[] {
	const subitems: BlockkitListboxSubitem[] = []
	let next = item.nextElementSibling
	while (next instanceof BlockkitListboxSubitem) {
		if (next.selectable && !next.disabled) {
			subitems.push(next)
		}
		next = next.nextElementSibling
	}

	return subitems
}

/** The item a subitem belongs to: the closest item before it. */
function itemOf(subitem: Element): BlockkitListboxItem | undefined {
	let previous = subitem.previousElementSibling
	while (previous instanceof BlockkitListboxSubitem) {
		previous = previous.previousElementSibling
	}

	return previous instanceof BlockkitListboxItem ? previous : undefined
}

/** Keeps a `multiple` item and its subitems in step after either is picked. */
function syncSelection(event: Event) {
	const target = event.target
	if (target instanceof BlockkitListboxItem && target.selectable === 'multiple') {
		for (const subitem of subitemsOf(target)) {
			subitem.selected = target.selected
		}
		target.indeterminate = false
		return
	}

	if (target instanceof BlockkitListboxSubitem) {
		const item = itemOf(target)
		if (item?.selectable !== 'multiple') {
			return
		}

		const subitems = subitemsOf(item)
		const picked = subitems.filter((subitem) => {
			return subitem.selected
		}).length
		item.selected = picked === subitems.length
		item.indeterminate = picked > 0 && picked < subitems.length
	}
}

export class BlockkitListbox extends LitElement {
	static override properties = {
		flush: { type: Boolean, reflect: true },
	}

	static override styles = css`
		:host {
			display: flex;
			flex-direction: column;
			box-sizing: border-box;
			overflow: hidden;
			border: var(--blockkit-border-width) solid var(--blockkit-card-border);
			border-radius: var(--blockkit-radius);
			background: var(--blockkit-card);
			color: var(--blockkit-card-foreground);
		}
		:host([flush]) {
			border-width: var(--blockkit-border-width) 0 0;
			border-radius: 0;
			background: none;
		}
	`

	declare flush: boolean

	constructor() {
		super()
		this.flush = false
		this.addEventListener('blockkit-select', syncSelection)
	}

	override connectedCallback() {
		super.connectedCallback()
		this.setAttribute('role', 'list')
	}

	protected override render() {
		return html`<slot></slot>`
	}
}

/** How a selectable row is picked: one of a list (a radio) or several (a checkbox). */
export type ListboxItemSelectable = 'single' | 'multiple'

/** Detail of a row's `blockkit-select` event. */
export type ListboxItemSelectDetail = { selected: boolean }

/**
 * A row in a `blockkit-listbox`: a picture, its text, and an action on the right.
 *
 * - `selectable`: `single` puts a radio at the start of the row, `multiple` a checkbox. A click
 *   anywhere on the row (but the action) picks it: a `single` row becomes selected, a `multiple`
 *   row toggles. The row updates `selected` and fires `blockkit-select` (detail `{ selected }`).
 *   It doesn't unselect the other `single` rows; the page does, from the event.
 * - `selected`: whether a selectable row is picked
 * - `indeterminate`: a `multiple` row with only some of its subitems picked, half-ticked; set by
 *   `blockkit-listbox`. Picking it picks it whole.
 * - `disabled`: a selectable row that can't be picked, dimmed
 *
 * @slot thumbnail - A `blockkit-thumbnail`, e.g. a brand logo.
 * @slot - The text, e.g. a medium-weight paragraph `blockkit-text` over a muted one.
 * @slot action - A `blockkit-button`, or a `blockkit-badge` on a selectable row.
 */
export class BlockkitListboxItem extends LitElement {
	static override properties = {
		selectable: { type: String, reflect: true },
		selected: { type: Boolean, reflect: true },
		indeterminate: { type: Boolean, reflect: true },
		disabled: { type: Boolean, reflect: true },
	}

	static override styles = [
		checkboxStyles,
		radioStyles,
		css`
			:host {
				display: flex;
				align-items: center;
				gap: 0.75rem;
				padding: 1rem;
			}
			/* A full-width rule above every row but the first. */
			:host(:not(:first-child)) {
				border-top: var(--blockkit-border-width) solid var(--blockkit-card-border);
			}
			:host([selectable]) {
				padding: 0.75rem 1rem;
				cursor: pointer;
				transition: background-color 100ms;
			}
			:host([selectable]:hover),
			:host([selectable][selected]) {
				background: var(--blockkit-dropdown-accent);
			}
			:host([selectable][disabled]) {
				cursor: not-allowed;
				opacity: 0.5;
			}
			:host([selectable][disabled]:hover) {
				background: none;
			}
			.text {
				display: flex;
				flex: 1;
				flex-direction: column;
				min-width: 0;
			}
			input {
				flex-shrink: 0;
			}
			::slotted([slot='thumbnail']) {
				flex-shrink: 0;
			}
			::slotted([slot='action']) {
				flex-shrink: 0;
			}
		`,
	]

	declare selectable: ListboxItemSelectable | undefined
	declare selected: boolean
	declare indeterminate: boolean
	declare disabled: boolean

	constructor() {
		super()
		this.selected = false
		this.indeterminate = false
		this.disabled = false
		this.addEventListener('click', this.onClick)
		this.addEventListener('keydown', this.onKeyDown)
	}

	override connectedCallback() {
		super.connectedCallback()
		this.setAttribute('role', 'listitem')
	}

	/** Picks the row, unless the click was on its action. */
	private onClick(event: MouseEvent) {
		const inAction = event.composedPath().some((target) => {
			return target instanceof Element && target.getAttribute('slot') === 'action'
		})
		if (!inAction) {
			this.pick()
		}
	}

	/** Space and Enter on the focused row pick it, like a click. */
	private onKeyDown(event: KeyboardEvent) {
		if (event.target === this && (event.key === ' ' || event.key === 'Enter')) {
			event.preventDefault()
			this.pick()
		}
	}

	private pick() {
		if (!this.selectable || this.disabled) {
			return
		}

		// A half-ticked row becomes fully picked, like Shopify's.
		const selected = this.selectable === 'single' || this.indeterminate ? true : !this.selected
		if (selected === this.selected && this.selectable === 'single') {
			return
		}

		this.selected = selected
		this.indeterminate = false
		this.dispatchEvent(
			new CustomEvent<ListboxItemSelectDetail>('blockkit-select', {
				detail: { selected },
				bubbles: true,
				composed: true,
			}),
		)
	}

	/** Lets a click on the native input fall through to the row, which then sets `checked`. */
	private onInputClick(event: Event) {
		event.preventDefault()
	}

	protected override render() {
		const control = this.selectable
			? html`<input
					type=${this.selectable === 'single' ? 'radio' : 'checkbox'}
					tabindex="-1"
					aria-hidden="true"
					.checked=${this.selected}
					.indeterminate=${this.indeterminate}
					?disabled=${this.disabled}
					@click=${this.onInputClick}
				/>`
			: nothing

		return html`
			${control}
			<slot name="thumbnail"></slot>
			<div class="text"><slot></slot></div>
			<slot name="action"></slot>
		`
	}

	protected override updated() {
		// A selectable row is focusable and announced as a radio or checkbox in its own right.
		if (this.selectable) {
			this.setAttribute('role', this.selectable === 'single' ? 'radio' : 'checkbox')
			this.setAttribute('aria-checked', this.indeterminate ? 'mixed' : String(this.selected))
			this.setAttribute('aria-disabled', String(this.disabled))
			this.tabIndex = this.disabled ? -1 : 0
		} else {
			this.setAttribute('role', 'listitem')
			this.removeAttribute('aria-checked')
			this.removeAttribute('aria-disabled')
			this.removeAttribute('tabindex')
		}
	}
}

/**
 * A line under a `blockkit-listbox-item`, e.g. one of a product's prices: what it is, a detail in
 * the middle, and a value on the right. Put it right after its item in the listbox. It is lined up
 * with the item's text; set `--blockkit-listbox-subitem-indent` for items without a thumbnail or
 * a selection control.
 *
 * - `selectable`: a checkbox at its start, under the item's thumbnail; a click anywhere on it
 *   toggles `selected` and fires `blockkit-select` (detail `{ selected }`). Under a `multiple`
 *   item, `blockkit-listbox` keeps the two in step.
 * - `selected`: whether a selectable subitem is picked
 * - `disabled`: a selectable subitem that can't be picked, dimmed
 *
 * @slot - What it is, e.g. `EUR`.
 * @slot detail - A detail in the middle column, e.g. `per month`.
 * @slot end - The value, right-aligned, e.g. `€4.99`.
 *
 * @example
 * <blockkit-listbox-subitem selectable>
 *   EUR<span slot="detail">per month</span><span slot="end">€4.99</span>
 * </blockkit-listbox-subitem>
 */
export class BlockkitListboxSubitem extends LitElement {
	static override properties = {
		selectable: { type: Boolean, reflect: true },
		selected: { type: Boolean, reflect: true },
		disabled: { type: Boolean, reflect: true },
	}

	static override styles = [
		checkboxStyles,
		css`
			:host {
				/* The item's padding, selection control, thumbnail and the gaps between them. */
				display: grid;
				grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
				align-items: center;
				gap: 0.75rem;
				padding: 0.625rem 1rem 0.625rem var(--blockkit-listbox-subitem-indent, 5.75rem);
				border-top: var(--blockkit-border-width) solid var(--blockkit-card-border);
				font-family: var(--blockkit-font-sans);
				font-size: var(--blockkit-text-sm);
				line-height: var(--blockkit-text-sm-line-height);
			}
			/* The checkbox sits under the item's thumbnail: past the item's padding, control and gap. */
			:host([selectable]) {
				grid-template-columns: auto minmax(0, 1fr) minmax(0, 1fr) auto;
				padding-left: var(--blockkit-listbox-subitem-selectable-indent, 2.75rem);
				cursor: pointer;
				transition: background-color 100ms;
			}
			:host([selectable]:hover),
			:host([selectable][selected]) {
				background: var(--blockkit-dropdown-accent);
			}
			:host([selectable][disabled]) {
				cursor: not-allowed;
				opacity: 0.5;
			}
			:host([selectable][disabled]:hover) {
				background: none;
			}
			.detail {
				color: var(--blockkit-neutral-foreground);
			}
			.end {
				font-variant-numeric: tabular-nums;
				text-align: right;
			}
		`,
	]

	declare selectable: boolean
	declare selected: boolean
	declare disabled: boolean

	constructor() {
		super()
		this.selectable = false
		this.selected = false
		this.disabled = false
		this.addEventListener('click', this.toggle)
		this.addEventListener('keydown', this.onKeyDown)
	}

	override connectedCallback() {
		super.connectedCallback()
		this.setAttribute('role', 'listitem')
	}

	/** Space and Enter on the focused subitem toggle it, like a click. */
	private onKeyDown(event: KeyboardEvent) {
		if (event.target === this && (event.key === ' ' || event.key === 'Enter')) {
			event.preventDefault()
			this.toggle()
		}
	}

	private toggle() {
		if (!this.selectable || this.disabled) {
			return
		}

		this.selected = !this.selected
		this.dispatchEvent(
			new CustomEvent<ListboxItemSelectDetail>('blockkit-select', {
				detail: { selected: this.selected },
				bubbles: true,
				composed: true,
			}),
		)
	}

	/** Lets a click on the native checkbox fall through to the subitem, which sets `checked`. */
	private onInputClick(event: Event) {
		event.preventDefault()
	}

	protected override render() {
		return html`
			${
				this.selectable
					? html`<input
							type="checkbox"
							tabindex="-1"
							aria-hidden="true"
							.checked=${this.selected}
							?disabled=${this.disabled}
							@click=${this.onInputClick}
						/>`
					: nothing
			}
			<div><slot></slot></div>
			<div class="detail"><slot name="detail"></slot></div>
			<div class="end"><slot name="end"></slot></div>
		`
	}

	protected override updated() {
		// A selectable subitem is focusable and announced as a checkbox in its own right.
		if (this.selectable) {
			this.setAttribute('role', 'checkbox')
			this.setAttribute('aria-checked', String(this.selected))
			this.setAttribute('aria-disabled', String(this.disabled))
			this.tabIndex = this.disabled ? -1 : 0
		} else {
			this.setAttribute('role', 'listitem')
			this.removeAttribute('aria-checked')
			this.removeAttribute('aria-disabled')
			this.removeAttribute('tabindex')
		}
	}
}

customElements.define('blockkit-listbox', BlockkitListbox)
customElements.define('blockkit-listbox-item', BlockkitListboxItem)
customElements.define('blockkit-listbox-subitem', BlockkitListboxSubitem)

declare global {
	interface HTMLElementTagNameMap {
		'blockkit-listbox': BlockkitListbox
		'blockkit-listbox-item': BlockkitListboxItem
		'blockkit-listbox-subitem': BlockkitListboxSubitem
	}
}
