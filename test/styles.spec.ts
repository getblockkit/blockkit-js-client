import { describe, expect, it } from 'vitest'
import { baseStyles } from '../src/styles'

describe('baseStyles', () => {
	const css = baseStyles.cssText

	it('defaults every variable the README documents on :host', () => {
		for (const name of [
			'color-brand',
			'color-brand-contrast',
			'color-focus',
			'color-loader',
			'color-background',
			'color-surface',
			'color-border',
			'color-text-primary',
			'color-text-secondary',
			'color-danger',
			'color-success',
			'radius-medium',
			'space-small',
			'space-medium',
			'space-large',
			'typography-brand',
		]) {
			expect(css).toContain(`--blockkit-${name}`)
		}
	})

	it('has a dark theme', () => {
		expect(css).toContain(':host(.blockkit-dark-theme)')
	})

	it('hides a hidden element and flattens a modal one', () => {
		expect(css).toContain(':host([hidden])')
		expect(css).toContain(":host([presentation='modal'])")
	})
})
