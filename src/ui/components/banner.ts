import { css, html, LitElement, nothing } from 'lit'
import checkCircleIcon from '../svgs/check-circle.svg?raw'
import infoIcon from '../svgs/info.svg?raw'
import warningIcon from '../svgs/warning.svg?raw'
import warningCircleIcon from '../svgs/warning-circle.svg?raw'
import './icon'
import './text'

/** The icon each tone leads with. */
const TONE_ICONS: Record<'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'accent', string> =
	{
		neutral: infoIcon,
		info: infoIcon,
		success: checkCircleIcon,
		warning: warningIcon,
		danger: warningCircleIcon,
		accent: infoIcon,
	}

/**
 * A tinted message across a page, e.g. a problem that needs the merchant's attention, with an
 * optional action. Danger banners are announced as alerts, the others as status messages.
 *
 * - `tone`: `neutral` (default) · `info` · `success` · `warning` · `danger` · `accent`; picks the
 *   colour and the icon
 * - `heading`: the bold first line
 *
 * @slot - The message under the heading.
 * @slot action - An optional `blockkit-button`, tinted to match.
 *
 * @example
 * <blockkit-banner tone="danger" heading="High risk of fraud detected">
 *   Please help determine if your recent order is fraudulent.
 *   <blockkit-button slot="action" size="sm">View risk analysis</blockkit-button>
 * </blockkit-banner>
 */
export class BlockkitBanner extends LitElement {
	static override properties = {
		tone: { type: String, reflect: true },
		heading: { type: String },
	}

	static override styles = css`
		:host {
			--_background: var(--blockkit-neutral-background);
			--_foreground: var(--blockkit-neutral-foreground);

			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 0.75rem 1rem;
			box-sizing: border-box;
			padding: 0.875rem 1rem;
			border-radius: var(--blockkit-radius);
			background: var(--_background);
			color: color-mix(in oklch, var(--_foreground) 80%, var(--blockkit-card-foreground));
		}
		:host([hidden]) {
			display: none;
		}
		:host([tone='info']) {
			--_background: var(--blockkit-info-background);
			--_foreground: var(--blockkit-info-foreground);
		}
		:host([tone='success']) {
			--_background: var(--blockkit-success-background);
			--_foreground: var(--blockkit-success-foreground);
		}
		:host([tone='warning']) {
			--_background: var(--blockkit-warning-background);
			--_foreground: var(--blockkit-warning-foreground);
		}
		:host([tone='danger']) {
			--_background: var(--blockkit-danger-background);
			--_foreground: var(--blockkit-danger-foreground);
		}
		:host([tone='accent']) {
			--_background: var(--blockkit-accent-background);
			--_foreground: var(--blockkit-accent-foreground);
		}
		.content {
			display: grid;
			flex: 1 1 16rem;
			grid-template-columns: auto 1fr;
			gap: 0.125rem 0.5rem;
			align-items: center;
			min-width: 0;
		}
		blockkit-icon {
			color: var(--_foreground);
		}
		.heading {
			color: color-mix(in oklch, var(--_foreground) 35%, var(--blockkit-card-foreground));
		}
		.message {
			grid-column: 2;
		}
		/* Without a heading, the icon sits beside the message instead. */
		.content.no-heading .message {
			grid-column: auto;
		}
		::slotted([slot='action']) {
			flex-shrink: 0;
			--blockkit-button-background: color-mix(in oklch, var(--_foreground) 14%, transparent);
			--blockkit-button-border: transparent;
			--blockkit-button-foreground: color-mix(
				in oklch,
				var(--_foreground) 35%,
				var(--blockkit-card-foreground)
			);
		}
	`

	declare tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'accent'
	declare heading: string | undefined

	constructor() {
		super()
		this.tone = 'neutral'
	}

	override connectedCallback() {
		super.connectedCallback()
		this.syncRole()
	}

	protected override updated() {
		this.syncRole()
	}

	/** Danger interrupts a screen reader; the other tones wait their turn. */
	private syncRole() {
		this.setAttribute('role', this.tone === 'danger' ? 'alert' : 'status')
	}

	protected override render() {
		return html`<div class="content ${this.heading ? '' : 'no-heading'}">
				<blockkit-icon .icon=${TONE_ICONS[this.tone] ?? infoIcon} size="14"></blockkit-icon>
				${
					this.heading
						? html`<blockkit-text class="heading" size="md" weight="medium">${this.heading}</blockkit-text>`
						: nothing
				}
				<blockkit-text class="message" size="md"><slot></slot></blockkit-text>
			</div>
			<slot name="action"></slot>`
	}
}

customElements.define('blockkit-banner', BlockkitBanner)

declare global {
	interface HTMLElementTagNameMap {
		'blockkit-banner': BlockkitBanner
	}
}
