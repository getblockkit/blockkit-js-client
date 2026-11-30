import { css, html, LitElement } from 'lit'

/**
 * A short piece of code or a technical value set in monospace on a tinted chip, e.g. a server
 * address, an id or a command. Sits inline with the text around it.
 *
 * @slot - The code.
 *
 * @example <blockkit-code>play.example.net:25575</blockkit-code>
 */
export class BlockkitCode extends LitElement {
	static override styles = css`
		:host {
			display: inline-block;
			box-sizing: border-box;
			max-width: 100%;
			padding: 0 0.3125rem;
			overflow: hidden;
			border: var(--blockkit-border-width) solid var(--blockkit-card-border);
			border-radius: 0.375rem;
			background: var(--blockkit-sidebar-accent);
			color: var(--blockkit-card-foreground);
			font-family: var(--blockkit-font-mono);
			font-size: var(--blockkit-text-xs);
			line-height: var(--blockkit-text-sm-line-height);
			text-overflow: ellipsis;
			white-space: nowrap;
			vertical-align: middle;
		}
	`

	protected override render() {
		return html`<code style="font: inherit"><slot></slot></code>`
	}
}

customElements.define('blockkit-code', BlockkitCode)

declare global {
	interface HTMLElementTagNameMap {
		'blockkit-code': BlockkitCode
	}
}
