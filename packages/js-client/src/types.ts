import type { BillingInterval, CheckoutStatus, PaymentOutcome, SubscriptionStatus } from './enums'

/** An error from the API or the network, in the shape both elements surface. */
export interface BlockkitErrorShape {
	/** Stable machine-readable code, e.g. `card_declined` or `network_error`. */
	code: string
	/** Message safe to show to the player. */
	message: string
	/** ID to quote to support; the API's trace ID when there is one. */
	diagnosticsId?: string
}

/** One line of the order being paid. */
export interface LineItem {
	id: string
	label: string
	quantity: number
	/** Line total in the currency's minor unit. */
	amount: number
	thumbnailUrl?: string | null
}

/** A way to pay that the checkout offers. */
export interface PaymentMethod {
	id: string
	label: string
	description?: string | null
	iconUrl?: string | null
}

/** A payment that went through. */
export interface Payment {
	id: string
	/** The merchant's reference for the order, when they set one. */
	orderId?: string | null
	/** Amount in the currency's minor unit. */
	amount: number
	/** ISO 4217 currency code. */
	currency: string
}

/** What `<blockkit-checkout>` shows: the order and how to pay it. */
export interface CheckoutSession {
	id: string
	status: CheckoutStatus
	/** ISO 4217 currency code. */
	currency: string
	/** Order total in the currency's minor unit. */
	amount: number
	lineItems: LineItem[]
	paymentMethods: PaymentMethod[]
	/** Set when `status` is `paid`. */
	payment?: Payment | null
}

/** The body of a payment attempt. */
export interface PayInput {
	paymentMethodId: string
}

/** The API's answer to a payment attempt. */
export type PayResult =
	| { outcome: PaymentOutcome.Succeeded; payment: Payment }
	| { outcome: PaymentOutcome.RequiresAction; redirectUrl: string }
	| { outcome: PaymentOutcome.Failed; error: BlockkitErrorShape }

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
	/** Loads the checkout session the client token was made for. */
	getCheckoutSession: () => Promise<CheckoutSession>
	/** Pays the session with a payment method. */
	pay: (input: PayInput) => Promise<PayResult>
	/** Loads the signed-in player and what they own. */
	getPortalSession: () => Promise<PortalSession>
	/** Cancels a subscription at the end of its period. */
	cancelSubscription: (subscriptionId: string) => Promise<Subscription>
}
