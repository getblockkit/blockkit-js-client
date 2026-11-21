/** Where a checkout session stands. */
export enum CheckoutStatus {
	/** Waiting for a payment. */
	Open = 'open',
	/** Already paid; the checkout shows its completed state. */
	Paid = 'paid',
}
