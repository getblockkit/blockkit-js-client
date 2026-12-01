/**
 * Events the elements dispatch. They bubble and cross shadow boundaries, so listen on the element
 * or any ancestor, and read the payload from `event.detail`.
 */
export enum BlockkitEvent {
	/** The session loaded. `detail` is the element's callbacks object, to set `onXxx` handlers on. */
	Ready = 'blockkit:ready',
	/** A payment went through. `detail` is `{ payment }`. */
	PaymentSuccess = 'blockkit:payment-success',
	/** A payment failed. The checkout already shows the error. `detail` is `{ error }`. */
	PaymentFailure = 'blockkit:payment-failure',
	/** The player cancelled a subscription. `detail` is `{ subscription }`. */
	SubscriptionCancelled = 'blockkit:subscription-cancelled',
	/** The session could not load or an action failed. `detail` is `{ error }`. */
	Error = 'blockkit:error',
	/** A modal element was opened. */
	Open = 'blockkit:open',
	/** A modal element was closed, by the player or from code. */
	Close = 'blockkit:close',
	/** The checkout's cart changed. `detail` is `{ lines, count }`, `count` being the units in it. */
	CartChange = 'blockkit:cart-change',
	/** A player signed in to the checkout, or another one did. `detail` is `{ player }`, null once nobody is. */
	PlayerChange = 'blockkit:player-change',
	/** What the checkout's cart costs changed. `detail` is `{ total }`, `{ amount, currency }` or null for an empty cart. */
	TotalChange = 'blockkit:total-change',
}
