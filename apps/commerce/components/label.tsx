import clsx from 'clsx'
import type { ProductPrice } from '@/lib/blockkit/types'
import Price from './price'

const Label = ({
	title,
	price,
	position = 'bottom',
}: {
	title: string
	price: ProductPrice
	position?: 'bottom' | 'center'
}) => {
	return (
		<div
			className={clsx('absolute bottom-0 left-0 flex w-full px-4 pb-4 @container/label', {
				'lg:px-20 lg:pb-[35%]': position === 'center',
			})}
		>
			<div className="flex items-center rounded-full border bg-white/70 p-1 text-xs font-semibold text-black backdrop-blur-md dark:border-neutral-800 dark:bg-black/70 dark:text-white">
				<h3 className="mr-4 line-clamp-2 grow pl-2 leading-none tracking-tight">{title}</h3>
				<Price
					className="flex-none rounded-full bg-blue-600 p-2 text-white"
					amount={price.amount}
					currencyCode={price.currencyCode}
					interval={price.interval}
					intervalCount={price.intervalCount}
					currencyCodeClassName="hidden @[275px]/label:inline"
				/>
			</div>
		</div>
	)
}

export default Label
