export type SortFilterItem = {
	title: string
	slug: string | null
	sortKey: 'RELEVANCE' | 'CREATED_AT' | 'PRICE'
	reverse: boolean
}

export const defaultSort: SortFilterItem = {
	title: 'Relevance',
	slug: null,
	sortKey: 'RELEVANCE',
	reverse: false,
}

export const sorting: SortFilterItem[] = [
	defaultSort,
	{ title: 'Latest arrivals', slug: 'latest-desc', sortKey: 'CREATED_AT', reverse: true },
	{ title: 'Price: Low to high', slug: 'price-asc', sortKey: 'PRICE', reverse: false },
	{ title: 'Price: High to low', slug: 'price-desc', sortKey: 'PRICE', reverse: true },
]

/** Cookie holding the cart as `[{ priceId, quantity }]`. */
export const CART_COOKIE = 'cart'

/** Cookie holding the ID of the checkout session made from the cart, to reopen it after a redirect. */
export const CHECKOUT_SESSION_COOKIE = 'blockkit_checkout_session'

/** Cookie holding the transactions this browser started, the only ones it may poll. */
export const TRANSACTIONS_COOKIE = 'blockkit_transactions'

/** Most units of one price a cart line can hold (the API's limit). */
export const MAX_LINE_QUANTITY = 99
