/** An amount in a currency's minor unit (cents), as the BlockKit API returns it. */
export type Money = {
	amount: number
	currencyCode: string
}

export type Image = {
	url: string
	altText: string
}

/** Unit of a subscription price's billing period (the API's `PriceInterval`). */
export type PriceInterval = 'DAY' | 'WEEK' | 'MONTH' | 'YEAR'

/** The price a product sells at in the store's currency. */
export type ProductPrice = Money & {
	/** Global ID of the price, what a cart line and a checkout session line refer to. */
	id: string
	/** Billing period unit for a subscription, or null for a one-time price. */
	interval: PriceInterval | null
	intervalCount: number | null
}

/** A product of the shop, as the storefront shows it. */
export type Product = {
	/** Global ID. */
	id: string
	/** URL slug, from the label. */
	handle: string
	title: string
	description: string
	featuredImage: Image | null
	images: Image[]
	price: ProductPrice
	/** Global IDs of the collections the product is in. */
	collectionIds: string[]
	createdAt: string
}

/** A collection of the shop, as the search sidebar and navbar show it. */
export type Collection = {
	/** Global ID. */
	id: string
	/** URL slug, from the label. */
	handle: string
	title: string
	description: string
	/** Path of its search page, e.g. `/search/ranks`. */
	path: string
}

/** One line of the cart: a price and how many of it. */
export type CartItem = {
	priceId: string
	quantity: number
	/** The line's total. */
	cost: Money
	product: Pick<Product, 'id' | 'handle' | 'title' | 'featuredImage' | 'price'>
}

/** The cart kept in the `cart` cookie, with its products looked up in the catalog. */
export type Cart = {
	lines: CartItem[]
	totalQuantity: number
	totalAmount: Money
}

/** A menu link in the navbar or footer. */
export type Menu = {
	title: string
	path: string
}
