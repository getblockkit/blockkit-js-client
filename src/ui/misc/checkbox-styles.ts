import { css } from 'lit'

/**
 * A native checkbox restyled as a dark, slightly glossy square with a white tick, like Shopify's.
 * Unchecked it is an outlined box on the card colour.
 */
export const checkboxStyles = css`
	input[type='checkbox'] {
		appearance: none;
		display: block;
		box-sizing: border-box;
		width: 1rem;
		height: 1rem;
		margin: 0;
		border: var(--blockkit-border-width) solid var(--blockkit-checkbox-border);
		border-radius: 0.3125rem;
		background: var(--blockkit-card) center / 0.625rem no-repeat;
		box-shadow: inset 0 1px 1px oklch(0 0 0 / 6%);
		cursor: pointer;
		transition: background-color 100ms, border-color 100ms;
	}
	input[type='checkbox']:hover {
		border-color: var(--blockkit-checkbox-checked);
	}
	input[type='checkbox']:checked,
	input[type='checkbox']:indeterminate {
		border-color: var(--blockkit-checkbox-checked);
		background-color: var(--blockkit-checkbox-checked);
		box-shadow:
			inset 0 1px 0 oklch(1 0 0 / 25%),
			inset 0 -1px 1px oklch(0 0 0 / 40%),
			0 1px 1px oklch(0 0 0 / 15%);
	}
	input[type='checkbox']:checked {
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 256 256' fill='white'%3E%3Cpath d='M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z'/%3E%3C/svg%3E");
	}
	input[type='checkbox']:indeterminate {
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 256 256' fill='white'%3E%3Cpath d='M228,128a12,12,0,0,1-12,12H40a12,12,0,0,1,0-24H216A12,12,0,0,1,228,128Z'/%3E%3C/svg%3E");
	}
	input[type='checkbox']:focus-visible {
		outline: 2px solid var(--blockkit-sidebar-ring);
		outline-offset: 2px;
	}
	input[type='checkbox']:disabled {
		cursor: not-allowed;
		opacity: 0.5;
	}
`
