import { css } from 'lit'

/**
 * A native radio restyled to match `checkboxStyles`: an outlined circle that fills dark, with a
 * white dot, when checked.
 */
export const radioStyles = css`
	input[type='radio'] {
		appearance: none;
		display: block;
		box-sizing: border-box;
		width: 1rem;
		height: 1rem;
		margin: 0;
		border: var(--blockkit-border-width) solid var(--blockkit-checkbox-border);
		border-radius: 50%;
		background: var(--blockkit-card);
		box-shadow: inset 0 1px 1px oklch(0 0 0 / 6%);
		cursor: pointer;
	}
	input[type='radio']:hover {
		border-color: var(--blockkit-checkbox-checked);
	}
	input[type='radio']:checked {
		border-color: var(--blockkit-checkbox-checked);
		background: radial-gradient(circle, white 0 0.1875rem, var(--blockkit-checkbox-checked) 0.21875rem);
	}
	input[type='radio']:focus-visible {
		outline: 2px solid var(--blockkit-sidebar-ring);
		outline-offset: 2px;
	}
	input[type='radio']:disabled {
		cursor: not-allowed;
		opacity: 0.5;
	}
`
