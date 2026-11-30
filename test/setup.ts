// happy-dom has no ElementInternals, which `blockkit-button` attaches for form association.
if (typeof HTMLElement !== 'undefined' && !HTMLElement.prototype.attachInternals) {
	HTMLElement.prototype.attachInternals = function attachInternals() {
		const element = this

		return {
			get form() {
				return element.closest('form')
			},
		} as unknown as ElementInternals
	}
}
