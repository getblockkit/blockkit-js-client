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
	/** What the line is, e.g. `Diamond crate`. The checkout API doesn't return it yet. */
	label?: string | null
	/** A picture of the product. The checkout API doesn't return it yet. */
	thumbnailUrl?: string | null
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
}

/** What `<blockkit-checkout>` shows: the cart a merchant's backend created with `createCheckoutSession`. */
export interface CheckoutSession {
	/** ID (`checkout_session_…`) that authorizes paying the session; also the element's `checkout-session-id`. */
	id: string
	/** ISO 4217 currency code. */
	currency: string
	/** What the player pays for the whole cart, in the currency's minor unit. */
	amount: number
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
export interface BlockkitClient {
	/** Loads a checkout session, or null if it doesn't exist, expired or was paid. */
	getCheckoutSession: (checkoutSessionId: string) => Promise<CheckoutSession | null>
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
