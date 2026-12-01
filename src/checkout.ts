import './ui'
import { css, html, nothing, type PropertyValues, type TemplateResult } from 'lit'
import { unsafeHTML } from 'lit/directives/unsafe-html.js'
import { BlockkitError, toBlockkitError } from './api'
import { BlockkitElement } from './base-element'
import {
	addCartLine,
	type CartState,
	cartCount,
	EMPTY_CART,
	MAX_LINE_QUANTITY,
	readCart,
	setCartLineQuantity,
	writeCart,
} from './cart'
import {
	BlockkitEvent,
	Network,
	PaymentSourceType,
	PlayerSignInProvider,
	Presentation,
	TransactionStatus,
} from './enums'
import { formatMoney } from './format'
import { MollieCardField } from './mollie'
import { tokenStyles } from './token-styles'
import type {
	BlockkitClient,
	BlockkitErrorShape,
	CartLineInput,
	CheckoutLine,
	CheckoutPlayer,
	CheckoutSession,
	Money,
	Payment,
	PaymentMethods,
	PaymentSource,
	SavedCard,
} from './types'
import applePayIcon from './ui/svgs/apple-pay.svg?raw'
import checkCircleIcon from './ui/svgs/check-circle.svg?raw'
import creditCardIcon from './ui/svgs/credit-card.svg?raw'
import discordIcon from './ui/svgs/discord.svg?raw'
import googlePayIcon from './ui/svgs/google-pay.svg?raw'
import mastercardIcon from './ui/svgs/mastercard.svg?raw'
import mbwayIcon from './ui/svgs/mbway.svg?raw'
import microsoftIcon from './ui/svgs/microsoft.svg?raw'
import minusIcon from './ui/svgs/minus.svg?raw'
import plusIcon from './ui/svgs/plus.svg?raw'
import shoppingBagOpenIcon from './ui/svgs/shopping-bag-open.svg?raw'
import steamIcon from './ui/svgs/steam.svg?raw'
import trashIcon from './ui/svgs/trash.svg?raw'
import twitchIcon from './ui/svgs/twitch.svg?raw'
import visaIcon from './ui/svgs/visa.svg?raw'
import xIcon from './ui/svgs/x.svg?raw'

/** Handlers set on the object `blockkit:ready` delivers, as an alternative to listening for events. */
export interface CheckoutCallbacks {
	/** Called once a payment is confirmed (`OK`). */
	onPaymentSuccess?: (event: { payment: Payment }) => void
	/** Called when a payment fails; the checkout already shows the error. */
	onPaymentFailure?: (event: { error: BlockkitErrorShape }) => void
}

/** The checkout's screens, in order. */
type CheckoutStep = 'summary' | 'sign-in' | 'payment' | 'status'

/** How often the status screen asks for the payment. */
const POLL_INTERVAL_MS = 2_500

/** How long the status screen waits for a payment to settle before telling the player it's still going. */
const POLL_TIMEOUT_MS = 3 * 60_000

/**
 * Query parameter set to the checkout session's ID on the URL a sign-in returns to, so the
 * checkout reopens on that page at the step after sign-in.
 */
const RESUME_PARAMETER = 'blockkit_checkout'

/** Query parameter the sign-in routes add to the return URL when signing in failed. */
const SIGN_IN_ERROR_PARAMETER = 'player_sign_in_error'

/** Query parameter marking the URL a sign-in popup returns to, so the popup reports back and closes. */
const POPUP_PARAMETER = 'blockkit_popup'

/** Name of the channel a sign-in popup reports its outcome to the page that opened it on. */
const SIGN_IN_CHANNEL = 'blockkit:player-sign-in'

/** Name and size of the sign-in popup window. */
const POPUP_NAME = 'blockkit-player-sign-in'
const POPUP_WIDTH = 520
const POPUP_HEIGHT = 720

/** How often to check whether the player closed the sign-in popup, in milliseconds. */
const POPUP_POLL_MS = 500

/** The error code of a checkout session that expired or was paid. */
const CHECKOUT_SESSION_NOT_FOUND = 'CHECKOUT_SESSION_NOT_FOUND'

/** The `selection` of the new card option. */
const NEW_CARD = 'new-card'

/** Error codes worth polling again after: the network or the API hiccuped. */
const TRANSIENT_ERROR_CODES = new Set(['network_error', 'RATE_LIMITED', 'http_502', 'http_503'])

/** What to tell the player for each `player_sign_in_error` the sign-in routes send back. */
const SIGN_IN_ERROR_MESSAGES: Record<string, string> = {
	access_denied: 'Sign-in was cancelled. Sign in to continue.',
	checkout_session_expired: 'This checkout expired while you were signing in.',
	no_xbox_account:
		'This Microsoft account has no Xbox profile. Create one at xbox.com, then try again.',
	xbox_account_restricted:
		'Xbox Live refused this account. Child accounts need a parent to allow multiplayer.',
	no_minecraft:
		"This Microsoft account doesn't own Minecraft: Java Edition, or has no username yet.",
	server_error: 'Signing in failed. Please try again.',
}

/** Name and logo of each provider a player can sign in with. */
const PROVIDERS: Record<PlayerSignInProvider, { label: string; hint: string; icon: string }> = {
	[PlayerSignInProvider.Discord]: {
		label: 'Discord',
		hint: 'Your Discord account.',
		icon: discordIcon,
	},
	[PlayerSignInProvider.Microsoft]: {
		label: 'Microsoft',
		hint: 'The account that owns Minecraft: Java Edition.',
		icon: microsoftIcon,
	},
	[PlayerSignInProvider.Steam]: {
		label: 'Steam',
		hint: 'Your Steam account.',
		icon: steamIcon,
	},
	[PlayerSignInProvider.Twitch]: {
		label: 'Twitch',
		hint: 'Your Twitch account.',
		icon: twitchIcon,
	},
}

/** Name and logo of each card network and wallet. */
const NETWORKS: Record<Network, { label: string; icon: string }> = {
	[Network.Visa]: { label: 'Visa', icon: visaIcon },
	[Network.Mastercard]: { label: 'Mastercard', icon: mastercardIcon },
	[Network.ApplePay]: { label: 'Apple Pay', icon: applePayIcon },
	[Network.GooglePay]: { label: 'Google Pay', icon: googlePayIcon },
	[Network.MbWay]: { label: 'MB WAY', icon: mbwayIcon },
	[Network.Sepa]: { label: 'SEPA', icon: creditCardIcon },
}

/**
 * `<blockkit-checkout checkout-session-id="…" shop-id="…">`: an overlay that takes a player
 * through paying a checkout session, on four screens: the order, signing in, picking how to pay,
 * and the payment's status until it settles.
 *
 * Without a `checkout-session-id`, it is the shop's cart, as Shopify's cart: the player's browser
 * builds the checkout session itself, through `<blockkit-add-to-cart>` (or `addToCart()`), and the
 * order screen gets a quantity stepper on each line. The cart is kept in `localStorage` per shop,
 * is made again once its checkout session expires, and is emptied once it's paid.
 * `<blockkit-open-cart>` opens it.
 *
 * Open it with `show()` or the `open` attribute. It opens by itself when the player comes back
 * from signing in or from 3-D Secure.
 *
 * Slots: `checkout-complete` replaces the success screen, `checkout-expired` the expired screen,
 * `checkout-error` the load error screen.
 * Events: `blockkit:ready`, `blockkit:payment-success`, `blockkit:payment-failure`,
 * `blockkit:error`, `blockkit:open`, `blockkit:close` and, for a cart, `blockkit:cart-change`.
 */
export class BlockkitCheckout extends BlockkitElement<CheckoutCallbacks> {
	static properties = {
		...BlockkitElement.properties,
		checkoutSessionId: { attribute: 'checkout-session-id' },
		shopId: { attribute: 'shop-id' },
		step: { state: true },
		session: { state: true },
		paymentMethods: { state: true },
		selection: { state: true },
		signInError: { state: true },
		redirecting: { state: true },
		paying: { state: true },
		paymentError: { state: true },
		payment: { state: true },
		pollTimedOut: { state: true },
		pollError: { state: true },
		cartBusy: { state: true },
		cartError: { state: true },
		couponCode: { state: true },
		couponBusy: { state: true },
		couponError: { state: true },
	}

	static styles = [
		tokenStyles,
		css`
			:host {
				display: contents;
				font-family: var(--blockkit-font-sans);
			}

			/* The screen's parts sit straight in the modal, so the footer buttons reach its footer slot. */
			blockkit-modal > :not([slot]) + :not([slot]) {
				margin-top: var(--blockkit-space-md);
			}

			blockkit-text,
			blockkit-banner,
			blockkit-listbox {
				display: block;
			}

			.logo {
				width: 2.5rem;
				aspect-ratio: 1;
			}

			.row {
				display: flex;
				align-items: baseline;
				justify-content: space-between;
				gap: var(--blockkit-space-md);
			}

			.stepper {
				display: flex;
				align-items: center;
				gap: 0.25rem;
			}

			/* Filled, borderless steps, so the quantity reads as one control rather than two buttons. */
			.stepper blockkit-button {
				--blockkit-button-background: var(--blockkit-sidebar-accent);
				--blockkit-button-border: transparent;
			}

			.coupon {
				display: flex;
				flex-direction: column;
				gap: var(--blockkit-space-sm);
			}

			.totals {
				display: flex;
				flex-direction: column;
				gap: var(--blockkit-space-sm);
				padding: var(--blockkit-space-md);
				border-radius: var(--blockkit-radius);
				background: var(--blockkit-sidebar-accent);
			}

			.promo {
				display: flex;
				align-items: center;
				gap: var(--blockkit-space-sm);
				min-height: 2.75rem;
				padding: 0 0.375rem 0 0.875rem;
				border: var(--blockkit-border-width) solid var(--blockkit-card-border);
				border-radius: var(--blockkit-radius-sm);
			}

			.promo:focus-within {
				border-color: var(--blockkit-input-focus);
			}

			.promo[data-invalid] {
				border-color: var(--blockkit-input-danger);
			}

			.promo-input {
				all: unset;
				flex: 1;
				min-width: 0;
				font-size: var(--blockkit-text-sm);
				color: var(--blockkit-card-foreground);
				text-transform: uppercase;
			}

			.promo-input::placeholder {
				color: var(--blockkit-muted-foreground);
				text-transform: none;
			}

			.promo-code {
				flex: 1;
				min-width: 0;
			}

			.promo-status {
				display: flex;
				align-items: center;
				gap: 0.375rem;
			}

			.quantity {
				min-width: 1.5rem;
				text-align: center;
			}

			.card-fields {
				padding: 0.75rem;
				border: var(--blockkit-border-width) solid var(--blockkit-card-border);
				border-radius: var(--blockkit-radius-sm);
			}

			.state {
				display: flex;
				flex-direction: column;
				align-items: center;
				gap: var(--blockkit-space-sm);
				padding: var(--blockkit-space-lg) 0;
				text-align: center;
			}

			.status-icon {
				display: grid;
				place-items: center;
				width: 2.5rem;
				height: 2.5rem;
				margin-bottom: var(--blockkit-space-sm);
				border-radius: 9999px;
				background: var(--blockkit-success-background);
			}

			.loader {
				width: 1.5rem;
				height: 1.5rem;
				margin-bottom: var(--blockkit-space-sm);
				border: 2px solid var(--blockkit-border);
				border-top-color: var(--blockkit-card-foreground);
				border-radius: 50%;
				animation: spin 0.8s linear infinite;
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
		`,
	]

	/** ID (`checkout_session_…`) of a checkout session to pay instead of the shop's cart. */
	declare checkoutSessionId: string
	/** The shop's ID (the `X-BlockKit-Shop-Id` value), for the player sign-in. */
	declare shopId: string
	/** The screen showing. */
	declare protected step: CheckoutStep
	/** The cart being paid, or null once it expired or was paid. */
	declare protected session?: CheckoutSession | null
	/** The saved cards and wallets the session can be paid with. */
	declare protected paymentMethods: PaymentMethods
	/** The picked way to pay: `NEW_CARD`, a saved card's ID or a wallet's network. */
	declare protected selection: string
	/** Why the last sign-in failed, to show the player. */
	declare protected signInError?: string
	/** Whether the player is being sent to sign in. */
	declare protected redirecting: boolean
	/** Whether a payment is being created. */
	declare protected paying: boolean
	/** Why the last payment attempt failed. */
	declare protected paymentError?: BlockkitErrorShape
	/** The payment, as the status screen last saw it. */
	declare protected payment?: Payment
	/** Whether the payment was still processing when the status screen stopped waiting. */
	declare protected pollTimedOut: boolean
	/** Why the status screen couldn't ask for the payment. */
	declare protected pollError?: BlockkitErrorShape
	/** Whether the cart is being changed. */
	declare protected cartBusy: boolean
	/** Why the last change to the cart failed. */
	declare protected cartError?: BlockkitErrorShape
	/** What the player typed in the promo code field. */
	declare protected couponCode: string
	/** Whether a promo code is being applied or taken off. */
	declare protected couponBusy: boolean
	/** Why the last promo code change failed. */
	declare protected couponError?: BlockkitErrorShape

	/** The page element Mollie's card field is mounted in, slotted into the payment screen. */
	readonly #cardFieldHost = createCardFieldHost()
	/** Mollie's card field, once the new card option was picked. */
	#cardField?: MollieCardField
	/** Identifies the current polling, so an older one stops. */
	#pollId = 0
	/** ID of the player last told to the page with `blockkit:player-change`. */
	#playerId?: string
	/** The total last told to the page with `blockkit:total-change`, as `amount currency`. */
	#totalKey?: string
	/** Hears the sign-in popup's outcome. */
	#signInChannel?: BroadcastChannel
	/** The sign-in popup, while it is open. */
	#signInPopup?: Window
	/** Checks whether the player closed the sign-in popup. */
	#popupTimer?: ReturnType<typeof setInterval>
	/** What the sign-in popup reported, until the reload that follows reads it. */
	#signInReturn?: { error?: string }
	/** The cart, when this checkout is one: its checkout session and lines. */
	#cart: CartState = EMPTY_CART
	/** Whether the page set `checkout-session-id`, so this checkout pays that session, not a cart. */
	#explicitSession = false
	/** Set while the cart changes `checkoutSessionId`, so the change isn't taken as the page's. */
	#fromCart = false
	/** Set while the cart changes `checkoutSessionId` under an open screen, which stays as it is. */
	#keepScreen = false

	constructor() {
		super()
		this.checkoutSessionId = ''
		this.shopId = ''
		this.presentation = Presentation.Modal
		this.step = 'summary'
		this.paymentMethods = { savedCards: [], wallets: [] }
		this.selection = ''
		this.redirecting = false
		this.paying = false
		this.pollTimedOut = false
		this.cartBusy = false
		this.couponCode = ''
		this.couponBusy = false
	}

	/** The player who signed in for the checkout session, or null until one does. */
	get player(): CheckoutPlayer | null {
		return this.session?.player ?? null
	}

	/** What the player pays for the checkout session, or null until one with lines loads. */
	get total(): Money | null {
		const session = this.session

		if (!session || session.lines.length === 0) {
			return null
		}

		return { amount: session.amount, currency: session.currency }
	}

	/** The cart's lines; empty when this checkout pays a session from the merchant. */
	get cartLines(): CartLineInput[] {
		return this.#usesCart ? this.#cart.lines : []
	}

	/**
	 * Adds `quantity` of a price to the cart, as `<blockkit-add-to-cart>` does. Rejects with the
	 * error, which the order screen also shows, when the API refuses it.
	 */
	async addToCart(priceId: string, quantity = 1): Promise<void> {
		await this.#changeCart(
			(checkoutSessionId) => {
				return this.api.createCartLine({ checkoutSessionId, priceId, quantity })
			},
			addCartLine(this.#cart.lines, priceId, quantity),
		)
	}

	/** Adds one unit of a price already in the cart. */
	async increaseCartQuantity(priceId: string): Promise<void> {
		await this.#changeCart(
			(checkoutSessionId) => {
				return this.api.increaseCartLineQuantity({ checkoutSessionId, priceId })
			},
			setCartLineQuantity(this.#cart.lines, priceId, this.#quantityOf(priceId) + 1),
		)
	}

	/** Takes one unit of a price off the cart, down to 1; `removeFromCart` removes it. */
	async decreaseCartQuantity(priceId: string): Promise<void> {
		await this.#changeCart(
			(checkoutSessionId) => {
				return this.api.decreaseCartLineQuantity({ checkoutSessionId, priceId })
			},
			setCartLineQuantity(this.#cart.lines, priceId, this.#quantityOf(priceId) - 1),
		)
	}

	/** Removes a price from the cart; removing the last one deletes the cart. */
	async removeFromCart(priceId: string): Promise<void> {
		const lines = setCartLineQuantity(this.#cart.lines, priceId, 0)

		if (lines.length === 0) {
			await this.clearCart()
			return
		}

		await this.#changeCart((checkoutSessionId) => {
			return this.api.deleteCartLine({ checkoutSessionId, priceId })
		}, lines)
	}

	/** Deletes the cart, so it starts over empty. */
	async clearCart(): Promise<void> {
		await this.#changeCart(async (checkoutSessionId) => {
			await this.api.deleteCart({ checkoutSessionId })
			return null
		}, [])
	}

	/**
	 * Applies one of the shop's promo codes to the checkout session, matched ignoring case. Rejects
	 * with the error, which the order screen also shows, when the API refuses it.
	 */
	async applyCoupon(code: string): Promise<void> {
		await this.#changeCoupon((checkoutSessionId) => {
			return this.api.applyCartCoupon({ checkoutSessionId, code })
		})
		this.couponCode = ''
	}

	/** Takes the promo code off the checkout session. */
	async removeCoupon(): Promise<void> {
		await this.#changeCoupon((checkoutSessionId) => {
			return this.api.removeCartCoupon({ checkoutSessionId })
		})
	}

	/** Hides the checkout; a paid cart starts over empty the next time it opens. */
	close(): void {
		super.close()

		if (this.#usesCart && !this.#cart.checkoutSessionId && this.checkoutSessionId) {
			this.#fromCart = true
			this.checkoutSessionId = ''
		}
	}

	/** Whether this checkout is the shop's cart: it has a shop, and the page set no session. */
	get #usesCart(): boolean {
		return !this.#explicitSession && Boolean(this.shopId)
	}

	connectedCallback(): void {
		super.connectedCallback()
		this.#listenForSignIn()
	}

	disconnectedCallback(): void {
		super.disconnectedCallback()
		this.#pollId++
		this.#stopListeningForSignIn()
		this.#unmountCardField()
	}

	protected get hasCredentials(): boolean {
		return Boolean(this.checkoutSessionId)
	}

	protected get heading(): string {
		return 'Checkout'
	}

	protected willUpdate(changed: PropertyValues<this>): void {
		let sessionChanged = false

		if (changed.has('checkoutSessionId')) {
			if (!this.#fromCart) {
				this.#explicitSession = Boolean(this.checkoutSessionId)
			}

			sessionChanged = !this.#keepScreen
			this.#fromCart = false
			this.#keepScreen = false
		}

		// A cart's session is the one its shop's cart was left with, on this page or another.
		if (changed.has('shopId') && this.#usesCart) {
			this.#cart = readCart(this.shopId)

			const checkoutSessionId = this.#cart.checkoutSessionId ?? ''

			if (checkoutSessionId !== this.checkoutSessionId) {
				this.checkoutSessionId = checkoutSessionId
				sessionChanged = true
			}
		}

		// This is the sign-in popup, back from the provider: report and close instead of opening.
		if (sessionChanged && this.#finishSignInPopup()) {
			return
		}

		if (sessionChanged) {
			this.loadState = 'idle'
			this.step = 'summary'
			this.#pollId++

			// Back from signing in or from 3-D Secure: reopen where the player left off.
			if (
				this.checkoutSessionId &&
				(readResumeParameter() === this.checkoutSessionId ||
					readPendingTransactionId(this.checkoutSessionId))
			) {
				this.open = true
			}
		}

		super.willUpdate(changed)
	}

	protected updated(changed: PropertyValues<this>): void {
		super.updated(changed)
		this.#syncCardField()

		if (this.player?.id !== this.#playerId) {
			this.#playerId = this.player?.id
			this.emit(BlockkitEvent.PlayerChange, { player: this.player })
		}

		const total = this.total
		const totalKey = total ? `${total.amount} ${total.currency}` : undefined

		if (totalKey !== this.#totalKey) {
			this.#totalKey = totalKey
			this.emit(BlockkitEvent.TotalChange, { total })
		}
	}

	protected async load(client: BlockkitClient): Promise<void> {
		const checkoutSessionId = this.checkoutSessionId
		const pendingTransactionId = readPendingTransactionId(checkoutSessionId)

		this.paymentError = undefined
		this.signInError = undefined

		// An empty cart has nothing to load.
		if (this.#usesCart && !checkoutSessionId) {
			return
		}

		// The session is gone once paid; follow its payment instead.
		if (pendingTransactionId) {
			this.step = 'status'
			void this.#pollPayment(pendingTransactionId)
			return
		}

		const [loaded, paymentMethods] = await Promise.all([
			client.getCheckoutSession(checkoutSessionId),
			client.getPaymentMethods(checkoutSessionId),
		])
		// A cart outlives its checkout session: make a new one of the same lines once it expired.
		const session = loaded ?? (await this.#renewCart(client))

		this.session = session
		this.paymentMethods = paymentMethods
		this.selection = defaultSelection(paymentMethods, offersNewCard(session))

		const popupReturn = this.#signInReturn

		this.#signInReturn = undefined

		if (popupReturn || readResumeParameter() === checkoutSessionId) {
			const signInError = popupReturn ? popupReturn.error : readSignInError()

			this.step = session?.player && !signInError ? 'payment' : 'sign-in'
			this.signInError = signInError
				? (SIGN_IN_ERROR_MESSAGES[signInError] ?? SIGN_IN_ERROR_MESSAGES.server_error)
				: undefined
			clearResumeParameters()
		} else {
			this.step = 'summary'
		}
	}

	protected render(): TemplateResult {
		const { heading, description } = this.#headings()

		return html`<blockkit-modal
			mobile
			.heading=${heading}
			.description=${description}
			?open=${this.open}
			?back=${this.step === 'sign-in' || (this.step === 'payment' && !this.paying)}
			@blockkit-back=${() => {
				this.#goTo(this.step === 'payment' ? 'sign-in' : 'summary')
			}}
			@blockkit-close=${() => {
				this.close()
			}}
		>
			${this.#renderBody()}
		</blockkit-modal>`
	}

	protected renderLoadError(error: BlockkitError): TemplateResult {
		return html`<slot name="checkout-error">
				<blockkit-banner tone="danger" heading="The checkout couldn't load">
					${error.message} ${renderReference(error)}
				</blockkit-banner>
			</slot>
			<blockkit-button
				slot="footer"
				@click=${() => {
					this.reload()
				}}
			>
				Try again
			</blockkit-button>`
	}

	protected renderContent(): TemplateResult {
		if (this.step === 'status') {
			return this.#renderStatus()
		}

		const session = this.session

		if (!session) {
			return this.#renderExpired()
		}

		switch (this.step) {
			case 'summary':
				return this.#renderSummary(session)
			case 'sign-in':
				return this.#renderSignIn(session)
			case 'payment':
				return this.#renderPayment(session)
		}
	}

	/** The modal's heading and description for the screen showing. */
	#headings(): { heading: string; description: string } {
		if (this.#usesCart && !this.checkoutSessionId) {
			return { heading: 'Your cart', description: '' }
		}

		if (this.loadState !== 'ready') {
			return { heading: 'Checkout', description: '' }
		}

		if (this.step !== 'status' && !this.session) {
			return { heading: 'Checkout unavailable', description: '' }
		}

		switch (this.step) {
			case 'summary':
				return {
					heading: this.#usesCart ? 'Your cart' : 'Your order',
					description: 'Check your order before you pay.',
				}
			case 'sign-in':
				return {
					heading: 'Sign in',
					description: 'Sign in with the account you play with, so your items reach you.',
				}
			case 'payment':
				return { heading: 'Payment', description: 'Choose how you want to pay.' }
			case 'status':
				return this.payment?.status === TransactionStatus.Ok
					? { heading: 'Payment complete', description: '' }
					: { heading: 'Payment', description: '' }
		}
	}

	/** Renders the loading, error or loaded body. */
	#renderBody(): TemplateResult {
		if (this.#usesCart && !this.checkoutSessionId) {
			return html`<div class="state">
				<blockkit-text tone="neutral">Your cart is empty.</blockkit-text>
			</div>`
		}

		if (this.loadState === 'error' && this.loadError) {
			return this.renderLoadError(this.loadError)
		}

		if (this.loadState !== 'ready') {
			return renderLoader('Loading')
		}

		return this.renderContent()
	}

	/** Screen 1: the cart and its total. */
	#renderSummary(session: CheckoutSession): TemplateResult {
		return html`
			<blockkit-listbox aria-label="Order summary">
				${session.lines.map((line, index) => {
					return renderLine(
						line,
						index,
						session.currency,
						this.#usesCart ? this.#renderStepper(line) : undefined,
					)
				})}
			</blockkit-listbox>
			${this.#renderBreakdown(session)}
			${
				this.#usesCart
					? nothing
					: html`<blockkit-text tone="neutral" size="xs">
							Your order is reserved until ${formatTime(session.expiresAt)}.
						</blockkit-text>`
			}
			${
				this.cartError
					? html`<blockkit-banner tone="danger">
							${this.cartError.message} ${renderReference(this.cartError)}
						</blockkit-banner>`
					: nothing
			}
			<blockkit-button
				slot="footer"
				variant="primary"
				size="lg"
				rounded
				@click=${() => {
					this.#goTo('sign-in')
				}}
			>
				Pay ${formatMoney(session.amount, session.currency)}
			</blockkit-button>
		`
	}

	/** Screen 2: who is paying, or the providers to sign in with. */
	#renderSignIn(session: CheckoutSession): TemplateResult {
		const player = session.player

		return html`
			${
				this.signInError
					? html`<blockkit-banner tone="danger">${this.signInError}</blockkit-banner>`
					: nothing
			}
			${
				this.shopId
					? nothing
					: html`<blockkit-banner tone="danger" heading="Sign-in isn't set up">
							This checkout has no shop ID, so players can't sign in.
						</blockkit-banner>`
			}
			<blockkit-listbox aria-label="Sign-in">
				${
					player
						? this.#renderPlayer(player)
						: (session.signInProviders ?? []).map((provider) => {
								return this.#renderProvider(provider)
							})
				}
			</blockkit-listbox>
			${
				player
					? html`<blockkit-button
							slot="footer"
							variant="primary"
							size="lg"
							rounded
							@click=${() => {
								this.#goTo('payment')
							}}
						>
							Pay ${formatMoney(session.amount, session.currency)}
						</blockkit-button>`
					: nothing
			}
		`
	}

	/**
	 * Renders the promo code field, then the subtotal, the coupon's discount and the tax in a gray
	 * card. Sessions carry no tax amount yet, so tax shows as zero.
	 */
	#renderBreakdown(session: CheckoutSession): TemplateResult {
		return html`<div class="coupon">
				${session.coupon ? this.#renderAppliedCoupon(session) : this.#renderCouponField()}
				${
					this.couponError
						? html`<blockkit-text id="promo-error" tone="danger" size="xs" role="alert">
								${this.couponError.message}
							</blockkit-text>`
						: nothing
				}
			</div>
			<div class="totals">
				<div class="row">
					<blockkit-text>Subtotal</blockkit-text>
					<blockkit-text weight="medium">
						${formatMoney(session.subtotalAmount, session.currency)}
					</blockkit-text>
				</div>
				${
					session.coupon
						? html`<div class="row">
								<blockkit-text>Discount</blockkit-text>
								<blockkit-text weight="medium">
									−${formatMoney(session.discountAmount, session.currency)}
								</blockkit-text>
							</div>`
						: nothing
				}
				<div class="row">
					<blockkit-text>Tax</blockkit-text>
					<blockkit-text weight="medium">${formatMoney(0, session.currency)}</blockkit-text>
				</div>
			</div>`
	}

	/** Renders the field to type a promo code in, with its Apply button. */
	#renderCouponField(): TemplateResult {
		return html`<form
			class="promo"
			?data-invalid=${Boolean(this.couponError)}
			@submit=${(event: SubmitEvent) => {
				event.preventDefault()

				const code = this.couponCode.trim()

				if (code) {
					void this.applyCoupon(code).catch(() => {
						// The order screen shows the error.
					})
				}
			}}
		>
			<input
				class="promo-input"
				name="code"
				placeholder="Promo code"
				aria-label="Promo code"
				aria-invalid=${this.couponError ? 'true' : 'false'}
				aria-describedby=${this.couponError ? 'promo-error' : nothing}
				autocomplete="off"
				autocapitalize="characters"
				spellcheck="false"
				maxlength="64"
				.value=${this.couponCode}
				?disabled=${this.couponBusy}
				@input=${(event: InputEvent) => {
					this.couponCode = (event.target as HTMLInputElement).value
					this.couponError = undefined
				}}
			/>
			<blockkit-button
				type="submit"
				size="sm"
				?disabled=${!this.couponCode.trim()}
				?loading=${this.couponBusy}
			>
				Apply
			</blockkit-button>
		</form>`
	}

	/**
	 * Renders the applied promo code: applied, or the subtotal it needs while the cart is under its
	 * minimum, with a button to take it off.
	 */
	#renderAppliedCoupon(session: CheckoutSession): TemplateResult {
		const coupon = session.coupon as NonNullable<CheckoutSession['coupon']>
		const belowMinimum =
			coupon.minBasketAmount !== null && session.subtotalAmount < coupon.minBasketAmount

		return html`<div class="promo">
			<blockkit-text class="promo-code" weight="medium">${coupon.code}</blockkit-text>
			<span class="promo-status" role="status">
				${
					belowMinimum
						? html`<blockkit-text tone="warning" size="xs" weight="medium">
								Applies from ${formatMoney(coupon.minBasketAmount ?? 0, session.currency)}
							</blockkit-text>`
						: html`<blockkit-text tone="success" size="xs" weight="medium">
									Promo code applied
								</blockkit-text>
								<blockkit-icon .icon=${checkCircleIcon} tone="success" size="14"></blockkit-icon>`
				}
			</span>
			<blockkit-button
				size="sm"
				label="Remove promo code"
				?loading=${this.couponBusy}
				@click=${() => {
					void this.removeCoupon().catch(() => {
						// The order screen shows the error.
					})
				}}
			>
				<blockkit-icon .icon=${xIcon} slot="icon"></blockkit-icon>
			</blockkit-button>
		</div>`
	}

	/** Renders a cart line's quantity between a button that takes one off and one that adds one. */
	#renderStepper(line: CheckoutLine): TemplateResult {
		const last = line.quantity <= 1

		return html`<div class="stepper" slot="action">
			<blockkit-button
				size="sm"
				label=${last ? 'Remove' : 'Remove one'}
				?disabled=${this.cartBusy}
				@click=${() => {
					const change = last
						? this.removeFromCart(line.priceId)
						: this.decreaseCartQuantity(line.priceId)

					void change.catch(() => {
						// The order screen shows the error.
					})
				}}
			>
				<blockkit-icon .icon=${last ? trashIcon : minusIcon} slot="icon"></blockkit-icon>
			</blockkit-button>
			<blockkit-text class="quantity" weight="medium">${line.quantity}</blockkit-text>
			<blockkit-button
				size="sm"
				label="Add one"
				?disabled=${this.cartBusy || line.quantity >= MAX_LINE_QUANTITY}
				@click=${() => {
					void this.increaseCartQuantity(line.priceId).catch(() => {
						// The order screen shows the error.
					})
				}}
			>
				<blockkit-icon .icon=${plusIcon} slot="icon"></blockkit-icon>
			</blockkit-button>
		</div>`
	}

	/** Renders the signed-in player, with a button to sign in with another account. */
	#renderPlayer(player: CheckoutPlayer): TemplateResult {
		const provider = PROVIDERS[player.provider]

		return html`<blockkit-listbox-item>
			${renderLogo(provider?.icon)}
			<blockkit-text weight="medium">
				${player.name ?? `Signed in with ${provider?.label ?? player.provider}`}
			</blockkit-text>
			${
				player.references[0]
					? html`<blockkit-text tone="neutral">
							<blockkit-code>${player.references[0]}</blockkit-code>
						</blockkit-text>`
					: nothing
			}
			<blockkit-button
				slot="action"
				size="sm"
				?disabled=${this.redirecting || !this.shopId}
				@click=${() => {
					this.#signIn(player.provider)
				}}
			>
				Switch account
			</blockkit-button>
		</blockkit-listbox-item>`
	}

	/** Renders a provider the player can sign in with. */
	#renderProvider(provider: PlayerSignInProvider): TemplateResult {
		const details = PROVIDERS[provider]

		return html`<blockkit-listbox-item>
			${renderLogo(details?.icon)}
			<blockkit-text weight="medium">${details?.label ?? provider}</blockkit-text>
			<blockkit-text tone="neutral">${details?.hint ?? ''}</blockkit-text>
			<blockkit-button
				slot="action"
				size="sm"
				variant="primary"
				?disabled=${this.redirecting || !this.shopId}
				@click=${() => {
					this.#signIn(provider)
				}}
			>
				${this.redirecting ? 'Redirecting…' : 'Sign in'}
			</blockkit-button>
		</blockkit-listbox-item>`
	}

	/** Screen 3: saved cards, wallets and a new card, and the pay button. */
	#renderPayment(session: CheckoutSession): TemplateResult {
		const { savedCards, wallets } = this.paymentMethods
		const newCard = offersNewCard(session)
		const hasOptions = savedCards.length > 0 || wallets.length > 0 || newCard

		return html`
			${
				hasOptions
					? html`<blockkit-listbox
							aria-label="Payment method"
							@blockkit-select=${(event: Event) => {
								this.selection = (event.target as HTMLElement).dataset.selection ?? ''
								this.paymentError = undefined
							}}
						>
							${savedCards.map((card) => {
								return this.#renderSavedCard(card)
							})}
							${wallets.map((network) => {
								return this.#renderOption(
									network,
									NETWORKS[network].label,
									'',
									NETWORKS[network].icon,
								)
							})}
							${
								newCard
									? this.#renderOption(NEW_CARD, 'New card', 'Visa or Mastercard', creditCardIcon)
									: nothing
							}
						</blockkit-listbox>`
					: html`<blockkit-banner tone="warning" heading="No payment methods">
							This shop can't take payments right now.
						</blockkit-banner>`
			}
			${
				this.selection === NEW_CARD
					? html`<div class="card-fields"><slot name="card-fields"></slot></div>`
					: nothing
			}
			${
				this.paymentError
					? html`<blockkit-banner tone="danger">
							${this.paymentError.message} ${renderReference(this.paymentError)}
						</blockkit-banner>`
					: nothing
			}
			<blockkit-button
				slot="footer"
				variant="primary"
				?disabled=${this.paying || !this.selection}
				@click=${() => {
					void this.#pay()
				}}
			>
				${this.paying ? 'Processing…' : `Pay ${formatMoney(session.amount, session.currency)}`}
			</blockkit-button>
		`
	}

	/** Renders a saved card as a payment option. */
	#renderSavedCard(card: SavedCard): TemplateResult {
		const network = NETWORKS[card.network]

		return this.#renderOption(
			card.id,
			`${network.label} •••• ${card.last4}`,
			`Expires ${String(card.expiryMonth).padStart(2, '0')}/${String(card.expiryYear).slice(-2)}`,
			network.icon,
		)
	}

	/** Renders one payment option, picked when `selection` is `value`. */
	#renderOption(value: string, label: string, hint: string, icon: string): TemplateResult {
		return html`<blockkit-listbox-item
			selectable="single"
			data-selection=${value}
			.selected=${this.selection === value}
			?disabled=${this.paying}
		>
			${renderLogo(icon)}
			<blockkit-text weight="medium">${label}</blockkit-text>
			${hint ? html`<blockkit-text tone="neutral">${hint}</blockkit-text>` : nothing}
		</blockkit-listbox-item>`
	}

	/** Screen 4: the payment while it processes, then its outcome. */
	#renderStatus(): TemplateResult {
		const payment = this.payment

		if (this.pollError) {
			return html`<blockkit-banner tone="danger" heading="We couldn't check your payment">
					${this.pollError.message} ${renderReference(this.pollError)}
				</blockkit-banner>
				${this.#renderCloseButton('Close')}`
		}

		if (payment?.status === TransactionStatus.Ok) {
			return html`<slot name="checkout-complete">
					<div class="state" role="status">
						<span class="status-icon">
							<blockkit-icon .icon=${checkCircleIcon} tone="success" size="14"></blockkit-icon>
						</span>
						<blockkit-text size="md" weight="semibold">
							${formatMoney(payment.amount, payment.currency)} paid
						</blockkit-text>
						<blockkit-text tone="neutral">Your items are on their way.</blockkit-text>
					</div>
				</slot>
				${this.#renderCloseButton('Done', true)}`
		}

		if (payment?.status === TransactionStatus.Failed) {
			return html`<blockkit-banner tone="danger" heading="Payment failed">
					Your payment didn't go through. Start a new checkout to try again.
				</blockkit-banner>
				${this.#renderCloseButton('Close')}`
		}

		if (this.pollTimedOut) {
			return html`<blockkit-banner tone="info" heading="Your payment is still processing">
					You can close this window. Your items are delivered once the payment is confirmed.
				</blockkit-banner>
				${this.#renderCloseButton('Close')}`
		}

		return renderLoader(
			'Confirming your payment',
			"This usually takes a few seconds. Keep this window open until it's done.",
		)
	}

	/** Renders the screen of a session that expired or was already paid. */
	#renderExpired(): TemplateResult {
		return html`<slot name="checkout-expired">
				<blockkit-banner tone="warning" heading="This checkout is no longer available">
					It expired or was already paid. Go back to the shop to start a new one.
				</blockkit-banner>
			</slot>
			${this.#renderCloseButton('Close')}`
	}

	/** Renders a footer button that closes the checkout. */
	#renderCloseButton(label: string, primary = false): TemplateResult {
		return html`<blockkit-button
			slot="footer"
			variant=${primary ? 'primary' : 'secondary'}
			@click=${() => {
				this.close()
			}}
		>
			${label}
		</blockkit-button>`
	}

	/** Shows another screen. */
	#goTo(step: CheckoutStep): void {
		this.step = step
		this.signInError = undefined
		this.paymentError = undefined
	}

	/**
	 * Opens the sign-in at `provider` in a popup, and carries on here once it reports back. When
	 * the browser blocks the popup, sends this page to sign in and back instead.
	 */
	#signIn(provider: PlayerSignInProvider): void {
		try {
			const popup = window.open(
				'',
				POPUP_NAME,
				`popup,width=${POPUP_WIDTH},height=${POPUP_HEIGHT},left=${popupOffset(window.screenX, window.outerWidth, POPUP_WIDTH)},top=${popupOffset(window.screenY, window.outerHeight, POPUP_HEIGHT)}`,
			)

			this.redirecting = true

			if (popup) {
				popup.location.href = this.#signInUrl(provider, true)
				this.#watchSignInPopup(popup)
			} else {
				window.location.assign(this.#signInUrl(provider, false))
			}
		} catch (error) {
			const shape = toBlockkitError(error)

			this.redirecting = false
			this.signInError = shape.message
			this.emit(BlockkitEvent.Error, { error: shape })
		}
	}

	/** The URL that signs the player in at `provider` and returns to this page, as a popup or not. */
	#signInUrl(provider: PlayerSignInProvider, popup: boolean): string {
		const returnUrl = new URL(window.location.href)

		returnUrl.searchParams.delete(SIGN_IN_ERROR_PARAMETER)
		returnUrl.searchParams.set(RESUME_PARAMETER, this.checkoutSessionId)

		if (popup) {
			returnUrl.searchParams.set(POPUP_PARAMETER, '1')
		} else {
			returnUrl.searchParams.delete(POPUP_PARAMETER)
		}

		return this.api.playerSignInUrl({
			shopId: this.shopId,
			provider,
			checkoutSessionId: this.checkoutSessionId,
			returnUrl: returnUrl.toString(),
		})
	}

	/** Re-enables the sign-in buttons if the player closes the popup without finishing. */
	#watchSignInPopup(popup: Window): void {
		this.#signInPopup = popup
		clearInterval(this.#popupTimer)
		this.#popupTimer = setInterval(() => {
			if (popup.closed) {
				this.#stopWatchingSignInPopup()
				this.redirecting = false
			}
		}, POPUP_POLL_MS)
	}

	#stopWatchingSignInPopup(): void {
		clearInterval(this.#popupTimer)
		this.#popupTimer = undefined
		this.#signInPopup = undefined
	}

	/** Listens for the sign-in popup to report back. */
	#listenForSignIn(): void {
		if (this.#signInChannel || typeof BroadcastChannel === 'undefined') {
			return
		}

		this.#signInChannel = new BroadcastChannel(SIGN_IN_CHANNEL)
		this.#signInChannel.addEventListener('message', (event: MessageEvent<unknown>) => {
			const data = event.data as { checkoutSessionId?: string; error?: string } | null

			if (!data || data.checkoutSessionId !== this.checkoutSessionId) {
				return
			}

			this.#signInPopup?.close()
			this.#stopWatchingSignInPopup()
			this.redirecting = false
			this.#signInReturn = { error: data.error }
			this.reload()
		})
	}

	#stopListeningForSignIn(): void {
		this.#signInChannel?.close()
		this.#signInChannel = undefined
		this.#stopWatchingSignInPopup()
	}

	/**
	 * When this page is the sign-in popup, back from the provider, tells the page that opened it
	 * how the sign-in went and closes the window. Returns whether it did.
	 */
	#finishSignInPopup(): boolean {
		if (
			!this.checkoutSessionId ||
			readResumeParameter() !== this.checkoutSessionId ||
			!readPopupParameter() ||
			typeof BroadcastChannel === 'undefined'
		) {
			return false
		}

		const channel = new BroadcastChannel(SIGN_IN_CHANNEL)

		channel.postMessage({
			checkoutSessionId: this.checkoutSessionId,
			error: readSignInError(),
		})
		channel.close()
		window.close()

		// Still here: the browser wouldn't close it, so carry on in this window.
		clearResumeParametersKeepingResume()
		return false
	}

	/**
	 * Makes one change to the checkout session's promo code at the API and shows the session it
	 * leads to; a cart keeps its lines.
	 */
	async #changeCoupon(
		change: (checkoutSessionId: string) => Promise<CheckoutSession>,
	): Promise<void> {
		this.couponBusy = true
		this.couponError = undefined

		try {
			const session = await change(this.checkoutSessionId)

			if (this.#usesCart) {
				this.#showCart(session)
			} else {
				this.session = session
			}
		} catch (error) {
			const shape = toBlockkitError(error)

			this.couponError = shape
			this.emit(BlockkitEvent.Error, { error: shape })
			throw shape
		} finally {
			this.couponBusy = false
		}
	}

	/** How many units of a price the cart holds. */
	#quantityOf(priceId: string): number {
		return (
			this.#cart.lines.find((line) => {
				return line.priceId === priceId
			})?.quantity ?? 0
		)
	}

	/**
	 * Makes one change to the cart at the API and shows the cart it leads to. Without a cart yet, or
	 * once its checkout session expired, it makes a new cart of `lines`, the lines the change leads
	 * to, instead.
	 */
	async #changeCart(
		change: (checkoutSessionId: string) => Promise<CheckoutSession | null>,
		lines: CartLineInput[],
	): Promise<void> {
		if (!this.#usesCart) {
			throw new BlockkitError({
				code: 'cart_unavailable',
				message: 'This checkout pays a checkout session from the merchant, so it has no cart.',
			})
		}

		this.cartBusy = true
		this.cartError = undefined

		try {
			this.#showCart(await this.#applyCartChange(change, lines))
		} catch (error) {
			const shape = toBlockkitError(error)

			this.cartError = shape
			this.emit(BlockkitEvent.Error, { error: shape })
			throw shape
		} finally {
			this.cartBusy = false
		}
	}

	/** The cart after `change`, or after making it anew of `lines`; null once it's empty. */
	async #applyCartChange(
		change: (checkoutSessionId: string) => Promise<CheckoutSession | null>,
		lines: CartLineInput[],
	): Promise<CheckoutSession | null> {
		const checkoutSessionId = this.#cart.checkoutSessionId

		if (checkoutSessionId) {
			try {
				const session = await change(checkoutSessionId)

				return session && session.lines.length > 0 ? session : null
			} catch (error) {
				if (toBlockkitError(error).code !== CHECKOUT_SESSION_NOT_FOUND) {
					throw error
				}
			}
		}

		if (lines.length === 0) {
			return null
		}

		return await this.api.createCart({ shopId: this.shopId, lines, redirectUrl: returnUrl() })
	}

	/** A new checkout session of the cart's lines once its own expired, or null for an empty cart. */
	async #renewCart(client: BlockkitClient): Promise<CheckoutSession | null> {
		if (!this.#usesCart || this.#cart.lines.length === 0) {
			return null
		}

		const session = await client.createCart({
			shopId: this.shopId,
			lines: this.#cart.lines,
			redirectUrl: returnUrl(),
		})

		this.#showCart(session)
		return session
	}

	/** Shows a cart's checkout session, or the empty cart, without leaving the screen showing. */
	#showCart(session: CheckoutSession | null): void {
		this.#saveCart(
			session
				? {
						checkoutSessionId: session.id,
						lines: session.lines.map((line) => {
							return { priceId: line.priceId, quantity: line.quantity }
						}),
					}
				: EMPTY_CART,
		)

		const checkoutSessionId = session?.id ?? ''

		if (checkoutSessionId !== this.checkoutSessionId) {
			this.#fromCart = true
			// A cart that had a session keeps its screen; the first item loads the checkout afresh.
			this.#keepScreen = Boolean(session && this.checkoutSessionId)
			this.checkoutSessionId = checkoutSessionId
		}

		this.session = session
	}

	/** Remembers the cart for the shop, and tells the page what is in it. */
	#saveCart(cart: CartState): void {
		this.#cart = cart
		writeCart(this.shopId, cart)
		this.emit(BlockkitEvent.CartChange, { lines: cart.lines, count: cartCount(cart.lines) })
	}

	/** Pays with the picked option, then follows the payment on the status screen. */
	async #pay(): Promise<void> {
		if (this.paying || !this.selection) {
			return
		}

		this.paying = true
		this.paymentError = undefined

		let source: PaymentSource
		try {
			source = await this.#paymentSource()
		} catch (error) {
			this.paying = false
			this.paymentError = toBlockkitError(error)
			return
		}

		try {
			const result = await this.api.createPayment({
				checkoutSessionId: this.checkoutSessionId,
				source,
			})

			rememberPendingTransactionId(this.checkoutSessionId, result.transactionId)

			if (result.redirectUrl) {
				// Leave `paying` on: the page is about to unload for 3-D Secure.
				window.location.assign(result.redirectUrl)
				return
			}

			this.paying = false
			this.#goTo('status')
			void this.#pollPayment(result.transactionId)
		} catch (error) {
			this.paying = false
			this.#fail(toBlockkitError(error))
		}
	}

	/** What the picked option pays with; tokenizes a new card at Mollie. */
	async #paymentSource(): Promise<PaymentSource> {
		if (this.selection === NEW_CARD) {
			if (!this.#cardField) {
				throw toBlockkitError(new Error('Enter your card details.'))
			}

			return { type: PaymentSourceType.CardToken, token: await this.#cardField.tokenize() }
		}

		if (Object.values(Network).includes(this.selection as Network)) {
			return { type: PaymentSourceType.Wallet, network: this.selection as Network }
		}

		return { type: PaymentSourceType.SavedCard, savedCardId: this.selection }
	}

	/**
	 * Asks for the payment until it is `OK` or `FAILED`, giving up on errors that won't pass and,
	 * after `POLL_TIMEOUT_MS`, telling the player it's still processing.
	 */
	async #pollPayment(transactionId: string): Promise<void> {
		const pollId = ++this.#pollId
		const deadline = Date.now() + POLL_TIMEOUT_MS

		this.payment = undefined
		this.pollTimedOut = false
		this.pollError = undefined

		while (pollId === this.#pollId) {
			try {
				const payment = await this.api.getPayment(transactionId)

				if (pollId !== this.#pollId) {
					return
				}

				if (payment) {
					this.payment = payment

					if (payment.status !== TransactionStatus.Processing) {
						this.#settle(payment)
						return
					}
				}
			} catch (error) {
				const shape = toBlockkitError(error)

				if (!TRANSIENT_ERROR_CODES.has(shape.code)) {
					if (pollId === this.#pollId) {
						this.pollError = shape
						this.emit(BlockkitEvent.Error, { error: shape })
					}
					return
				}
			}

			if (Date.now() >= deadline) {
				this.pollTimedOut = true
				return
			}

			await wait(POLL_INTERVAL_MS)
		}
	}

	/** Tells the page how a payment ended, and forgets it. */
	#settle(payment: Payment): void {
		forgetPendingTransactionId(this.checkoutSessionId)

		if (payment.status === TransactionStatus.Ok) {
			if (this.#usesCart) {
				this.#saveCart(EMPTY_CART)
			}

			this.emit(BlockkitEvent.PaymentSuccess, { payment })
			this.callbacks.onPaymentSuccess?.({ payment })
		} else {
			this.#fail({ code: 'payment_failed', message: "Your payment didn't go through." })
		}
	}

	/** Shows a failed payment and tells the page. */
	#fail(error: BlockkitErrorShape): void {
		this.paymentError = error
		this.emit(BlockkitEvent.PaymentFailure, { error })
		this.callbacks.onPaymentFailure?.({ error })
	}

	/** Mounts Mollie's card field while the new card option shows, and removes it otherwise. */
	#syncCardField(): void {
		const wanted =
			this.open &&
			this.loadState === 'ready' &&
			this.step === 'payment' &&
			this.selection === NEW_CARD &&
			offersNewCard(this.session)

		if (!wanted) {
			this.#unmountCardField()
			return
		}

		if (this.#cardFieldHost.isConnected) {
			return
		}

		this.append(this.#cardFieldHost)
		this.#cardField ??= new MollieCardField(
			this.session?.mollie.profileId ?? '',
			this.session?.mollie.testmode ?? false,
		)
		this.#cardField.mount(this.#cardFieldHost).catch((error: unknown) => {
			this.paymentError = toBlockkitError(error)
		})
	}

	/** Removes Mollie's card field from the page. */
	#unmountCardField(): void {
		if (!this.#cardFieldHost.isConnected) {
			return
		}

		this.#cardField?.unmount()
		this.#cardFieldHost.remove()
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

/** The page element the card field goes in, slotted into the payment screen. */
function createCardFieldHost(): HTMLDivElement {
	const host = document.createElement('div')
	host.slot = 'card-fields'

	return host
}

/** The option picked first: the first saved card, else the first wallet, else a new card. */
/** Whether to offer a new card: the shop takes cards, and there is a Mollie profile to tokenize them. */
function offersNewCard(session: CheckoutSession | null | undefined): boolean {
	return Boolean(session?.acceptsCards && session.mollie.profileId)
}

function defaultSelection(paymentMethods: PaymentMethods, offersNewCard: boolean): string {
	return (
		paymentMethods.savedCards[0]?.id ?? paymentMethods.wallets[0] ?? (offersNewCard ? NEW_CARD : '')
	)
}

/** Renders one cart line: its picture, name, unit price and `action`, by default its quantity. */
function renderLine(
	line: CheckoutLine,
	index: number,
	currency: string,
	action?: TemplateResult,
): TemplateResult {
	return html`<blockkit-listbox-item>
		${
			line.thumbnailUrl
				? html`<blockkit-thumbnail slot="thumbnail" class="logo" src=${line.thumbnailUrl} alt="">
					</blockkit-thumbnail>`
				: renderLogo(shoppingBagOpenIcon)
		}
		<blockkit-text weight="medium">${line.label ?? `Item ${index + 1}`}</blockkit-text>
		<blockkit-text weight="semibold">${formatMoney(line.amount, currency)}</blockkit-text>
		${
			action ??
			html`<blockkit-text slot="action" tone="neutral" weight="medium">
				× ${line.quantity}
			</blockkit-text>`
		}
	</blockkit-listbox-item>`
}

/** Renders a logo in a square thumbnail at the start of a list row. */
function renderLogo(icon: string | undefined): TemplateResult {
	return html`<blockkit-thumbnail slot="thumbnail" class="logo">
		${icon ? unsafeHTML(icon) : nothing}
	</blockkit-thumbnail>`
}

/** Renders a spinner with a line of text, and an optional muted one under it. */
function renderLoader(label: string, hint?: string): TemplateResult {
	return html`<div class="state" role="status">
		<div class="loader" aria-hidden="true"></div>
		${
			hint
				? html`<blockkit-text size="md" weight="semibold">${label}</blockkit-text>
						<blockkit-text tone="neutral">${hint}</blockkit-text>`
				: html`<span class="sr-only">${label}</span>`
		}
	</div>`
}

/** Renders the support reference of an error, when it has one. */
function renderReference(error: BlockkitErrorShape): TemplateResult | typeof nothing {
	return error.diagnosticsId
		? html`<div>Reference: <blockkit-code>${error.diagnosticsId}</blockkit-code></div>`
		: nothing
}

/** Formats an ISO 8601 date as a time of day, e.g. `10:42`. */
function formatTime(iso: string): string {
	return new Intl.DateTimeFormat(undefined, { timeStyle: 'short' }).format(new Date(iso))
}

/** Resolves after `ms` milliseconds. */
function wait(ms: number): Promise<void> {
	return new Promise((resolve) => {
		setTimeout(resolve, ms)
	})
}

/** The checkout session the page was returned to after a sign-in, from `RESUME_PARAMETER`. */
function readResumeParameter(): string | null {
	return new URL(window.location.href).searchParams.get(RESUME_PARAMETER)
}

/** Why the sign-in the page was returned from failed, if it did. */
function readSignInError(): string | undefined {
	return new URL(window.location.href).searchParams.get(SIGN_IN_ERROR_PARAMETER) ?? undefined
}

/** Whether the page is the one a sign-in popup returned to, from `POPUP_PARAMETER`. */
function readPopupParameter(): boolean {
	return new URL(window.location.href).searchParams.has(POPUP_PARAMETER)
}

/** Where to put a popup of `size` so it is centered over the window at `origin` of `outer` size. */
function popupOffset(origin: number, outer: number, size: number): number {
	return Math.max(0, Math.round(origin + (outer - size) / 2))
}

/** Takes the popup marker off the address bar, leaving the sign-in's result for this window to read. */
function clearResumeParametersKeepingResume(): void {
	const url = new URL(window.location.href)

	url.searchParams.delete(POPUP_PARAMETER)
	window.history.replaceState(window.history.state, '', url)
}

/** This page without the checkout's own query parameters: where a new cart returns after 3-D Secure. */
function returnUrl(): string {
	const url = new URL(window.location.href)

	url.searchParams.delete(RESUME_PARAMETER)
	url.searchParams.delete(SIGN_IN_ERROR_PARAMETER)
	url.searchParams.delete(POPUP_PARAMETER)
	return url.toString()
}

/** Takes the sign-in's query parameters off the address bar, so a reload doesn't resume again. */
function clearResumeParameters(): void {
	const url = new URL(window.location.href)
	url.searchParams.delete(RESUME_PARAMETER)
	url.searchParams.delete(SIGN_IN_ERROR_PARAMETER)
	window.history.replaceState(window.history.state, '', url)
}

/** The `sessionStorage` key holding the payment a checkout session is waiting on. */
function pendingTransactionKey(checkoutSessionId: string): string {
	return `blockkit:pending-transaction:${checkoutSessionId}`
}

/** Remembers the payment to follow, across a 3-D Secure redirect or a reload. */
function rememberPendingTransactionId(checkoutSessionId: string, transactionId: string): void {
	try {
		sessionStorage.setItem(pendingTransactionKey(checkoutSessionId), transactionId)
	} catch {
		// Storage can be blocked; the player then sees the session's own state on return.
	}
}

/** The payment a checkout session is waiting on, if any. */
function readPendingTransactionId(checkoutSessionId: string): string | undefined {
	try {
		return sessionStorage.getItem(pendingTransactionKey(checkoutSessionId)) ?? undefined
	} catch {
		return undefined
	}
}

/** Forgets the payment once it settled. */
function forgetPendingTransactionId(checkoutSessionId: string): void {
	try {
		sessionStorage.removeItem(pendingTransactionKey(checkoutSessionId))
	} catch {
		// Nothing to forget.
	}
}
