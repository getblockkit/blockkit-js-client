import { BlockkitError } from './api'
import { loadScript } from './load-script'

/** Mollie.js, which renders the card fields in iframes and tokenizes the card in the browser. */
const MOLLIE_SCRIPT_URL = 'https://js.mollie.com/v1/mollie.js'

/** The parts of a Mollie Components field the checkout uses. */
interface MollieComponent {
	mount: (target: HTMLElement) => void
	unmount: () => void
}

/** The parts of a Mollie.js instance the checkout uses. */
interface MollieInstance {
	createComponent: (type: 'card') => MollieComponent
	createToken: () => Promise<{ token?: string; error?: { message: string } }>
}

/** The global Mollie.js defines. */
type MollieFactory = (
	profileId: string,
	options: { locale?: string; testmode?: boolean },
) => MollieInstance

declare global {
	interface Window {
		Mollie?: MollieFactory
	}
}

/** Loads Mollie.js once and resolves with its `Mollie` factory. */
async function loadMollie(): Promise<MollieFactory> {
	if (!window.Mollie) {
		await loadScript(MOLLIE_SCRIPT_URL)
	}

	if (!window.Mollie) {
		throw new Error('Mollie.js loaded without defining Mollie')
	}

	return window.Mollie
}

/**
 * Mollie's combined card field, mounted into an element of the page (not a shadow root, so
 * Mollie's iframes behave as on any page). `tokenize` returns the card token for `createPayment`.
 */
export class MollieCardField {
	readonly #profileId: string
	readonly #testmode: boolean
	#mollie?: MollieInstance
	#component?: MollieComponent

	constructor(profileId: string, testmode: boolean) {
		this.#profileId = profileId
		this.#testmode = testmode
	}

	/** Shows the card field in `target`. */
	async mount(target: HTMLElement): Promise<void> {
		const Mollie = await loadMollie()

		this.#mollie ??= Mollie(this.#profileId, {
			locale: navigator.language.replace('-', '_'),
			testmode: this.#testmode,
		})
		this.#component?.unmount()
		this.#component = this.#mollie.createComponent('card')
		this.#component.mount(target)
	}

	/** Removes the card field. */
	unmount(): void {
		this.#component?.unmount()
		this.#component = undefined
	}

	/** Tokenizes the card the player typed, or throws a `BlockkitError` with Mollie's message. */
	async tokenize(): Promise<string> {
		if (!this.#mollie) {
			throw new BlockkitError({ code: 'card_not_ready', message: 'Enter your card details.' })
		}

		const { token, error } = await this.#mollie.createToken()

		if (!token) {
			throw new BlockkitError({
				code: 'card_invalid',
				message: error?.message ?? 'Check your card details and try again.',
			})
		}

		return token
	}
}
