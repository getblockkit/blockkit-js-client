/** Options for `loadScript`. */
export interface LoadScriptOptions {
	/** Extra attributes for the script tag, e.g. `{ nonce }` for a page with a nonce-based CSP. */
	attributes?: Record<string, string>
}

/** Script loads in flight or done, by URL, so a script is added to the page once. */
const SCRIPT_LOADS = new Map<string, Promise<void>>()

/** Adds a `<script>` for `src` to the page once. Concurrent and repeat calls share one load. */
export function loadScript(src: string, options: LoadScriptOptions = {}): Promise<void> {
	let load = SCRIPT_LOADS.get(src)

	if (!load) {
		load = new Promise<void>((resolve, reject) => {
			const script = document.createElement('script')

			for (const [name, value] of Object.entries(options.attributes ?? {})) {
				script.setAttribute(name, value)
			}

			script.src = src
			script.async = true
			script.addEventListener('load', () => {
				resolve()
			})
			script.addEventListener('error', () => {
				reject(new Error(`Failed to load ${src}`))
			})
			document.head.append(script)
		}).catch((error: unknown) => {
			// Let a later attempt try again.
			SCRIPT_LOADS.delete(src)
			throw error
		})

		SCRIPT_LOADS.set(src, load)
	}

	return load
}
