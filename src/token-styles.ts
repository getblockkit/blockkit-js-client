import { unsafeCSS } from 'lit'
import tokensCss from './ui/tokens.css?inline'

/**
 * The tokens' `:root {` rule. Whitespace is optional: a production build minifies the inlined CSS
 * to `:root{`.
 */
const ROOT_SELECTOR_REGEX = /:root\s*\{/

/** The tokens' `.dark {` rule, after the start of the file, a newline or a `}` (minified). */
const DARK_SELECTOR_REGEX = /(^|[\s}])\.dark\s*\{/

/**
 * The design system's tokens, set on an element rather than the page's `:root`, so it looks the
 * same on any page. `class="blockkit-dark-theme"` on the element switches to the dark ones.
 */
export const tokenStyles = unsafeCSS(
	tokensCss
		.replace(ROOT_SELECTOR_REGEX, ':host {')
		.replace(DARK_SELECTOR_REGEX, '$1:host(.blockkit-dark-theme) {'),
)
