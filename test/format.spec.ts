import { describe, expect, it } from 'vitest'
import { BillingInterval } from '../src/enums'
import {
	formatDate,
	formatInterval,
	formatMoney,
	formatMoneyParts,
	toCssVariable,
} from '../src/format'

describe('formatMoneyParts', () => {
	it('splits the amount where its fraction starts', () => {
		expect(formatMoneyParts(14232, 'USD', 'en-US')).toEqual({ whole: '$142', fraction: '.32' })
	})

	it('keeps a trailing symbol with the fraction', () => {
		expect(formatMoneyParts(14232, 'EUR', 'de-DE')).toEqual({
			whole: '142',
			fraction: ',32\u00a0€',
		})
	})

	it('has no fraction for a currency without one', () => {
		expect(formatMoneyParts(500, 'JPY', 'en-US')).toEqual({ whole: '¥500', fraction: '' })
	})
})

describe('formatMoney', () => {
	it('converts the minor unit to the major unit', () => {
		expect(formatMoney(1000, 'EUR', 'en-US')).toBe('€10.00')
	})

	it('uses the currency’s own number of decimals', () => {
		expect(formatMoney(1000, 'JPY', 'en-US')).toBe('¥1,000')
	})

	it('falls back for a currency code Intl rejects', () => {
		expect(formatMoney(1250, 'nope', 'en-US')).toBe('12.50 nope')
	})
})

describe('formatDate', () => {
	it('formats an ISO date', () => {
		expect(formatDate('2026-01-05T12:00:00Z', 'en-US')).toBe('Jan 5, 2026')
	})

	it('returns the input when it is not a date', () => {
		expect(formatDate('soon')).toBe('soon')
	})
})

describe('formatInterval', () => {
	it('is the bare interval for one', () => {
		expect(formatInterval(BillingInterval.Month, 1)).toBe('month')
	})

	it('pluralises for more than one', () => {
		expect(formatInterval(BillingInterval.Month, 3)).toBe('3 months')
	})
})

describe('toCssVariable', () => {
	it('turns camelCase into a kebab-case custom property', () => {
		expect(toCssVariable('blockkitColorBrand')).toBe('--blockkit-color-brand')
	})

	it('leaves an already lower-case name alone', () => {
		expect(toCssVariable('radius')).toBe('--radius')
	})
})
