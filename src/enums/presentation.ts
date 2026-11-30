/** How an element sits on the page (the `presentation` attribute). */
export enum Presentation {
	/** Rendered in the page flow, where the element is. */
	Inline = 'inline',
	/** Rendered in a dialog above the page; shown with `show()` or the `open` attribute. */
	Modal = 'modal',
}
