import './ui'
import { css, html, LitElement, nothing } from 'lit'
import { findCheckout } from './cart'
import type { BlockkitCheckout } from './checkout'
import { BlockkitEvent } from './enums'
import { formatMoney } from './format'
import { tokenStyles } from './token-styles'
import type { Money } from './types'
import type { ButtonVariant } from './ui/components/button'

/** What both cart buttons look like: a button that fills the element. */
const buttonStyles = css`
	:host {
		display: inline-flex;
		font-family: var(--blockkit-font-sans);
	}
	:host([hidden]) {
		display: none;
	}
	blockkit-button {
		flex: 1;
	}
`

/** The currency an empty cart's total shows in, before a checkout session tells it. */
const EMPTY_CART_CURRENCY = 'EUR'

/** The cart a cart button acts on: the `<blockkit-checkout>` named by `for`, or the page's first. */
function checkoutFor(forId: string): BlockkitCheckout | null {
	return findCheckout(forId) as BlockkitCheckout | null
}

/**
 * `<blockkit-add-to-cart price-id="price_…">Add to cart</blockkit-add-to-cart>`: a button that
 * adds a price to the cart, as Hydrogen's `AddToCartButton`. The cart is the page's
 * `<blockkit-checkout>` without a `checkout-session-id`, or the one whose ID `for` names.
 *
 * - `price-id`: the price to add (`price_…`)
 * - `quantity`: how many to add (default 1)
 * - `for`: ID of the `<blockkit-checkout>` to add to, when the page has more than one
 * - `variant`: the button's look, as `blockkit-button`'s (default `primary`)
 * - `disabled`
 * - `accessible-adding-to-cart-label`: what screen readers hear while it adds (default
 *   `Adding to cart`)
 *
 * It shows a spinner while adding. A failure goes to the checkout's `blockkit:error`.
 *
 * @slot - The label.
 */
export class BlockkitAddToCart extends LitElement {
	static override properties = {
		priceId: { attribute: 'price-id' },
		quantity: { type: Number },
		for: { attribute: 'for' },
		variant: { reflect: true },
		disabled: { type: Boolean, reflect: true },
		accessibleAddingToCartLabel: { attribute: 'accessible-adding-to-cart-label' },
		adding: { state: true },
	}

	static override styles = [tokenStyles, buttonStyles]

	declare priceId: string
	declare quantity: number
	declare for: string
	declare variant: ButtonVariant
	declare disabled: boolean
	declare accessibleAddingToCartLabel: string
	/** Whether the price is being added. */
	declare protected adding: boolean

	constructor() {
		super()
		this.priceId = ''
		this.quantity = 1
		this.for = ''
		this.variant = 'primary'
		this.disabled = false
		this.accessibleAddingToCartLabel = 'Adding to cart'
		this.adding = false
	}

	/** Adds the price to the cart. */
	private async add() {
		const checkout = checkoutFor(this.for)

		if (!checkout || !this.priceId || this.adding) {
			return
		}

		this.adding = true

		try {
			await checkout.addToCart(this.priceId, this.quantity)
		} catch {
			// The checkout reports it with `blockkit:error` and shows it in the cart.
		} finally {
			this.adding = false
		}
	}

	protected override render() {
		return html`<blockkit-button
			variant=${this.variant}
			?loading=${this.adding}
			?disabled=${this.disabled || !this.priceId}
			.label=${this.adding ? this.accessibleAddingToCartLabel : ''}
			@click=${() => {
				void this.add()
			}}
		>
			<slot></slot>
		</blockkit-button>`
	}
}

/**
 * `<blockkit-open-cart>Cart</blockkit-open-cart>`: a button that opens the cart, the page's
 * `<blockkit-checkout>` without a `checkout-session-id`, or the one whose ID `for` names.
 *
 * - `for`: ID of the `<blockkit-checkout>` to open, when the page has more than one
 * - `variant`: the button's look, as `blockkit-button`'s (default `secondary`)
 * - `label`: its accessible name, for a button with only an icon
 *
 * After the label it shows what the cart costs, `€0.00` while it's empty.
 *
 * @slot - The label.
 * @slot icon - A leading icon, e.g. a `<blockkit-icon>` of a bag.
 */
export class BlockkitOpenCart extends LitElement {
	static override properties = {
		for: { attribute: 'for' },
		variant: { reflect: true },
		label: {},
		total: { state: true },
	}

	static override styles = [
		tokenStyles,
		buttonStyles,
		css`
			.total {
				font-variant-numeric: tabular-nums;
				white-space: nowrap;
			}
		`,
	]

	declare for: string
	declare variant: ButtonVariant
	declare label: string
	/** What the cart costs, or null while it's empty. */
	declare protected total: Money | null

	constructor() {
		super()
		this.for = ''
		this.variant = 'secondary'
		this.label = ''
		this.total = null
	}

	override connectedCallback() {
		super.connectedCallback()
		this.total = checkoutFor(this.for)?.total ?? null
		document.addEventListener(BlockkitEvent.TotalChange, this.onTotalChange)
	}

	override disconnectedCallback() {
		super.disconnectedCallback()
		document.removeEventListener(BlockkitEvent.TotalChange, this.onTotalChange)
	}

	/** Follows what this button's cart costs. */
	private readonly onTotalChange = (event: Event) => {
		if (event.target !== checkoutFor(this.for)) {
			return
		}
		this.total = (event as CustomEvent<{ total: Money | null }>).detail.total
	}

	/** Whether the element holds a label besides its icon, so the button isn't icon-only. */
	private get hasLabel(): boolean {
		return [...this.childNodes].some((node) => {
			if (node.nodeType === Node.TEXT_NODE) {
				return (node.textContent ?? '').trim() !== ''
			}
			return node instanceof Element && node.slot !== 'icon'
		})
	}

	protected override render() {
		return html`<blockkit-button
			variant=${this.variant}
			label=${this.label || nothing}
			@click=${() => {
				checkoutFor(this.for)?.show()
			}}
		>
			<slot name="icon" slot="icon"></slot>
			${this.hasLabel ? html`<slot></slot>` : nothing}
			<span class="total">${formatMoney(this.total?.amount ?? 0, this.total?.currency ?? EMPTY_CART_CURRENCY)}</span>
		</blockkit-button>`
	}
}

if (typeof customElements !== 'undefined') {
	if (!customElements.get('blockkit-add-to-cart')) {
		customElements.define('blockkit-add-to-cart', BlockkitAddToCart)
	}

	if (!customElements.get('blockkit-open-cart')) {
		customElements.define('blockkit-open-cart', BlockkitOpenCart)
	}
}

declare global {
	interface HTMLElementTagNameMap {
		'blockkit-add-to-cart': BlockkitAddToCart
		'blockkit-open-cart': BlockkitOpenCart
	}
}
