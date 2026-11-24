'use client'

import type { BlockkitCheckout, BlockkitClient } from '@getblockkit/js-client'
import { useRouter } from 'next/navigation'
import { createContext, type ReactNode, useContext, useEffect, useRef } from 'react'
import { toast } from 'sonner'
import {
	type ActionResult,
	completeCheckout,
	describeCheckoutLines,
	getPaymentStatus,
	payCheckoutSession,
} from './actions'

/** Query parameter the checkout adds to the URL a player sign-in returns to. */
const RESUME_PARAMETER = 'blockkit_checkout'

/** Dark color scheme, which switches the checkout to its dark theme like the rest of the store. */
const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)'

type CheckoutContextType = {
	/** Opens `<blockkit-checkout>` on a checkout session the server created. */
	openCheckout: (checkoutSessionId: string) => void
}

const CheckoutContext = createContext<CheckoutContextType | undefined>(undefined)

export type CheckoutSettings = {
	/** Origin of the BlockKit API the checkout talks to. */
	apiUrl: string
	/** The shop's global ID, for the player sign-in. */
	shopId: string
	mollieProfileId: string
	mollieTestmode: boolean
	/** The checkout session the cart was last sent to, to reopen it after a redirect. */
	checkoutSessionId?: string
}

/**
 * The client `<blockkit-checkout>` calls the API with: the js-client's HTTP client for the public
 * calls (loading the session, signing in), and this store's server for paying and polling.
 */
function createStoreClient(
	module: typeof import('@getblockkit/js-client'),
	apiUrl: string,
): BlockkitClient {
	const http = module.createClient({ apiUrl })

	/** Throws an action's error as a `BlockkitError`, which the checkout shows the player. */
	const unwrap = <T,>(result: ActionResult<T>): T => {
		if ('error' in result) {
			throw new module.BlockkitError(result.error)
		}

		return result.data
	}

	return {
		...http,
		getCheckoutSession: async (checkoutSessionId) => {
			const session = await http.getCheckoutSession(checkoutSessionId)

			if (!session) {
				return null
			}

			// The checkout API returns price IDs only; name the lines from the store's catalog.
			const details = await describeCheckoutLines(
				session.lines.map((line) => {
					return line.priceId
				}),
			)

			return {
				...session,
				lines: session.lines.map((line) => {
					return { ...line, ...details[line.priceId] }
				}),
			}
		},
		createPayment: async (input) => {
			if (input.source.type !== module.PaymentSourceType.CardToken) {
				// The js-client refuses other sources with the error the checkout explains.
				return http.createPayment(input)
			}

			return unwrap(
				await payCheckoutSession({
					checkoutSessionId: input.checkoutSessionId,
					token: input.source.token,
				}),
			)
		},
		getPayment: async (transactionId) => {
			return unwrap(await getPaymentStatus(transactionId))
		},
	}
}

/** Puts one `<blockkit-checkout>` on the page and lets any component open it. */
export function CheckoutProvider({
	children,
	settings,
}: {
	children: ReactNode
	settings: CheckoutSettings
}) {
	const router = useRouter()
	const elementRef = useRef<BlockkitCheckout | null>(null)
	/** A session asked for before the element loaded, opened once it has. */
	const pendingRef = useRef<string | null>(null)
	const { apiUrl, shopId, mollieProfileId, mollieTestmode } = settings
	/** Only read when the element mounts; later sessions go through `openCheckout`. */
	const initialSessionIdRef = useRef(settings.checkoutSessionId)

	useEffect(() => {
		let cancelled = false
		let element: BlockkitCheckout | undefined
		const scheme = window.matchMedia(DARK_SCHEME_QUERY)

		const applyScheme = () => {
			element?.classList.toggle('blockkit-dark-theme', scheme.matches)
		}

		const onSuccess = () => {
			void completeCheckout().then(() => {
				router.refresh()
			})
		}

		// Lit needs the DOM, so the element is only loaded in the browser.
		void import('@getblockkit/js-client').then((module) => {
			if (cancelled) {
				return
			}

			element = document.createElement('blockkit-checkout') as BlockkitCheckout
			element.client = createStoreClient(module, apiUrl)
			element.apiUrl = apiUrl
			element.shopId = shopId
			element.mollieProfileId = mollieProfileId
			element.mollieTestmode = mollieTestmode
			element.addEventListener(module.BlockkitEvent.PaymentSuccess, onSuccess)
			applyScheme()
			scheme.addEventListener('change', applyScheme)

			// Back from signing in or from 3-D Secure: the element reopens where the player left off.
			const resumeId =
				new URLSearchParams(window.location.search).get(RESUME_PARAMETER) ??
				initialSessionIdRef.current

			if (resumeId) {
				element.checkoutSessionId = resumeId
			}

			document.body.append(element)
			elementRef.current = element

			if (pendingRef.current) {
				element.checkoutSessionId = pendingRef.current
				element.show()
				pendingRef.current = null
			}
		})

		return () => {
			cancelled = true
			scheme.removeEventListener('change', applyScheme)
			element?.remove()
			elementRef.current = null
		}
	}, [apiUrl, shopId, mollieProfileId, mollieTestmode, router])

	const openCheckout = (id: string) => {
		const element = elementRef.current

		if (!element) {
			pendingRef.current = id
			toast('Loading the checkout…')

			return
		}

		element.checkoutSessionId = id
		element.show()
	}

	return <CheckoutContext.Provider value={{ openCheckout }}>{children}</CheckoutContext.Provider>
}

export function useCheckout(): CheckoutContextType {
	const context = useContext(CheckoutContext)

	if (!context) {
		throw new Error('useCheckout must be used within a CheckoutProvider')
	}

	return context
}
