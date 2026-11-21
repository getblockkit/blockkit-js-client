import { css, html, nothing, type TemplateResult } from 'lit'
import { type BlockkitError, toBlockkitError } from './api'
import { BlockkitElement } from './base-element'
import { BlockkitEvent, CheckoutStatus, PaymentOutcome } from './enums'
import { formatMoney } from './format'
import { baseStyles } from './styles'
import type {
	BlockkitClient,
	BlockkitErrorShape,
	CheckoutSession,
	Payment,
	PaymentMethod,
} from './types'

/** Handlers set on the object `blockkit:ready` delivers, as an alternative to listening for events. */
export interface CheckoutCallbacks {
	/** Called once a payment goes through. */
	onPaymentSuccess?: (event: { payment: Payment }) => void
	/** Called when a payment fails; the checkout already shows the error. */
	onPaymentFailure?: (event: { error: BlockkitErrorShape }) => void
}

/**
 * `<blockkit-checkout client-token="…">`: shows an order and takes payment for it.
 *
 * Embed it inline, or set `presentation="modal"` and open it with `show()` or the `open` attribute.
 * Slots: `checkout-complete` replaces the success screen, `checkout-error` the load error screen.
 * Events: `blockkit:ready`, `blockkit:payment-success`, `blockkit:payment-failure`,
 * `blockkit:error`, `blockkit:open` and `blockkit:close`.
 */
export class BlockkitCheckout extends BlockkitElement<CheckoutCallbacks> {
	static properties = {
		...BlockkitElement.properties,
		session: { state: true },
		paymentMethodId: { state: true },
		paying: { state: true },
		payment: { state: true },
		paymentError: { state: true },
	}

	static styles = [
		baseStyles,
		css`
			.items {
				display: flex;
				flex-direction: column;
				gap: var(--_space-s);
			}

			.item {
				display: flex;
				align-items: center;
				gap: var(--_space-m);
			}

			.item img {
				width: 2.5rem;
				height: 2.5rem;
				border-radius: var(--_radius);
				object-fit: cover;
			}

			.item .label {
				flex: 1;
			}

			.total {
				display: flex;
				justify-content: space-between;
				padding-top: var(--_space-m);
				border-top: 1px solid var(--_border);
				font-weight: 650;
			}

			fieldset {
				display: flex;
				flex-direction: column;
				gap: var(--_space-s);
				margin: 0;
				padding: 0;
				border: 0;
			}

			.method {
				display: flex;
				align-items: center;
				gap: var(--_space-m);
				padding: var(--_space-m);
				border: 1px solid var(--_border);
				border-radius: var(--_radius);
				cursor: pointer;
			}

			.method:has(input:checked) {
				border-color: var(--_brand);
				background: color-mix(in srgb, var(--_brand) 6%, var(--_background));
			}

			.method input {
				accent-color: var(--_brand);
			}

			.method img {
				width: 1.75rem;
				height: 1.75rem;
				object-fit: contain;
			}

			.method .label {
				display: flex;
				flex-direction: column;
			}

			form {
				display: flex;
				flex-direction: column;
				gap: var(--_space-m);
			}

			.check {
				display: grid;
				place-items: center;
				width: 3rem;
				height: 3rem;
				border-radius: 50%;
				background: color-mix(in srgb, var(--_success) 14%, var(--_background));
				color: var(--_success);
				font-size: 1.5rem;
			}
		`,
	]

	/** The order being paid. */
	declare protected session?: CheckoutSession
	/** The payment method the player picked. */
	declare protected paymentMethodId: string
	/** Whether a payment is in flight. */
	declare protected paying: boolean
	/** The payment that went through, once it has. */
	declare protected payment?: Payment
	/** Why the last payment attempt failed. */
	declare protected paymentError?: BlockkitErrorShape

	constructor() {
		super()
		this.paymentMethodId = ''
		this.paying = false
	}

	protected get heading(): string {
		return 'Checkout'
	}

	protected async load(client: BlockkitClient): Promise<void> {
		const session = await client.getCheckoutSession()

		this.session = session
		this.payment =
			session.status === CheckoutStatus.Paid ? (session.payment ?? undefined) : undefined
		this.paymentError = undefined
		this.paymentMethodId = session.paymentMethods[0]?.id ?? ''
	}

	protected renderLoadError(error: BlockkitError): TemplateResult {
		return html`<slot name="checkout-error">
			<div class="banner" role="alert">${error.message}</div>
			<button class="secondary" type="button" @click=${() => {
				this.reload()
			}}>
				Try again
			</button>
		</slot>`
	}

	protected renderContent(): TemplateResult {
		const session = this.session

		if (!session) {
			return html``
		}

		if (session.status === CheckoutStatus.Paid || this.payment) {
			return this.#renderComplete(session)
		}

		return html`
			<ul class="items" aria-label="Order summary">
				${session.lineItems.map((item) => {
					return html`<li class="item">
						${item.thumbnailUrl ? html`<img src=${item.thumbnailUrl} alt="" />` : nothing}
						<span class="label">
							${item.label}
							${item.quantity > 1 ? html`<span class="muted">× ${item.quantity}</span>` : nothing}
						</span>
						<span>${formatMoney(item.amount, session.currency)}</span>
					</li>`
				})}
			</ul>
			<div class="total">
				<span>Total</span>
				<span>${formatMoney(session.amount, session.currency)}</span>
			</div>
			${this.#renderForm(session)}
		`
	}

	/** Renders the payment method picker and pay button. */
	#renderForm(session: CheckoutSession): TemplateResult {
		if (session.paymentMethods.length === 0) {
			return html`<div class="banner" role="alert">No payment methods are available.</div>`
		}

		return html`<form
			@submit=${(event: SubmitEvent) => {
				event.preventDefault()
				void this.#pay()
			}}
		>
			<fieldset ?disabled=${this.paying}>
				<legend class="sr-only">Payment method</legend>
				${session.paymentMethods.map((method) => {
					return this.#renderMethod(method)
				})}
			</fieldset>
			${
				this.paymentError
					? html`<div class="banner" role="alert">
							${this.paymentError.message}
							${
								this.paymentError.diagnosticsId
									? html`<div class="muted">Reference: ${this.paymentError.diagnosticsId}</div>`
									: nothing
							}
						</div>`
					: nothing
			}
			<button class="primary" type="submit" ?disabled=${this.paying || !this.paymentMethodId}>
				${this.paying ? 'Processing…' : `Pay ${formatMoney(session.amount, session.currency)}`}
			</button>
		</form>`
	}

	/** Renders one payment method as a radio option. */
	#renderMethod(method: PaymentMethod): TemplateResult {
		return html`<label class="method">
			<input
				type="radio"
				name="payment-method"
				.value=${method.id}
				.checked=${this.paymentMethodId === method.id}
				@change=${() => {
					this.paymentMethodId = method.id
				}}
			/>
			${method.iconUrl ? html`<img src=${method.iconUrl} alt="" />` : nothing}
			<span class="label">
				${method.label}
				${method.description ? html`<span class="muted">${method.description}</span>` : nothing}
			</span>
		</label>`
	}

	/** Renders the success screen, replaceable through the `checkout-complete` slot. */
	#renderComplete(session: CheckoutSession): TemplateResult {
		const payment = this.payment

		return html`<slot name="checkout-complete">
			<div class="state" role="status">
				<div class="check" aria-hidden="true">✓</div>
				<strong>Payment complete</strong>
				<span class="muted">
					${formatMoney(payment?.amount ?? session.amount, payment?.currency ?? session.currency)}
				</span>
			</div>
		</slot>`
	}

	/** Pays the order with the picked method, then reports the outcome. */
	async #pay(): Promise<void> {
		if (this.paying || !this.paymentMethodId) {
			return
		}

		this.paying = true
		this.paymentError = undefined

		try {
			const result = await this.api.pay({ paymentMethodId: this.paymentMethodId })

			if (result.outcome === PaymentOutcome.Succeeded) {
				this.payment = result.payment
				this.paying = false
				this.emit(BlockkitEvent.PaymentSuccess, { payment: result.payment })
				this.callbacks.onPaymentSuccess?.({ payment: result.payment })
			} else if (result.outcome === PaymentOutcome.RequiresAction) {
				// Leave `paying` on: the page is about to unload.
				window.location.assign(result.redirectUrl)
			} else {
				this.#fail(result.error)
			}
		} catch (error) {
			this.#fail(toBlockkitError(error))
		}
	}

	/** Shows a failed payment and tells the page. */
	#fail(error: BlockkitErrorShape): void {
		this.paying = false
		this.paymentError = error
		this.emit(BlockkitEvent.PaymentFailure, { error })
		this.callbacks.onPaymentFailure?.({ error })
	}
}

if (typeof customElements !== 'undefined' && !customElements.get('blockkit-checkout')) {
	customElements.define('blockkit-checkout', BlockkitCheckout)
}

declare global {
	interface HTMLElementTagNameMap {
		'blockkit-checkout': BlockkitCheckout
	}
}
