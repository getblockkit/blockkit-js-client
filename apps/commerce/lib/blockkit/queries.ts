/** One page of the shop's products with what the store shows of them. */
export const PRODUCTS_QUERY = /* GraphQL */ `
	query StorefrontProducts($after: String) {
		products(first: 100, after: $after) {
			edges {
				node {
					id
					label
					description
					createdAt
					thumbnails {
						url
					}
					collections {
						id
					}
					prices {
						id
						currency
						amount
						interval
						intervalCount
					}
				}
			}
			pageInfo {
				hasNextPage
				endCursor
			}
		}
	}
`

/** One page of the shop's collections. */
export const COLLECTIONS_QUERY = /* GraphQL */ `
	query StorefrontCollections($after: String) {
		collections(first: 100, after: $after) {
			edges {
				node {
					id
					label
					description
				}
			}
			pageInfo {
				hasNextPage
				endCursor
			}
		}
	}
`

/** Creates the checkout session the player pays in `<blockkit-checkout>`. Needs API credentials. */
export const CREATE_CHECKOUT_SESSION_MUTATION = /* GraphQL */ `
	mutation StorefrontCreateCheckoutSession($input: CreateCheckoutSessionInput!) {
		createCheckoutSession(input: $input) {
			id
		}
	}
`

/** Pays a checkout session with a Mollie card token. Public: the checkout session ID authorizes it. */
export const CREATE_PAYMENT_MUTATION = /* GraphQL */ `
	mutation StorefrontCreatePayment($input: CreatePaymentInput!) {
		createPayment(input: $input) {
			transactionId
			redirectUrl
		}
	}
`

/** A payment's status. Needs API credentials, so the storefront's server asks on the browser's behalf. */
export const TRANSACTION_QUERY = /* GraphQL */ `
	query StorefrontTransaction($id: ID!) {
		transaction(id: $id) {
			id
			status
			amount
			currency
			network
		}
	}
`
