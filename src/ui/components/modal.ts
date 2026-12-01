import { css, html, LitElement, nothing } from 'lit'
import arrowLeftIcon from '../svgs/arrow-left.svg?raw'
import xIcon from '../svgs/x.svg?raw'
import './button'
import './icon'
import './text'

/** Material 3's emphasized decelerate curve, for the sheet coming in. */
const ENTER_EASING = 'cubic-bezier(0.05, 0.7, 0.1, 1)'

/** Material 3's emphasized accelerate curve, for the sheet going out. */
const EXIT_EASING = 'cubic-bezier(0.3, 0, 0.8, 0.15)'

const ENTER_DURATION = 400
const EXIT_DURATION = 200
const SPRING_BACK_DURATION = 200

/** Below the bottom edge, with its bright edge. */
const HIDDEN_TRANSFORM = 'translateY(calc(100% + 1px))'

/** How far down, as a share of the sheet's height, a drag has to go to dismiss it. */
const DISMISS_DISTANCE = 1 / 3

/** How fast, in pixels per millisecond, a downward flick has to be to dismiss the sheet. */
const DISMISS_VELOCITY = 0.5

/** Material 3's compact window width, where a `mobile` modal becomes a bottom sheet. */
const COMPACT_QUERY = '(max-width: 599px)'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

/** Whether the media query matches; false where there is no `matchMedia`. */
function matchesMedia(query: string): boolean {
	return typeof window.matchMedia === 'function' && window.matchMedia(query).matches
}

/** Runs `keyframes` on the element, or nothing where Web Animations is missing. */
function animate(
	element: Element,
	keyframes: Keyframe[],
	options: KeyframeAnimationOptions,
): Animation | undefined {
	if (typeof element.animate !== 'function') {
		return undefined
	}
	try {
		return element.animate(keyframes, options)
	} catch {
		// e.g. no `::backdrop` animation here; it just doesn't animate.
		return undefined
	}
}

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
 * - `mobile`: a phone format, for flows a player goes through on any device (e.g. a checkout): a
 *   narrow, phone-tall column with full-width actions on wide screens, and on phones a bottom
 *   sheet after the dashboard's, which slides up and closes on a drag down its header
 * - `back`: shows a back button across from the close button, which fires `blockkit-back`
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
		mobile: { type: Boolean, reflect: true },
		back: { type: Boolean, reflect: true },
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
			padding: 0.75rem;
		}
		/* Back on the left, close on the right, as filled squares without a border. */
		.bar {
			display: flex;
			align-items: center;
			justify-content: space-between;
		}
		.bar blockkit-button {
			--blockkit-button-background: var(--blockkit-sidebar-accent);
			--blockkit-button-border: transparent;
		}
		.close {
			margin-left: auto;
		}
		.heading {
			display: flex;
			flex-direction: column;
			gap: 0.125rem;
			min-width: 0;
			padding: 0 0.25rem;
		}
		.header-slot {
			padding: 0 0.25rem;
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
		.handle {
			display: none;
		}

		/* Phone format: a phone-sized column, the same height on every screen so it doesn't jump
		   between steps, with the actions filling the footer as on a phone. */
		:host([mobile]) dialog {
			width: min(24rem, calc(100vw - 2rem));
			height: min(44rem, calc(100dvh - 2rem));
			max-height: none;
		}
		:host([mobile]) header {
			padding: 1rem 1rem 0.75rem;
		}
		:host([mobile]) .body {
			padding: 0.25rem 1.25rem 1.25rem;
			overscroll-behavior: contain;
		}
		:host([mobile]) footer {
			flex-wrap: nowrap;
			padding: 0.75rem 1.25rem 1.25rem;
		}
		:host([mobile]) footer ::slotted(*) {
			flex: 1;
		}

		/* On phones, a bottom sheet after the dashboard's (Material 3's): full width on the bottom
		   edge, round at the top corners only, with a drag handle, as tall as its content. */
		@media (max-width: 599px) {
			:host([mobile]) dialog {
				width: 100vw;
				max-width: 100vw;
				height: auto;
				max-height: calc(100dvh - 3rem);
				margin: auto auto 0;
				border-radius: var(--blockkit-radius) var(--blockkit-radius) 0 0;
				box-shadow:
					0 -1px 3px oklch(0 0 0 / 6%),
					0 -12px 32px -8px oklch(0 0 0 / 20%);
			}
			:host([mobile]) dialog::before {
				inset: -1px -1px 0;
				padding: 1px 1px 0;
				border-radius: calc(var(--blockkit-radius) + 1px) calc(var(--blockkit-radius) + 1px) 0 0;
			}
			:host([mobile]) header {
				padding-top: 0;
				cursor: grab;
				user-select: none;
				touch-action: none;
			}
			:host([mobile][dragging]) header {
				cursor: grabbing;
			}
			/* Material 3's 32 by 4px handle, 10px from the top edge; the whole header is the drag target. */
			:host([mobile]) .handle {
				display: flex;
				justify-content: center;
				padding: 0.625rem 0 0.25rem;
			}
			:host([mobile]) .handle::before {
				content: '';
				width: 2rem;
				height: 0.25rem;
				border-radius: 0.125rem;
				background: var(--blockkit-muted-foreground);
				opacity: 0.4;
			}
			:host([mobile]) footer {
				padding-bottom: calc(1rem + env(safe-area-inset-bottom));
			}
		}
	`

	declare heading: string
	declare description: string
	declare open: boolean
	declare flush: boolean
	declare mobile: boolean
	declare back: boolean
	/** Whether anything is in the `header` slot, which is hidden otherwise. */
	declare hasHeader: boolean

	constructor() {
		super()
		this.heading = ''
		this.description = ''
		this.open = false
		this.flush = false
		this.mobile = false
		this.back = false
		this.hasHeader = false
	}

	/** Set while the sheet slides out, so a second dismiss doesn't start another slide. */
	#closing = false
	/** Where the current drag of the sheet started, and its last move, for the flick's speed. */
	#drag: { startY: number; offset: number; lastY: number; lastTime: number } | null = null

	/** Whether it shows as a bottom sheet: `mobile`, on a phone-sized window. */
	private get isSheet(): boolean {
		return this.mobile && matchesMedia(COMPACT_QUERY)
	}

	/** Whether the sheet slides: it is a sheet, and the user didn't ask for less motion. */
	private get slides(): boolean {
		return this.isSheet && !matchesMedia(REDUCED_MOTION_QUERY)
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

	/**
	 * Closes the dialog because the user asked to, and tells the page. A sheet slides down from
	 * where it is first.
	 */
	private dismiss() {
		const dialog = this.dialog
		if (this.#closing) {
			return
		}
		const finish = () => {
			this.#closing = false
			if (dialog) {
				dialog.style.transform = ''
			}
			this.open = false
			this.dispatchEvent(new CustomEvent('blockkit-close', { bubbles: true, composed: true }))
		}
		const animation =
			dialog && this.slides
				? animate(
						dialog,
						[
							{ transform: dialog.style.transform || 'translateY(0)' },
							{ transform: HIDDEN_TRANSFORM },
						],
						{ duration: EXIT_DURATION, easing: EXIT_EASING, fill: 'forwards' },
					)
				: undefined
		if (!dialog || !animation) {
			finish()
			return
		}
		this.#closing = true
		animate(dialog, [{ opacity: 1 }, { opacity: 0 }], {
			duration: EXIT_DURATION,
			fill: 'forwards',
			pseudoElement: '::backdrop',
		})
		animation.finished.then(() => {
			finish()
			animation.cancel()
		}, finish)
	}

	private goBack() {
		this.dispatchEvent(new CustomEvent('blockkit-back', { bubbles: true, composed: true }))
	}

	private onPointerDown(event: PointerEvent) {
		// Only a sheet drags; a press on the close button is a click, not the start of a drag.
		const onButton = event.composedPath().some((target) => {
			return target instanceof Element && target.localName === 'blockkit-button'
		})
		if (!this.isSheet || event.button !== 0 || onButton) {
			return
		}
		;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
		this.#drag = {
			startY: event.clientY,
			offset: 0,
			lastY: event.clientY,
			lastTime: event.timeStamp,
		}
	}

	private onPointerMove(event: PointerEvent) {
		const dialog = this.dialog
		if (!this.#drag || !dialog) {
			return
		}
		this.#drag.offset = Math.max(0, event.clientY - this.#drag.startY)
		this.#drag.lastY = event.clientY
		this.#drag.lastTime = event.timeStamp
		this.toggleAttribute('dragging', this.#drag.offset > 0)
		dialog.style.transform = `translateY(${this.#drag.offset}px)`
	}

	private onPointerUp(event: PointerEvent) {
		const dialog = this.dialog
		const drag = this.#drag
		if (!drag || !dialog) {
			return
		}
		this.#drag = null
		this.removeAttribute('dragging')
		if (drag.offset === 0) {
			return
		}
		const elapsed = Math.max(1, event.timeStamp - drag.lastTime)
		const velocity = (event.clientY - drag.lastY) / elapsed
		if (drag.offset > dialog.offsetHeight * DISMISS_DISTANCE || velocity > DISMISS_VELOCITY) {
			this.dismiss()
			return
		}
		dialog.style.transform = ''
		if (this.slides) {
			animate(
				dialog,
				[{ transform: `translateY(${drag.offset}px)` }, { transform: 'translateY(0)' }],
				{ duration: SPRING_BACK_DURATION, easing: ENTER_EASING },
			)
		}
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
			if (this.slides) {
				animate(dialog, [{ transform: HIDDEN_TRANSFORM }, { transform: 'translateY(0)' }], {
					duration: ENTER_DURATION,
					easing: ENTER_EASING,
				})
				animate(dialog, [{ opacity: 0 }, { opacity: 1 }], {
					duration: ENTER_DURATION,
					pseudoElement: '::backdrop',
				})
			}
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
				<header
					@pointerdown=${this.onPointerDown}
					@pointermove=${this.onPointerMove}
					@pointerup=${this.onPointerUp}
					@pointercancel=${this.onPointerUp}
				>
					<div class="handle" aria-hidden="true"></div>
					<div class="bar">
						${
							this.back
								? html`<blockkit-button size="sm" label="Back" @click=${this.goBack}>
										<blockkit-icon .icon=${arrowLeftIcon} slot="icon"></blockkit-icon>
									</blockkit-button>`
								: nothing
						}
						<blockkit-button class="close" size="sm" label="Close" @click=${this.dismiss}>
							<blockkit-icon .icon=${xIcon} slot="icon"></blockkit-icon>
						</blockkit-button>
					</div>
					<div class="heading">
						<blockkit-text size="md" weight="semibold">${this.heading}</blockkit-text>
						${
							this.description
								? html`<blockkit-text id="description" tone="neutral">${this.description}</blockkit-text>`
								: nothing
						}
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
