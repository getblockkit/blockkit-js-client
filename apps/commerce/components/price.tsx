import clsx from 'clsx'
import type { PriceInterval } from '@/lib/blockkit/types'
import { formatInterval, formatMoney } from '@/lib/utils'

const Price = ({
	amount,
	className,
	currencyCode,
	currencyCodeClassName,
	interval = null,
	intervalCount = null,
}: {
	/** In the currency's minor unit. */
	amount: number
	className?: string
	currencyCode: string
	currencyCodeClassName?: string
	interval?: PriceInterval | null
	intervalCount?: number | null
}) => {
	return (
		<p suppressHydrationWarning={true} className={className}>
			{formatMoney(amount, currencyCode)}
			<span className={clsx('ml-1 inline', currencyCodeClassName)}>{currencyCode}</span>
			{interval ? (
				<span className="ml-1 inline">{formatInterval(interval, intervalCount)}</span>
			) : null}
		</p>
	)
}

export default Price
