'use server'

import type { BlockkitErrorShape, CreatePaymentResult, Payment } from '@getblockkit/js-client'
import { cookies } from 'next/headers'
import { BlockkitApiError, createPayment, getProducts, getTransaction } from '@/lib/blockkit'
import { CART_COOKIE, CHECKOUT_SESSION_COOKIE, TRANSACTIONS_COOKIE } from '@/lib/constants'

/**
 * The checkout's payment calls, run on the storefront's server. Polling a payment needs the
 * merchant's access token, so the browser can't ask the API itself; these actions ask for it, and
 * only about transactions this browser started.
 */

/** Most transactions remembered per browser. */
const MAX_REMEMBERED_TRANSACTIONS = 10

/** What a server action answers: the value, or the error to throw in the browser. */
export type ActionResult<T> = { data: T } | { error: BlockkitErrorShape }

/** Turns anything thrown into the error shape `<blockkit-checkout>` shows. */
function toErrorShape(error: unknown): BlockkitErrorShape {
	if (error instanceof BlockkitApiError) {
		return { code: error.code, message: error.message, diagnosticsId: error.diagnosticsId }
	}

	console.error(error)

	return { code: 'unknown_error', message: 'Something went wrong. Please try again.' }
}

/** The transactions this browser started, newest last. */
async function rememberedTransactions(): Promise<string[]> {
	const raw = (await cookies()).get(TRANSACTIONS_COOKIE)?.value

	try {
		const ids: unknown = raw ? JSON.parse(raw) : []

		return Array.isArray(ids)
			? ids.filter((id): id is string => {
					return typeof id === 'string'
				})
			: []
	} catch {
		return []
	}
}

/** Pays the checkout session with a Mollie card token, and lets this browser poll the payment. */
export async function payCheckoutSession(input: {
	checkoutSessionId: string
	token: string
}): Promise<ActionResult<CreatePaymentResult>> {
	try {
		const result = await createPayment(input)
		const transactions = [...(await rememberedTransactions()), result.transactionId].slice(
			-MAX_REMEMBERED_TRANSACTIONS,
		)

		;(await cookies()).set(TRANSACTIONS_COOKIE, JSON.stringify(transactions), {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			maxAge: 60 * 60,
		})

		return { data: result }
	} catch (error) {
		return { error: toErrorShape(error) }
	}
}

/** A payment's status, for a transaction this browser started. */
export async function getPaymentStatus(
	transactionId: string,
): Promise<ActionResult<Payment | null>> {
	if (!(await rememberedTransactions()).includes(transactionId)) {
		return { data: null }
	}

	try {
		const transaction = await getTransaction(transactionId)

		if (!transaction) {
			return { data: null }
		}

		const { id, ...rest } = transaction

		return { data: { transactionId: id, ...rest } as Payment }
	} catch (error) {
		return { error: toErrorShape(error) }
	}
}

/** The label and picture of each price's product, which the checkout API doesn't return. */
export async function describeCheckoutLines(
	priceIds: string[],
): Promise<Record<string, { label: string; thumbnailUrl: string | null }>> {
	try {
		const products = await getProducts()
		const details: Record<string, { label: string; thumbnailUrl: string | null }> = {}

		for (const product of products) {
			if (priceIds.includes(product.price.id)) {
				details[product.price.id] = {
					label: product.title,
					thumbnailUrl: product.featuredImage?.url ?? null,
				}
			}
		}

		return details
	} catch (error) {
		console.error(error)

		// The checkout still works without names.
		return {}
	}
}

/** Empties the cart once its checkout session is paid. */
export async function completeCheckout(): Promise<void> {
	const jar = await cookies()

	jar.delete(CART_COOKIE)
	jar.delete(CHECKOUT_SESSION_COOKIE)
}
