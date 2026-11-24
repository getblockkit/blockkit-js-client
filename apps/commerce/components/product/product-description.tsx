import { AddToCart } from '@/components/cart/add-to-cart'
import Price from '@/components/price'
import type { Product } from '@/lib/blockkit/types'

export function ProductDescription({ product }: { product: Product }) {
	return (
		<>
			<div className="mb-6 flex flex-col border-b pb-6 dark:border-neutral-700">
				<h1 className="mb-2 text-5xl font-medium">{product.title}</h1>
				<div className="mr-auto w-auto rounded-full bg-blue-600 p-2 text-sm text-white">
					<Price
						amount={product.price.amount}
						currencyCode={product.price.currencyCode}
						interval={product.price.interval}
						intervalCount={product.price.intervalCount}
					/>
				</div>
			</div>
			{product.description ? (
				<p className="mb-6 whitespace-pre-line text-sm leading-tight dark:text-white/[60%]">
					{product.description}
				</p>
			) : null}
			<AddToCart product={product} />
		</>
	)
}
