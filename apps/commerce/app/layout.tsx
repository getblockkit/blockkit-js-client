import { GeistSans } from 'geist/font/sans'
import { cookies } from 'next/headers'
import type { ReactNode } from 'react'
import { Toaster } from 'sonner'
import { CartProvider } from '@/components/cart/cart-context'
import { CheckoutProvider } from '@/components/checkout/checkout-provider'
import { Navbar } from '@/components/layout/navbar'
import { WelcomeToast } from '@/components/welcome-toast'
import { blockkitConfig, getCart } from '@/lib/blockkit'
import { CHECKOUT_SESSION_COOKIE } from '@/lib/constants'
import { baseUrl } from '@/lib/utils'
import './globals.css'

const { SITE_NAME } = process.env

export const metadata = {
	metadataBase: new URL(baseUrl),
	title: {
		default: SITE_NAME ?? 'BlockKit Shop',
		template: `%s | ${SITE_NAME ?? 'BlockKit Shop'}`,
	},
	description: 'A Next.js Commerce storefront selling a BlockKit shop.',
	robots: { follow: true, index: true },
}

export default async function RootLayout({ children }: { children: ReactNode }) {
	// Don't await the fetch, pass the Promise to the context provider.
	const cart = getCart()
	const config = blockkitConfig()
	const checkoutSessionId = (await cookies()).get(CHECKOUT_SESSION_COOKIE)?.value

	return (
		<html lang="en" className={GeistSans.variable}>
			<body className="bg-neutral-50 font-sans text-black selection:bg-teal-300 dark:bg-neutral-900 dark:text-white dark:selection:bg-pink-500 dark:selection:text-white">
				<CheckoutProvider
					settings={{
						apiUrl: config.apiUrl,
						shopId: config.shopId,
						mollieProfileId: config.mollieProfileId,
						mollieTestmode: config.mollieTestmode,
						checkoutSessionId,
					}}
				>
					<CartProvider cartPromise={cart}>
						<Navbar />
						<main>
							{children}
							<Toaster closeButton />
							<WelcomeToast />
						</main>
					</CartProvider>
				</CheckoutProvider>
			</body>
		</html>
	)
}
