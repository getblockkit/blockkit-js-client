import { css, html, LitElement, nothing } from 'lit'

/**
 * A bordered frame for a picture: a feature's illustration, a product photo or a brand logo.
 *
 * It is 2:1 and as wide as its container; size it with CSS for other uses, e.g.
 * `width: 2.5rem; aspect-ratio: 1` for a logo beside a list row.
 *
 * - `src`: the picture's URL; `alt`: its text alternative (leave empty for a decorative picture)
 *
 * A picture is shown whole, fitted inside the frame, so nothing of it is cut off. A logo, an `.svg` URL or a slotted `<svg>`, is centred with
 * space around it. Empty, the frame is tinted, as a placeholder.
 *
 * @slot - The picture, in place of `src`: an `<img>` or an `<svg>`.
 *
 * @example
 * <blockkit-thumbnail style="max-width: 20rem"></blockkit-thumbnail>
 *
 * @example
 * <blockkit-thumbnail src="https://example.com/logo.svg" alt="Discord" style="width: 2.5rem; aspect-ratio: 1"></blockkit-thumbnail>
 */
export class BlockkitThumbnail extends LitElement {
	static override properties = {
		src: { type: String },
		alt: { type: String },
		empty: { type: Boolean, reflect: true },
		slotted: { state: true },
	}

	static override styles = css`
		:host {
			display: flex;
			flex-shrink: 0;
			align-items: center;
			justify-content: center;
			box-sizing: border-box;
			aspect-ratio: 2 / 1;
			overflow: hidden;
			border: var(--blockkit-border-width) solid var(--blockkit-card-border);
			border-radius: var(--blockkit-radius-sm);
			background: var(--blockkit-card);
		}
		:host([empty]) {
			background: var(--blockkit-sidebar-accent);
		}
		img,
		::slotted(img) {
			display: block;
			width: 100%;
			height: 100%;
			object-fit: contain;
		}
		img.mark,
		::slotted(svg) {
			display: block;
			width: 60%;
			height: 60%;
			object-fit: contain;
		}
	`

	declare src: string
	declare alt: string
	/** Set automatically while there is no `src` and nothing is slotted in. */
	declare empty: boolean
	/** Whether anything is slotted in. */
	declare slotted: boolean

	constructor() {
		super()
		this.src = ''
		this.alt = ''
		this.empty = true
		this.slotted = false
	}

	/** Whether `src` points at an SVG, which is treated as a logo rather than a photo. */
	private get srcIsSvg(): boolean {
		try {
			return new URL(this.src, document.baseURI).pathname.toLowerCase().endsWith('.svg')
		} catch {
			return false
		}
	}

	protected override willUpdate() {
		this.empty = !this.src && !this.slotted
	}

	protected override render() {
		return html`
			${this.src ? html`<img class=${this.srcIsSvg ? 'mark' : ''} src=${this.src} alt=${this.alt} />` : nothing}
			<slot
				@slotchange=${(event: Event) => {
					this.slotted = (event.target as HTMLSlotElement).assignedElements().length > 0
				}}
			></slot>
		`
	}
}

customElements.define('blockkit-thumbnail', BlockkitThumbnail)

declare global {
	interface HTMLElementTagNameMap {
		'blockkit-thumbnail': BlockkitThumbnail
	}
}
