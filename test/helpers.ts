import type { LitElement } from 'lit'

/** Waits for an element's pending loads and the updates they cause. */
export const settle = async (element: LitElement): Promise<void> => {
	await element.updateComplete
	await new Promise((resolve) => {
		setTimeout(resolve, 0)
	})
	await element.updateComplete
}

/** Puts a new element on the page and waits for its first render. */
export const mountElement = async <T extends LitElement>(
	tag: string,
	setup?: (element: T) => void,
): Promise<T> => {
	const element = document.createElement(tag) as T
	setup?.(element)
	document.body.append(element)
	await settle(element)

	return element
}
