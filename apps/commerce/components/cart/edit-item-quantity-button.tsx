'use client'

import { MinusIcon, PlusIcon } from '@heroicons/react/24/outline'
import clsx from 'clsx'
import { useActionState } from 'react'
import { updateItemQuantity } from '@/components/cart/actions'
import type { CartItem } from '@/lib/blockkit/types'
import { MAX_LINE_QUANTITY } from '@/lib/constants'

function SubmitButton({ type, disabled }: { type: 'plus' | 'minus'; disabled?: boolean }) {
	return (
		<button
			type="submit"
			disabled={disabled}
			aria-label={type === 'plus' ? 'Increase item quantity' : 'Reduce item quantity'}
			className={clsx(
				'ease flex h-full min-w-[36px] max-w-[36px] flex-none items-center justify-center rounded-full p-2 transition-all duration-200 hover:border-neutral-800 hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40',
				{ 'ml-auto': type === 'minus' },
			)}
		>
			{type === 'plus' ? (
				<PlusIcon className="h-4 w-4 dark:text-neutral-500" />
			) : (
				<MinusIcon className="h-4 w-4 dark:text-neutral-500" />
			)}
		</button>
	)
}

export function EditItemQuantityButton({
	item,
	type,
	optimisticUpdate,
}: {
	item: CartItem
	type: 'plus' | 'minus'
	optimisticUpdate: (priceId: string, updateType: 'plus' | 'minus') => void
}) {
	const [message, formAction] = useActionState(updateItemQuantity, null)
	const payload = {
		priceId: item.priceId,
		quantity: type === 'plus' ? item.quantity + 1 : item.quantity - 1,
	}
	const updateItemQuantityAction = formAction.bind(null, payload)

	return (
		<form
			action={() => {
				optimisticUpdate(payload.priceId, type)
				updateItemQuantityAction()
			}}
		>
			<SubmitButton type={type} disabled={type === 'plus' && item.quantity >= MAX_LINE_QUANTITY} />
			<p aria-live="polite" className="sr-only" role="status">
				{message}
			</p>
		</form>
	)
}
