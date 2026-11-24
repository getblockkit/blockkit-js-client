'use client'

import { useSearchParams } from 'next/navigation'
import { Fragment } from 'react'

/** Re-renders the results when the search query changes. */
export default function ChildrenWrapper({ children }: { children: React.ReactNode }) {
	const searchParams = useSearchParams()

	return <Fragment key={searchParams.get('q')}>{children}</Fragment>
}
