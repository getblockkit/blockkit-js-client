import { css } from 'lit'

/**
 * Styles both elements share. Every colour, radius and space is a `--blockkit-*` variable with a
 * default set on `:host`, so a merchant overrides them with ordinary CSS on the element, or with
 * the `custom-styles` attribute. `class="blockkit-dark-theme"` on the element switches to dark.
 */
export const baseStyles = css`
	:host {
		--_brand: var(--blockkit-color-brand, #5b4bff);
		--_brand-contrast: var(--blockkit-color-brand-contrast, #ffffff);
		--_focus: var(--blockkit-color-focus, var(--_brand));
		--_loader: var(--blockkit-color-loader, var(--_brand));
		--_background: var(--blockkit-color-background, #ffffff);
		--_surface: var(--blockkit-color-surface, #f6f6f9);
		--_border: var(--blockkit-color-border, #dcdce6);
		--_text: var(--blockkit-color-text-primary, #16161d);
		--_text-muted: var(--blockkit-color-text-secondary, #62627a);
		--_danger: var(--blockkit-color-danger, #c8283c);
		--_success: var(--blockkit-color-success, #1b8a4b);
		--_radius: var(--blockkit-radius-medium, 10px);
		--_space-s: var(--blockkit-space-small, 8px);
		--_space-m: var(--blockkit-space-medium, 16px);
		--_space-l: var(--blockkit-space-large, 24px);

		display: block;
		box-sizing: border-box;
		color: var(--_text);
		font-family: var(
			--blockkit-typography-brand,
			system-ui,
			-apple-system,
			'Segoe UI',
			Roboto,
			sans-serif
		);
		font-size: 15px;
		line-height: 1.45;
	}

	:host(.blockkit-dark-theme) {
		--_brand: var(--blockkit-color-brand, #8b80ff);
		--_brand-contrast: var(--blockkit-color-brand-contrast, #0e0e14);
		--_background: var(--blockkit-color-background, #15151c);
		--_surface: var(--blockkit-color-surface, #1e1e28);
		--_border: var(--blockkit-color-border, #343444);
		--_text: var(--blockkit-color-text-primary, #f2f2f7);
		--_text-muted: var(--blockkit-color-text-secondary, #a4a4ba);
		--_danger: var(--blockkit-color-danger, #ff6b7d);
		--_success: var(--blockkit-color-success, #4ad08a);
	}

	:host([hidden]) {
		display: none;
	}

	:host([presentation='modal']) {
		display: contents;
	}

	*,
	*::before,
	*::after {
		box-sizing: inherit;
	}

	.panel {
		background: var(--_background);
		border: 1px solid var(--_border);
		border-radius: calc(var(--_radius) * 1.5);
		padding: var(--_space-l);
		display: flex;
		flex-direction: column;
		gap: var(--_space-m);
	}

	dialog {
		width: min(34rem, calc(100vw - 2rem));
		max-height: calc(100vh - 2rem);
		padding: 0;
		border: 0;
		background: transparent;
		color: inherit;
		overflow: visible;
	}

	dialog::backdrop {
		background: rgb(10 10 20 / 0.55);
	}

	dialog .panel {
		max-height: calc(100vh - 2rem);
		overflow: auto;
		box-shadow: 0 24px 64px rgb(0 0 0 / 0.28);
	}

	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--_space-m);
	}

	h2,
	h3 {
		margin: 0;
		font-weight: 650;
	}

	h2 {
		font-size: 1.2rem;
	}

	h3 {
		font-size: 0.8rem;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--_text-muted);
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.muted {
		color: var(--_text-muted);
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	button {
		font: inherit;
		cursor: pointer;
	}

	button:focus-visible,
	input:focus-visible,
	label:has(input:focus-visible) {
		outline: 2px solid var(--_focus);
		outline-offset: 2px;
	}

	.primary,
	.secondary,
	.danger {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: var(--_space-s);
		min-height: 2.75rem;
		padding: 0 var(--_space-m);
		border-radius: var(--_radius);
		border: 1px solid transparent;
		font-weight: 600;
	}

	.primary {
		background: var(--_brand);
		color: var(--_brand-contrast);
	}

	.secondary {
		background: var(--_background);
		border-color: var(--_border);
		color: var(--_text);
	}

	.danger {
		background: var(--_background);
		border-color: var(--_danger);
		color: var(--_danger);
	}

	button:disabled {
		opacity: 0.55;
		cursor: not-allowed;
	}

	.icon-button {
		display: grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		padding: 0;
		border: 0;
		border-radius: 999px;
		background: transparent;
		color: var(--_text-muted);
		font-size: 1.4rem;
		line-height: 1;
	}

	.icon-button:hover {
		background: var(--_surface);
	}

	.banner {
		padding: var(--_space-s) var(--_space-m);
		border: 1px solid var(--_danger);
		border-radius: var(--_radius);
		color: var(--_danger);
		background: color-mix(in srgb, var(--_danger) 8%, var(--_background));
	}

	.state {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--_space-s);
		padding: var(--_space-l) 0;
		text-align: center;
	}

	.loader {
		width: 1.75rem;
		height: 1.75rem;
		border: 3px solid var(--_border);
		border-top-color: var(--_loader);
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}

	.badge {
		display: inline-block;
		padding: 0 var(--_space-s);
		border-radius: 999px;
		background: var(--_surface);
		color: var(--_text-muted);
		font-size: 0.75rem;
		font-weight: 600;
	}

	.badge.success {
		color: var(--_success);
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.loader {
			animation-duration: 2.4s;
		}
	}
`
