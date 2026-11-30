import { css, html, LitElement, nothing } from 'lit'
import xIcon from '../svgs/x.svg?raw'
import './button'
import './icon'
import './text'

/**
 * A dialog over the page, on a native `<dialog>` opened with `showModal()`, so focus stays inside
 * it and the page behind is inert. A header with the heading and a close button, a scrolling body
 * that runs on from it without a rule, and a footer of actions. Escape, the close button and a
 * click on the backdrop close it.
 *
 * - `heading`: the title in the header, also the dialog's accessible name
 * - `description`: a line under the heading, in muted text, also the dialog's accessible
 *   description
 * - `open`: whether it is showing; set it, or call `show()` and `close()`
 * - `flush`: no padding around the body, for a `flush` `blockkit-listbox` that runs edge to edge
 *
 * Fires `blockkit-close` when the user closes it (Escape, the close button or the backdrop), not
 * when `open` is set to false.
 *
 * @slot - The body, e.g. a `blockkit-listbox`, bordered like a card.
 * @slot header - Under the heading, outside the body's scroll, e.g. a `blockkit-search` over the
 *   list in the body.
 * @slot footer - The actions, end-aligned, e.g. a primary button. The close button already
 *   cancels, so a Cancel button isn't needed.
 *
 * @example
 * <blockkit-modal heading="Select products" description="Pick the products to add." open>
 *   <blockkit-search slot="header" placeholder="Search products"></blockkit-search>
 *   <blockkit-listbox>…</blockkit-listbox>
 *   <blockkit-button slot="footer" variant="primary">Select</blockkit-button>
 * </blockkit-modal>
 */
export class BlockkitModal extends LitElement {
	static override properties = {
		heading: { type: String },
		description: { type: String },
		open: { type: Boolean, reflect: true },
		flush: { type: Boolean, reflect: true },
		hasHeader: { state: true },
	}

	static override styles = css`
		:host {
			display: contents;
		}
		dialog {
			display: none;
			flex-direction: column;
			box-sizing: border-box;
			width: min(40rem, calc(100vw - 2rem));
			max-height: min(40rem, calc(100dvh - 2rem));
			margin: auto;
			padding: 0;
			/* Visible, so the edge outside the dialog shows; the body clips its own scroll. */
			overflow: visible;
			border: none;
			border-radius: var(--blockkit-radius);
			background: var(--blockkit-card);
			color: var(--blockkit-card-foreground);
			font-family: var(--blockkit-font-sans);
			/* A crisp edge like the inputs', then a close shadow and a long soft one for lift. */
			box-shadow:
				0 1px 2px oklch(0 0 0 / 8%),
				0 8px 16px -4px oklch(0 0 0 / 14%),
				0 32px 64px -12px oklch(0 0 0 / 32%);
		}
		/* showModal() focuses the dialog itself; that focus is not the user's, so no ring. */
		dialog:focus,
		dialog:focus-visible {
			outline: none;
		}
		dialog[open] {
			display: flex;
		}
		/* An edge after Liquid Glass's, as on blockkit-bottom-sheet: a 1px line just outside the
		   dialog, on the scrim, strongest at the top corners and fading down the sides. Its colour,
		   --blockkit-overlay-edge, is dark on the light page and light on the dark one, so it shows
		   in both. The background is cut down to the 1px ring by masking out everything inside it. */
		dialog::before {
			content: '';
			position: absolute;
			inset: -1px;
			padding: 1px;
			border-radius: calc(var(--blockkit-radius) + 1px);
			background:
				radial-gradient(12rem 8rem at 0 0, var(--blockkit-overlay-edge), transparent 70%),
				radial-gradient(12rem 8rem at 100% 0, var(--blockkit-overlay-edge), transparent 70%),
				linear-gradient(
					to bottom,
					color-mix(in oklch, var(--blockkit-overlay-edge) 50%, transparent),
					transparent 6rem
				);
			mask:
				linear-gradient(#000 0 0) content-box,
				linear-gradient(#000 0 0);
			mask-composite: exclude;
			pointer-events: none;
		}
		/* Light enough that the page stays readable behind it, as on blockkit-bottom-sheet. */
		dialog::backdrop {
			background: oklch(0 0 0 / 16%);
		}
		header {
			display: flex;
			flex-direction: column;
			gap: 0.75rem;
			padding: 0.75rem 0.75rem 0.75rem 1rem;
		}
		.title {
			display: flex;
			align-items: flex-start;
			justify-content: space-between;
			gap: 0.75rem;
		}
		.heading {
			display: flex;
			flex-direction: column;
			gap: 0.125rem;
			min-width: 0;
		}
		.header-slot {
			padding-right: 0.25rem;
		}
		.header-slot[hidden] {
			display: none;
		}
		.body {
			flex: 1;
			min-height: 0;
			padding: 1rem;
			overflow: auto;
		}
		:host([flush]) .body {
			padding: 0;
		}
		footer {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			justify-content: flex-end;
			gap: 0.5rem;
			padding: 0.75rem 1rem;
		}
	`

	declare heading: string
	declare description: string
	declare open: boolean
	declare flush: boolean
	/** Whether anything is in the `header` slot, which is hidden otherwise. */
	declare hasHeader: boolean

	constructor() {
		super()
		this.heading = ''
		this.description = ''
		this.open = false
		this.flush = false
		this.hasHeader = false
	}

	private syncHeader(event: Event) {
		this.hasHeader = (event.target as HTMLSlotElement).assignedElements().length > 0
	}

	private get dialog() {
		return this.renderRoot.querySelector('dialog')
	}

	/** Opens the dialog. */
	show() {
		this.open = true
	}

	/** Closes the dialog, without firing `blockkit-close`. */
	close() {
		this.open = false
	}

	/** Closes the dialog because the user asked to, and tells the page. */
	private dismiss() {
		this.open = false
		this.dispatchEvent(new CustomEvent('blockkit-close', { bubbles: true, composed: true }))
	}

	private onCancel(event: Event) {
		// Escape: keep the native dialog in step with `open` rather than letting it close itself.
		event.preventDefault()
		this.dismiss()
	}

	private onClick(event: MouseEvent) {
		// The dialog fills its box, so a click whose target is the dialog itself is on the backdrop.
		if (event.target === this.dialog) {
			this.dismiss()
		}
	}

	protected override updated() {
		const dialog = this.dialog
		if (!dialog) {
			return
		}

		if (this.open && !dialog.open) {
			dialog.showModal()
		} else if (!this.open && dialog.open) {
			dialog.close()
		}
	}

	protected override render() {
		return html`
			<dialog
				aria-label=${this.heading}
				aria-describedby=${this.description ? 'description' : nothing}
				@cancel=${this.onCancel}
				@click=${this.onClick}
			>
				<header>
					<div class="title">
						<div class="heading">
							<blockkit-text size="md" weight="semibold">${this.heading}</blockkit-text>
							${
								this.description
									? html`<blockkit-text id="description" tone="neutral">${this.description}</blockkit-text>`
									: nothing
							}
						</div>
						<blockkit-button size="sm" rounded label="Close" @click=${this.dismiss}>
							<blockkit-icon .icon=${xIcon} slot="icon"></blockkit-icon>
						</blockkit-button>
					</div>
					<div class="header-slot" ?hidden=${!this.hasHeader}>
						<slot name="header" @slotchange=${this.syncHeader}></slot>
					</div>
				</header>
				<div class="body"><slot></slot></div>
				<footer><slot name="footer"></slot></footer>
			</dialog>
		`
	}
}

customElements.define('blockkit-modal', BlockkitModal)

declare global {
	interface HTMLElementTagNameMap {
		'blockkit-modal': BlockkitModal
	}
}
