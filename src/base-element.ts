import { html, LitElement, nothing, type PropertyValues, type TemplateResult } from 'lit'
import { type BlockkitError, createClient, toBlockkitError } from './api'
import { BlockkitEvent, Presentation } from './enums'
import { toCssVariable } from './format'
import { baseStyles } from './styles'
import type { BlockkitClient } from './types'

/** Where an element's session load stands. */
type LoadState = 'idle' | 'loading' | 'ready' | 'error'

/**
 * What both elements have in common: the client token and API wiring, inline or modal
 * presentation (`presentation`, `open`, `show()`, `close()`), theming (`custom-styles`, the
 * `blockkit-dark-theme` class), the loading and error states, and event dispatch.
 *
 * A subclass supplies a `heading`, a `load` that fetches its session, and `renderContent`.
 * `C` is the callbacks object handed to `blockkit:ready` listeners.
 */
export abstract class BlockkitElement<C extends object> extends LitElement {
	static properties = {
		clientToken: { attribute: 'client-token' },
		apiUrl: { attribute: 'api-url' },
		customStyles: { attribute: 'custom-styles' },
		presentation: { reflect: true },
		open: { type: Boolean, reflect: true },
		client: { attribute: false },
		loadState: { state: true },
		loadError: { state: true },
	}

	/** The token the merchant's server got from the API for this checkout or player. */
	declare clientToken: string
	/** Origin of the API this element talks to (the checkout API or the player portal API). Defaults to BlockKit's. */
	declare apiUrl: string
	/** JSON of camelCase design tokens, e.g. `{"blockkitColorBrand":"#2f98ff"}`. */
	declare customStyles: string
	/** `inline` (default) renders in the page; `modal` renders in a dialog shown by `open`. */
	declare presentation: Presentation
	/** Whether a `modal` element is shown. Reflected, so `<blockkit-checkout open>` works. */
	declare open: boolean
	/** Replaces the HTTP client, to mock the API. Takes precedence over `client-token`. */
	declare client?: BlockkitClient
	/** Where the session load stands. */
	declare protected loadState: LoadState
	/** Why the session load failed. */
	declare protected loadError?: BlockkitError

	/** The handlers a `blockkit:ready` listener sets, e.g. `onPaymentSuccess`. */
	readonly callbacks = {} as C

	/** The CSS variables `custom-styles` currently sets, to remove when it changes. */
	#appliedStyles: string[] = []
	/** Identifies the current load, so an answer to an older one is dropped. */
	#loadId = 0

	static styles = [baseStyles]

	constructor() {
		super()
		this.clientToken = ''
		this.apiUrl = ''
		this.customStyles = ''
		this.presentation = Presentation.Inline
		this.open = false
		this.loadState = 'idle'
	}

	/** Shows a modal element. Does nothing visible for an inline one. */
	show(): void {
		this.open = true
	}

	/** Hides a modal element. */
	close(): void {
		this.open = false
	}

	/** Loads the session again, e.g. after an error. */
	reload(): void {
		this.loadState = 'idle'
	}

	/** The title shown at the top of the element. */
	protected abstract get heading(): string

	/** Fetches whatever the element shows. Throw to show the error state. */
	protected abstract load(client: BlockkitClient): Promise<void>

	/** Renders the element once its session has loaded. */
	protected abstract renderContent(): TemplateResult

	/** Renders the error state; subclasses fill a named slot so merchants can replace it. */
	protected abstract renderLoadError(error: BlockkitError): TemplateResult

	/** Dispatches a bubbling, composed event. */
	protected emit(name: BlockkitEvent, detail?: unknown): void {
		this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
	}

	/** The client to call the API with: the `client` property, or HTTP with the client token. */
	protected get api(): BlockkitClient {
		return this.client ?? createClient({ token: this.clientToken, apiUrl: this.apiUrl })
	}

	/** Whether the element has what its API needs to load it: by default, the client token. */
	protected get hasCredentials(): boolean {
		return Boolean(this.clientToken)
	}

	/** Whether the element has what it needs to load, and is visible. */
	get #wantsLoad(): boolean {
		const visible = this.presentation !== Presentation.Modal || this.open

		return visible && Boolean(this.client || this.hasCredentials)
	}

	protected willUpdate(changed: PropertyValues<this>): void {
		if (changed.has('customStyles')) {
			this.#applyCustomStyles()
		}

		if (changed.has('clientToken') || changed.has('apiUrl') || changed.has('client')) {
			this.loadState = 'idle'
		}

		if (this.loadState === 'idle' && this.#wantsLoad) {
			void this.#startLoad()
		}
	}

	protected updated(changed: PropertyValues<this>): void {
		this.#syncDialog()

		if (changed.has('open') && this.open !== Boolean(changed.get('open'))) {
			this.emit(this.open ? BlockkitEvent.Open : BlockkitEvent.Close)
		}
	}

	protected render(): TemplateResult {
		const panel = html`
			<div class="panel" part="panel">
				<header>
					<h2 id="heading">${this.heading}</h2>
					${
						this.presentation === Presentation.Modal
							? html`<button
									class="icon-button"
									type="button"
									aria-label="Close"
									@click=${() => {
										this.close()
									}}
								>
									&times;
								</button>`
							: nothing
					}
				</header>
				${this.#renderBody()}
			</div>
		`

		if (this.presentation !== Presentation.Modal) {
			return panel
		}

		return html`<dialog
			aria-labelledby="heading"
			@close=${() => {
				this.open = false
			}}
			@click=${(event: MouseEvent) => {
				if (event.target === event.currentTarget) {
					this.close()
				}
			}}
		>
			${panel}
		</dialog>`
	}

	/** Renders the loading, error or loaded body. */
	#renderBody(): TemplateResult {
		if (this.loadState === 'error' && this.loadError) {
			return this.renderLoadError(this.loadError)
		}

		if (this.loadState !== 'ready') {
			return html`<div class="state" role="status">
				<div class="loader"></div>
				<span class="sr-only">Loading</span>
			</div>`
		}

		return this.renderContent()
	}

	/** Fetches the session, then flips to ready or error and tells the page. */
	async #startLoad(): Promise<void> {
		const loadId = ++this.#loadId
		this.loadState = 'loading'
		this.loadError = undefined

		try {
			await this.load(this.api)

			if (loadId !== this.#loadId) {
				return
			}

			this.loadState = 'ready'
			this.emit(BlockkitEvent.Ready, this.callbacks)
		} catch (error) {
			if (loadId !== this.#loadId) {
				return
			}

			this.loadError = toBlockkitError(error)
			this.loadState = 'error'
			this.emit(BlockkitEvent.Error, { error: this.loadError })
		}
	}

	/** Opens or closes the native dialog to match `open`. */
	#syncDialog(): void {
		const dialog = this.renderRoot.querySelector('dialog')

		if (!dialog) {
			return
		}

		if (this.open && !dialog.open) {
			dialog.showModal()
		} else if (!this.open && dialog.open) {
			dialog.close()
		}
	}

	/** Sets the CSS variables named in `custom-styles` on the element. */
	#applyCustomStyles(): void {
		for (const property of this.#appliedStyles) {
			this.style.removeProperty(property)
		}

		this.#appliedStyles = []

		if (!this.customStyles) {
			return
		}

		try {
			const tokens = JSON.parse(this.customStyles) as Record<string, unknown>

			for (const [name, value] of Object.entries(tokens)) {
				const property = toCssVariable(name)

				this.style.setProperty(property, String(value))
				this.#appliedStyles.push(property)
			}
		} catch {
			console.warn('[blockkit] `custom-styles` is not valid JSON; ignoring it.')
		}
	}
}
