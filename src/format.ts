import type { BillingInterval } from './enums'

/** Formats an amount in a currency's minor unit (cents) for display, e.g. `1000` → `€10.00`. */
export const formatMoney = (amount: number, currency: string, locale?: string): string => {
	try {
		const format = new Intl.NumberFormat(locale, { style: 'currency', currency })
		const digits = format.resolvedOptions().maximumFractionDigits ?? 2

		return format.format(amount / 10 ** digits)
	} catch {
		return `${(amount / 100).toFixed(2)} ${currency}`
	}
}

/**
 * Formats an amount like `formatMoney`, split where its fraction starts, e.g. `14232` →
 * `{ whole: '€142', fraction: '.32' }`, so the cents can be set smaller. `fraction` is empty for a
 * currency without one, and everything after the fraction (e.g. a trailing `€`) stays in it.
 */
export const formatMoneyParts = (
	amount: number,
	currency: string,
	locale?: string,
): { whole: string; fraction: string } => {
	try {
		const format = new Intl.NumberFormat(locale, { style: 'currency', currency })
		const digits = format.resolvedOptions().maximumFractionDigits ?? 2
		const parts = format.formatToParts(amount / 10 ** digits)
		const start = parts.findIndex((part) => {
			return part.type === 'decimal'
		})
		const toText = (selected: Intl.NumberFormatPart[]) => {
			return selected
				.map((part) => {
					return part.value
				})
				.join('')
		}

		return start === -1
			? { whole: toText(parts), fraction: '' }
			: { whole: toText(parts.slice(0, start)), fraction: toText(parts.slice(start)) }
	} catch {
		return { whole: formatMoney(amount, currency, locale), fraction: '' }
	}
}

/** Formats an ISO 8601 date for display, e.g. `Jan 5, 2026`. Returns the input if it can't parse. */
export const formatDate = (iso: string, locale?: string): string => {
	const date = new Date(iso)

	if (Number.isNaN(date.getTime())) {
		return iso
	}

	return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date)
}

/** Describes a billing period, e.g. `month`, `3 months`. */
export const formatInterval = (interval: BillingInterval, count: number): string => {
	return count === 1 ? interval : `${count} ${interval}s`
}

/** Converts a camelCase token name (`blockkitColorBrand`) to a CSS variable (`--blockkit-color-brand`). */
export const toCssVariable = (name: string): string => {
	return `--${name.replace(/[A-Z]/g, (letter) => {
		return `-${letter.toLowerCase()}`
	})}`
}
