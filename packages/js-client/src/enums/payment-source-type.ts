/** What the player pays with, as `<blockkit-checkout>` hands it to `createPayment`. */
export enum PaymentSourceType {
	/** A new card, tokenized in the browser by Mollie Components. */
	CardToken = 'card_token',
	/** A card the player saved on an earlier payment. */
	SavedCard = 'saved_card',
	/** A wallet such as Apple Pay or Google Pay. */
	Wallet = 'wallet',
}
