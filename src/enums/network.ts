/** How the money of a payment moves: the card network or wallet the player paid with. */
export enum Network {
	/** Apple Pay. */
	ApplePay = 'APPLE_PAY',
	/** Google Pay. */
	GooglePay = 'GOOGLE_PAY',
	/** Mastercard card. */
	Mastercard = 'MASTERCARD',
	/** MB WAY. */
	MbWay = 'MB_WAY',
	/** Bank transfer in euros; only for payouts. */
	Sepa = 'SEPA',
	/** Visa card. */
	Visa = 'VISA',
}
