import { css, html, LitElement, nothing } from 'lit'
import { unsafeHTML } from 'lit/directives/unsafe-html.js'

/**
 * A duotone icon. Without a `tone` it takes the text colour; without a `size` it
 * is 1em, and containers such as `blockkit-sidebar` and `blockkit-button` size it themselves.
 * Pass the SVG markup of an `@getblockkit/design-system` export as `icon`.
 *
 * @example
 * import gearIcon from '@getblockkit/design-system/svgs/gear.svg?raw'
 * html`<blockkit-icon .icon=${gearIcon} tone="accent" size="24"></blockkit-icon>`
 */
export class BlockkitIcon extends LitElement {
	static override properties = {
		icon: { attribute: false },
		tone: { type: String, reflect: true },
		size: { type: Number },
	}

	static override styles = css`
		:host {
			display: inline-flex;
			flex-shrink: 0;
			width: var(--_size, 1em);
			height: var(--_size, 1em);
			color: var(--_color, currentColor);
		}
		:host([hidden]) {
			display: none;
		}
		:host([tone='neutral']) {
			--_color: var(--blockkit-neutral-foreground);
		}
		:host([tone='info']) {
			--_color: var(--blockkit-info-foreground);
		}
		:host([tone='success']) {
			--_color: var(--blockkit-success-foreground);
		}
		:host([tone='warning']) {
			--_color: var(--blockkit-warning-foreground);
		}
		:host([tone='danger']) {
			--_color: var(--blockkit-danger-foreground);
		}
		:host([tone='accent']) {
			--_color: var(--blockkit-accent-foreground);
		}
		svg {
			width: 100%;
			height: 100%;
		}
	`

	/** SVG markup, e.g. `gearIcon` from `@getblockkit/design-system/svgs/gear.svg?raw`. */
	declare icon: string | undefined
	declare tone: ('neutral' | 'info' | 'success' | 'warning' | 'danger' | 'accent') | undefined
	/** In pixels. */
	declare size: number | undefined

	override connectedCallback() {
		super.connectedCallback()
		this.setAttribute('aria-hidden', 'true')
	}

	protected override willUpdate() {
		if (this.size) {
			this.style.setProperty('--_size', `${this.size}px`)
		} else {
			this.style.removeProperty('--_size')
		}
	}

	protected override render() {
		return this.icon ? html`${unsafeHTML(this.icon)}` : nothing
	}
}

customElements.define('blockkit-icon', BlockkitIcon)

declare global {
	interface HTMLElementTagNameMap {
		'blockkit-icon': BlockkitIcon
	}
}
