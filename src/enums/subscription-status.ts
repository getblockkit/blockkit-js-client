/** Where a player's subscription stands. */
export enum SubscriptionStatus {
	/** Renews at the end of the period. */
	Active = 'active',
	/** Cancelled, but still running until `currentPeriodEnd`. */
	Cancelling = 'cancelling',
	/** Over. */
	Cancelled = 'cancelled',
}
