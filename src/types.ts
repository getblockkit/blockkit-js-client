import type {
	BillingInterval,
	Network,
	PaymentSourceType,
	PlayerSignInProvider,
	SubscriptionStatus,
	TransactionStatus,
} from './enums'

/** An error from the API or the network, in the shape both elements surface. */
export interface BlockkitErrorShape {
	/** Stable machine-readable code, e.g. `card_declined` or `network_error`. */
	code: string
	/** Message safe to show to the player. */
	message: string
	/** ID to quote to support; the API's trace ID when there is one. */
	diagnosticsId?: string
}

/** One line of the cart being paid. */
export interface CheckoutLine {
	/** ID of the price. */
	priceId: string
	/** Number of units bought. */
	quantity: number
	/** One unit's amount in the currency's minor unit. */
	amount: number
	/** What the line is: the product, and its variant when it has its own name, e.g. `Rank · Gold`. */
	label?: string | null
	/** The variant's first picture, or null without one. */
	thumbnailUrl?: string | null
}

/** The coupon applied to a checkout session. */
export interface CheckoutCoupon {
	/** The code, uppercase. */
	code: string
	/** The least subtotal it takes anything off, in the currency's minor unit, or null for no minimum. */
	minBasketAmount: number | null
}

/** The player who signed in for a checkout session. */
export interface CheckoutPlayer {
	id: string
	/** The provider they signed in with. */
	provider: PlayerSignInProvider
	/** Their IDs at the provider; for `MICROSOFT`, Minecraft profile UUIDs without dashes. */
	references: string[]
	/** Their name in the game. The checkout API doesn't return it yet. */
	name?: string | null
	/** Their picture, e.g. a skin's head or an avatar. The checkout API doesn't return it yet. */
	thumbnailUrl?: string | null
}

/** What `<blockkit-checkout>` shows: a cart, made with `createCart`. */
/** An amount of money: what a cart costs. */
export interface Money {
	/** Amount in the currency's minor unit. */
	amount: number
	/** ISO 4217 currency code. */
	currency: string
}

export interface CheckoutSession {
	/** ID (`checkout_session_…`) that authorizes paying the session; also the element's `checkout-session-id`. */
	id: string
	/** ISO 4217 currency code. */
	currency: string
	/** What the player pays for the whole cart, in the currency's minor unit: `subtotalAmount` less `discountAmount`. */
	amount: number
	/** What the lines add up to before the coupon, in the currency's minor unit. */
	subtotalAmount: number
	/** What the coupon takes off, in the currency's minor unit; 0 without one or under its minimum. */
	discountAmount: number
	/** The applied coupon, or null without one. */
	coupon: CheckoutCoupon | null
	/** When the session stops being payable, as an ISO 8601 UTC string. */
	expiresAt: string
	lines: CheckoutLine[]
	/** The providers the shop connected, to offer as ways to sign in. */
	signInProviders: PlayerSignInProvider[]
	/** Whether the shop turned on a card method (Visa, Mastercard or Cartes Bancaires). */
	acceptsCards: boolean
	/** The Mollie profile that tokenizes new cards; null when the backend has none. */
	mollie: { profileId: string | null; testmode: boolean }
	/** The player who signed in for this session, or null until one does. */
	player: CheckoutPlayer | null
}

/** A card the player saved on an earlier payment. */
export interface SavedCard {
	id: string
	/** `VISA` or `MASTERCARD`. */
	network: Network
	/** Last four digits of the card number. */
	last4: string
	expiryMonth: number
	expiryYear: number
}

/** The ways to pay a session besides a new card. */
export interface PaymentMethods {
	/** The player's saved cards. */
	savedCards: SavedCard[]
	/** Wallets the shop accepts, e.g. `APPLE_PAY`. */
	wallets: Network[]
}

/** What the player pays with. */
export type PaymentSource =
	| { type: PaymentSourceType.CardToken; token: string }
	| { type: PaymentSourceType.SavedCard; savedCardId: string }
	| { type: PaymentSourceType.Wallet; network: Network }

/** The body of a payment attempt. */
export interface CreatePaymentInput {
	checkoutSessionId: string
	source: PaymentSource
}

/** The API's answer to a payment attempt: the payment, and where to send the player for 3-D Secure. */
export interface CreatePaymentResult {
	/** ID of the payment's transaction, to poll with `getPayment`. */
	transactionId: string
	/** Mollie's 3-D Secure page, or null when the payment needs none. */
	redirectUrl: string | null
}

/** A payment and where it stands. */
export interface Payment {
	/** ID of the payment's transaction. */
	transactionId: string
	status: TransactionStatus
	/** Amount in the currency's minor unit. */
	amount: number
	/** ISO 4217 currency code. */
	currency: string
	/** How the money moved, or null until the provider says. */
	network: Network | null
}

/** Where `<blockkit-checkout>` sends the player to sign in. */
export interface PlayerSignInUrlInput {
	/** The shop's ID (`shop_…`), as sent in `X-BlockKit-Shop-Id`. */
	shopId: string
	provider: PlayerSignInProvider
	checkoutSessionId: string
	/** Where the provider sends the player back, on the origin of the session's `redirectUrl`. */
	returnUrl: string
}

/** The signed-in player the portal is for. */
export interface PortalPlayer {
	id: string
	name: string
	avatarUrl?: string | null
}

/** A subscription the player holds. */
export interface Subscription {
	id: string
	productLabel: string
	status: SubscriptionStatus
	/** Price per period in the currency's minor unit. */
	amount: number
	currency: string
	interval: BillingInterval
	/** Number of `interval`s per billing period. */
	intervalCount: number
	/** When the current period ends, as an ISO 8601 string. */
	currentPeriodEnd: string
}

/** A one-time purchase the player made. */
export interface Purchase {
	id: string
	productLabel: string
	amount: number
	currency: string
	/** As an ISO 8601 string. */
	purchasedAt: string
}

/** What `<blockkit-player-portal>` shows: the player and what they own. */
export interface PortalSession {
	player: PortalPlayer
	subscriptions: Subscription[]
	purchases: Purchase[]
}

/**
 * The calls the elements make. `createClient` implements it over HTTP; set an element's `client`
 * property to your own to mock the API in tests or demos.
 */
/** One line of a cart to set: a price and how many of it. */
export interface CartLineInput {
	/** ID of one of the shop's prices (`price_…`). */
	priceId: string
	/** Number of units, 1-99. */
	quantity: number
}

/** What `createCart` takes. */
export interface CreateCartInput {
	/** ID of the shop whose prices the cart holds. */
	shopId: string
	/** The cart: 1-99 lines, each price once. */
	lines: CartLineInput[]
	/** Where the player lands after 3-D Secure: the page the checkout is on. */
	redirectUrl: string
}

/** A cart's line: the cart's checkout session and the line's price. */
export interface CartLineRef {
	/** The cart's checkout session. */
	checkoutSessionId: string
	/** ID of the line's price (`price_…`). */
	priceId: string
}

/** What `createCartLine` takes. */
export interface CreateCartLineInput extends CartLineRef {
	/** Number of units to add, 1-99 (default 1). */
	quantity?: number
}

/** What `increaseCartLineQuantity` and `decreaseCartLineQuantity` take. */
export interface ChangeCartLineQuantityInput extends CartLineRef {
	/** How many units to add or take off, 1-99 (default 1). */
	by?: number
}

export interface BlockkitClient {
	/** Loads a checkout session, or null if it doesn't exist, expired or was paid. */
	getCheckoutSession: (checkoutSessionId: string) => Promise<CheckoutSession | null>
	/** Creates a cart: a checkout session the player's browser builds, of the shop's prices. */
	createCart: (input: CreateCartInput) => Promise<CheckoutSession>
	/** Adds a price to a cart, or to its line's quantity when it's already in it. */
	createCartLine: (input: CreateCartLineInput) => Promise<CheckoutSession>
	/** Adds units to a cart's line, up to 99. */
	increaseCartLineQuantity: (input: ChangeCartLineQuantityInput) => Promise<CheckoutSession>
	/** Takes units off a cart's line, down to 1. */
	decreaseCartLineQuantity: (input: ChangeCartLineQuantityInput) => Promise<CheckoutSession>
	/** Removes a line from a cart, which can be left empty. */
	deleteCartLine: (input: CartLineRef) => Promise<CheckoutSession>
	/** Applies one of the shop's coupons to a checkout session by its code, matched ignoring case. */
	applyCartCoupon: (input: { checkoutSessionId: string; code: string }) => Promise<CheckoutSession>
	/** Takes the coupon off a checkout session. */
	removeCartCoupon: (input: { checkoutSessionId: string }) => Promise<CheckoutSession>
	/** Deletes a cart while it is unpaid. Resolves to whether there was one to delete. */
	deleteCart: (input: { checkoutSessionId: string }) => Promise<boolean>
	/** Loads the saved cards and wallets the session can be paid with. */
	getPaymentMethods: (checkoutSessionId: string) => Promise<PaymentMethods>
	/** Pays a checkout session. The payment then runs until `getPayment` reports `OK` or `FAILED`. */
	createPayment: (input: CreatePaymentInput) => Promise<CreatePaymentResult>
	/** Loads a payment by its transaction's ID, or null if there is none. */
	getPayment: (transactionId: string) => Promise<Payment | null>
	/** The URL that starts a player's sign-in at a provider for a checkout session. */
	playerSignInUrl: (input: PlayerSignInUrlInput) => string
	/** Loads the signed-in player and what they own. */
	getPortalSession: () => Promise<PortalSession>
	/** Cancels a subscription at the end of its period. */
	cancelSubscription: (subscriptionId: string) => Promise<Subscription>
}
