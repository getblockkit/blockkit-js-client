'use client'

import { PlusIcon } from '@heroicons/react/24/outline'
import clsx from 'clsx'
import { useActionState } from 'react'
import { addItem } from '@/components/cart/actions'
import type { Product } from '@/lib/blockkit/types'
import { useCart } from './cart-context'

export function AddToCart({ product }: { product: Product }) {
	const { addCartItem } = useCart()
	const [message, formAction] = useActionState(addItem, null)
	const addItemAction = formAction.bind(null, product.price.id)

	return (
		<form
			action={() => {
				addCartItem(product)
				addItemAction()
			}}
		>
			<button
				type="submit"
				aria-label="Add to cart"
				className={clsx(
					'relative flex w-full items-center justify-center rounded-full bg-blue-600 p-4 tracking-wide text-white',
					'hover:opacity-90',
				)}
			>
				<div className="absolute left-0 ml-4">
					<PlusIcon className="h-5" />
				</div>
				{product.price.interval ? 'Subscribe' : 'Add To Cart'}
			</button>
			<p aria-live="polite" className="sr-only" role="status">
				{message}
			</p>
		</form>
	)
}
