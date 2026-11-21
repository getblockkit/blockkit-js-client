/** What the API answers to a payment attempt. */
export enum PaymentOutcome {
	/** The payment went through. */
	Succeeded = 'succeeded',
	/** The player must finish elsewhere (3-D Secure, a bank or a wallet); send them to `redirectUrl`. */
	RequiresAction = 'requires_action',
	/** The payment was declined or errored; see `error`. */
	Failed = 'failed',
}
