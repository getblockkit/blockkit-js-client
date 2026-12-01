import { css, html, LitElement, nothing } from 'lit'
import { ifDefined } from 'lit/directives/if-defined.js'
import spinnerIcon from '../svgs/spinner.svg?raw'
import './icon'
import './text'

export type ButtonVariant = 'primary' | 'secondary' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

/**
 * A button with the shared border; it darkens slightly when pressed.
 * With only an icon (no label) it becomes square — give it a `label` for screen readers.
 *
 * - `variant`: `primary` (dark and glossy, like a checked table checkbox) · `secondary` (default,
 *   card-coloured) · `danger` (red and glossy, for destructive actions such as Remove)
 * - `size`: `sm` · `md` (default) · `lg` (tall, with a larger label, for the one action closing a
 *   flow, e.g. a checkout's pay button)
 * - `rounded`: fully rounded corners: a pill, or a circle when icon only (e.g. a close button)
 * - `label`: accessible name, needed when the button has no text
 * - `disabled`
 * - `loading`: while an action it started is under way, e.g. a form submitting: a spinner in place
 *   of the label and icon, which keep their space so the button doesn't change width. It ignores
 *   clicks, and tells assistive tech it is busy, but stays focusable and isn't dimmed
 * - `expanded`: for a button that opens a menu, whether it is open (set by `blockkit-dropdown`)
 * - `type`: `button` (default) · `submit` (submits the `<form>` it is in) · `reset` (resets it)
 * - `href`: makes it a link to this URL, styled as a button
 *
 * A container can recolour a secondary button with `--blockkit-button-background`,
 * `--blockkit-button-border` and `--blockkit-button-foreground`, as `blockkit-banner` does.
 *
 * @slot icon - A leading icon, e.g. `<blockkit-icon>`.
 * @slot - The label.
 * @slot end - A trailing icon, e.g. `<blockkit-icon>` on a button that opens a menu.
 *
 * @example <blockkit-button>Create a new meter</blockkit-button>
 * @example <blockkit-button variant="primary" type="submit">Save</blockkit-button>
 * @example <blockkit-button href="/products/new">New product</blockkit-button>
 * @example <blockkit-button variant="primary" type="submit" loading>Save</blockkit-button>
 * @example <blockkit-button label="Toggle theme"><blockkit-icon .icon=${moonIcon} slot="icon"></blockkit-icon></blockkit-button>
 */
export class BlockkitButton extends LitElement {
	static override shadowRootOptions = {
		...LitElement.shadowRootOptions,
		delegatesFocus: true,
	}

	static formAssociated = true

	static override properties = {
		variant: { type: String, reflect: true },
		size: { type: String, reflect: true },
		rounded: { type: Boolean, reflect: true },
		label: { type: String },
		disabled: { type: Boolean, reflect: true },
		loading: { type: Boolean, reflect: true },
		expanded: { type: Boolean },
		iconOnly: { type: Boolean, reflect: true, attribute: 'icon-only' },
		type: { type: String },
		href: { type: String },
	}

	static override styles = [
		css`
		:host {
			--_height: 2.25rem;

			display: inline-flex;
			vertical-align: middle;
		}
		:host([size='sm']) {
			--_height: 1.875rem;
		}
		:host([size='lg']) {
			--_height: 3.25rem;
		}
		.control {
			all: unset;
			display: inline-flex;
			flex: 1;
			align-items: center;
			justify-content: center;
			gap: 0.375rem;
			box-sizing: border-box;
			height: var(--_height);
			padding: 0 0.875rem;
			border: var(--blockkit-border-width) solid
				var(--blockkit-button-border, var(--blockkit-card-border));
			border-radius: var(--blockkit-radius-sm);
			background: var(--blockkit-button-background, var(--blockkit-card));
			color: var(--blockkit-button-foreground, var(--blockkit-card-foreground));
			position: relative;
			cursor: pointer;
			transition: filter 150ms;
		}
		:host([variant='primary']) .control,
		:host([variant='danger']) .control {
			--_fill: var(--blockkit-checkbox-checked);
			border-color: var(--_fill);
			background: var(--_fill);
			color: oklch(1 0 0);
			box-shadow:
				inset 0 1px 0 oklch(1 0 0 / 25%),
				inset 0 -1px 1px oklch(0 0 0 / 40%),
				0 1px 1px oklch(0 0 0 / 15%);
		}
		:host([variant='danger']) .control {
			--_fill: var(--blockkit-button-danger);
		}
		:host([size='sm']) .control {
			padding: 0 0.625rem;
		}
		:host([size='lg']) .control {
			padding: 0 1.25rem;
		}
		:host([icon-only]) .control {
			width: var(--_height);
			padding: 0;
		}
		:host([rounded]) .control {
			border-radius: 9999px;
		}
		.control:hover {
			filter: brightness(0.97);
		}
		:host([variant='primary']) .control:hover {
			filter: brightness(1.25);
		}
		.control:active {
			filter: brightness(0.93);
		}
		:host([variant='primary']) .control:active {
			filter: brightness(1.1);
		}
		:host([variant='danger']) .control:hover {
			filter: brightness(1.08);
		}
		:host([variant='danger']) .control:active {
			filter: brightness(0.92);
		}
		.control:focus-visible {
			outline: 2px solid var(--blockkit-sidebar-ring);
			outline-offset: 2px;
		}
		/* In a blockkit-button-group: a full-width row of the group's box, with a line above every
		   row but the first, like the fields of a blockkit-input-group. */
		:host([grouped]) {
			display: flex;
		}
		:host([grouped]) .control {
			border: none;
			border-radius: 0;
			background: transparent;
		}
		:host([grouped]:not(:first-child)) .control {
			border-top: var(--blockkit-border-width) solid var(--blockkit-card-border);
		}
		:host([grouped]) .control:hover {
			background: var(--blockkit-sidebar-accent);
			filter: none;
		}
		:host([grouped]) .control:focus-visible {
			outline-offset: -2px;
		}
		:host([disabled]) .control {
			cursor: not-allowed;
			opacity: 0.5;
			filter: none;
			transform: none;
		}
		::slotted([slot='icon']),
		::slotted([slot='end']) {
			flex-shrink: 0;
			width: 0.875rem;
			height: 0.875rem;
			font-size: 0.875rem;
		}
		/* Icon components set their own display, which would otherwise override [hidden]. */
		::slotted([hidden]) {
			display: none;
		}
		.label[hidden] {
			display: none;
		}
		.content {
			display: contents;
		}
		/* Loading: the content keeps its space, unseen, under the spinner. */
		:host([loading]) .content {
			visibility: hidden;
		}
		:host([loading]) .control {
			cursor: progress;
		}
		.spinner {
			position: absolute;
			inset: 0;
			width: 0.875rem;
			height: 0.875rem;
			margin: auto;
			animation: spin 1s linear infinite;
		}
		/* Less motion: a slow tick round the eight spokes rather than a smooth spin. */
		@media (prefers-reduced-motion: reduce) {
			.spinner {
				animation: spin 2s steps(8) infinite;
			}
		}
		@keyframes spin {
			to {
				transform: rotate(1turn);
			}
		}
	`,
	]

	declare variant: ButtonVariant
	declare size: ButtonSize
	declare rounded: boolean
	declare label: string
	declare disabled: boolean
	declare loading: boolean
	declare expanded: boolean | undefined
	/** Set automatically when the button has an icon but no text. */
	declare iconOnly: boolean
	declare type: 'button' | 'submit' | 'reset'
	declare href: string | undefined

	private readonly internals = this.attachInternals()

	constructor() {
		super()
		this.variant = 'secondary'
		this.size = 'md'
		this.rounded = false
		this.label = ''
		this.disabled = false
		this.loading = false
		this.iconOnly = false
		this.type = 'button'
	}

	override connectedCallback() {
		super.connectedCallback()
		this.toggleAttribute('grouped', this.parentElement?.closest('blockkit-button-group') != null)
	}

	/** Whether the default slot holds any text or elements. */
	private syncIconOnly() {
		const hasLabel = [...this.childNodes].some((node) => {
			if (node.nodeType === Node.TEXT_NODE) {
				return (node.textContent ?? '').trim() !== ''
			}
			return node instanceof Element && node.slot !== 'icon' && node.slot !== 'end'
		})
		this.iconOnly = !hasLabel
	}

	protected override firstUpdated() {
		this.syncIconOnly()
	}

	/** Called when a `<fieldset disabled>` around the button is toggled. */
	formDisabledCallback(disabled: boolean) {
		this.disabled = disabled
	}

	private onClick(event: Event) {
		if (this.disabled || this.loading) {
			event.preventDefault()
			event.stopPropagation()
			return
		}
		const form = this.internals.form
		if (this.type === 'submit') {
			form?.requestSubmit()
		} else if (this.type === 'reset') {
			form?.reset()
		}
	}

	protected override render() {
		const content = html`
			<span class="content">
				<slot name="icon"></slot>
				<blockkit-text
					class="label"
					size=${this.size === 'lg' ? 'md' : 'xs'}
					weight="semibold"
					?hidden=${this.iconOnly}
				>
					<slot
						@slotchange=${() => {
							this.syncIconOnly()
						}}
					></slot>
				</blockkit-text>
				<slot name="end"></slot>
			</span>
			${this.loading ? html`<blockkit-icon class="spinner" .icon=${spinnerIcon}></blockkit-icon>` : nothing}
		`
		if (this.href !== undefined) {
			return html`
				<a
					class="control"
					href=${ifDefined(this.disabled ? undefined : this.href)}
					role=${ifDefined(this.disabled ? 'link' : undefined)}
					aria-disabled=${ifDefined(this.disabled ? 'true' : undefined)}
					aria-label=${ifDefined(this.label || undefined)}
					aria-busy=${ifDefined(this.loading ? 'true' : undefined)}
					@click=${this.onClick}
					>${content}</a
				>
			`
		}
		return html`
			<button
				class="control"
				type="button"
				?disabled=${this.disabled}
				aria-label=${ifDefined(this.label || undefined)}
				aria-busy=${ifDefined(this.loading ? 'true' : undefined)}
				aria-haspopup=${ifDefined(this.expanded === undefined ? undefined : 'menu')}
				aria-expanded=${ifDefined(this.expanded === undefined ? undefined : String(this.expanded))}
				@click=${this.onClick}
			>
				${content}
			</button>
		`
	}
}

customElements.define('blockkit-button', BlockkitButton)

declare global {
	interface HTMLElementTagNameMap {
		'blockkit-button': BlockkitButton
	}
}
