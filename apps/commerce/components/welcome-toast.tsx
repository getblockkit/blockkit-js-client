'use client'

import { useEffect } from 'react'
import { toast } from 'sonner'

export function WelcomeToast() {
	useEffect(() => {
		// Ignore if the screen is too short.
		if (window.innerHeight < 650) {
			return
		}

		if (!document.cookie.includes('welcome-toast=2')) {
			toast('🧱 Welcome to the BlockKit demo store!', {
				id: 'welcome-toast',
				duration: Number.POSITIVE_INFINITY,
				onDismiss: () => {
					document.cookie = 'welcome-toast=2; max-age=31536000; path=/'
				},
				description: (
					<>
						A Next.js Commerce storefront selling a BlockKit shop's catalog, paid with{' '}
						<code>&lt;blockkit-checkout&gt;</code>.
					</>
				),
			})
		}
	}, [])

	return null
}
