import type { ReadonlyURLSearchParams } from 'next/navigation'
import type { PriceInterval } from './blockkit/types'

export const baseUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
	? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
	: 'http://localhost:3000'

export const createUrl = (pathname: string, params: URLSearchParams | ReadonlyURLSearchParams) => {
	const paramsString = params.toString()
	const queryString = `${paramsString.length ? '?' : ''}${paramsString}`

	return `${pathname}${queryString}`
}

/** Digits after the decimal point in a currency, e.g. 2 for EUR. */
const fractionDigits = (currencyCode: string): number => {
	return (
		new Intl.NumberFormat('en', { style: 'currency', currency: currencyCode }).resolvedOptions()
			.maximumFractionDigits ?? 2
	)
}

/** An amount in a currency's minor unit as a decimal string, e.g. `499` EUR → `4.99`. */
export const toDecimalAmount = (amount: number, currencyCode: string): string => {
	const digits = fractionDigits(currencyCode)

	return (amount / 10 ** digits).toFixed(digits)
}

/** Formats an amount in a currency's minor unit, e.g. `499` EUR → `€4.99`. */
export const formatMoney = (amount: number, currencyCode: string): string => {
	return new Intl.NumberFormat(undefined, {
		style: 'currency',
		currency: currencyCode,
		currencyDisplay: 'narrowSymbol',
	}).format(amount / 10 ** fractionDigits(currencyCode))
}

/** A subscription's billing period after its price, e.g. `/ month` or `/ 3 months`. */
export const formatInterval = (interval: PriceInterval | null, count: number | null): string => {
	if (!interval) {
		return ''
	}

	const unit = interval.toLowerCase()

	return !count || count === 1 ? `/ ${unit}` : `/ ${count} ${unit}s`
}
