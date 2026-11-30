import { css, html, LitElement } from 'lit'

export type TextSize = '2xs' | 'xs' | 'sm' | 'md' | 'xl'
export type TextWeight = 'medium' | 'semibold'

/**
 * Text: a heading, a paragraph, or a run of text inside one or inside a component's label.
 * Modelled on Shopify's `s-heading`, `s-paragraph` and `s-text`.
 *
 * - `size`: `2xs` 11px · `xs` 12px · `sm` 13px (default) · `md` 14px · `xl` 20px. At `xl` it is a
 *   page title, announced to screen readers as a heading (level 2).
 * - `weight`: `medium` · `semibold`
 * - `tone`: `neutral` (grey, for supporting lines) · `info` · `success` · `warning` · `danger` ·
 *   `accent`, in that tone's colour
 * - `inline`: flows inside other text instead of taking its own line, at the size of the text around
 *   it unless `size` is set
 *
 * @slot - The text.
 *
 * @example <blockkit-text size="xl" weight="semibold">Balance</blockkit-text>
 * @example <blockkit-text size="md" weight="semibold">Payout history</blockkit-text>
 * @example <blockkit-text tone="neutral">Payouts to your bank account.</blockkit-text>
 * @example <blockkit-text>Your payout of <blockkit-text inline weight="semibold">$978.32</blockkit-text> is on its way.</blockkit-text>
 */
export class BlockkitText extends LitElement {
	static override properties = {
		size: { type: String, reflect: true },
		weight: { type: String, reflect: true },
		tone: { type: String, reflect: true },
		inline: { type: Boolean, reflect: true },
	}

	static override styles = css`
		:host {
			display: block;
			margin: 0;
			font-family: var(--blockkit-font-sans);
			font-size: var(--blockkit-text-sm);
			line-height: var(--blockkit-text-sm-line-height);
		}
		:host([inline]) {
			display: inline;
			font-size: inherit;
			line-height: inherit;
		}
		:host([size='2xs']) {
			font-size: var(--blockkit-text-2xs);
			line-height: var(--blockkit-text-2xs-line-height);
		}
		:host([size='xs']) {
			font-size: var(--blockkit-text-xs);
			line-height: var(--blockkit-text-xs-line-height);
		}
		:host([size='sm']) {
			font-size: var(--blockkit-text-sm);
			line-height: var(--blockkit-text-sm-line-height);
		}
		:host([size='md']) {
			font-size: var(--blockkit-text-md);
			line-height: var(--blockkit-text-md-line-height);
		}
		:host([size='xl']) {
			font-size: var(--blockkit-text-xl);
			line-height: var(--blockkit-text-xl-line-height);
			letter-spacing: -0.01em;
		}
		:host([weight='medium']) {
			font-weight: 500;
		}
		:host([weight='semibold']) {
			font-weight: 600;
		}
		:host([tone='neutral']) {
			color: var(--blockkit-neutral-foreground);
		}
		:host([tone='info']) {
			color: var(--blockkit-info-foreground);
		}
		:host([tone='success']) {
			color: var(--blockkit-success-foreground);
		}
		:host([tone='warning']) {
			color: var(--blockkit-warning-foreground);
		}
		:host([tone='danger']) {
			color: var(--blockkit-danger-foreground);
		}
		:host([tone='accent']) {
			color: var(--blockkit-accent-foreground);
		}
	`

	declare size: TextSize | undefined
	declare weight: TextWeight | undefined
	declare tone: ('neutral' | 'info' | 'success' | 'warning' | 'danger' | 'accent') | undefined
	declare inline: boolean

	constructor() {
		super()
		this.inline = false
	}

	/** A page title (`xl`) is announced as a heading. */
	protected override willUpdate() {
		if (this.size === 'xl') {
			this.setAttribute('role', 'heading')
			this.setAttribute('aria-level', '2')
		} else {
			this.removeAttribute('role')
			this.removeAttribute('aria-level')
		}
	}

	protected override render() {
		return html`<slot></slot>`
	}
}

customElements.define('blockkit-text', BlockkitText)

declare global {
	interface HTMLElementTagNameMap {
		'blockkit-text': BlockkitText
	}
}
