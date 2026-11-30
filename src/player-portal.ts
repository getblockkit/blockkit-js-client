import { css, html, nothing, type TemplateResult } from 'lit'
import { type BlockkitError, toBlockkitError } from './api'
import { BlockkitElement } from './base-element'
import { BlockkitEvent, SubscriptionStatus } from './enums'
import { formatDate, formatInterval, formatMoney } from './format'
import { baseStyles } from './styles'
import type {
	BlockkitClient,
	BlockkitErrorShape,
	PortalSession,
	Purchase,
	Subscription,
} from './types'

/** Handlers set on the object `blockkit:ready` delivers, as an alternative to listening for events. */
export interface PlayerPortalCallbacks {
	/** Called once the player cancels a subscription. */
	onSubscriptionCancelled?: (event: { subscription: Subscription }) => void
	/** Called when an action fails; the portal already shows the error. */
	onError?: (event: { error: BlockkitErrorShape }) => void
}

/**
 * `<blockkit-player-portal client-token="…">`: where a signed-in player sees what they own, and
 * cancels subscriptions.
 *
 * Embed it inline, or set `presentation="modal"` and open it with `show()` or the `open` attribute.
 * Slot: `portal-error` replaces the load error screen. Events: `blockkit:ready`,
 * `blockkit:subscription-cancelled`, `blockkit:error`, `blockkit:open` and `blockkit:close`.
 */
export class BlockkitPlayerPortal extends BlockkitElement<PlayerPortalCallbacks> {
	static properties = {
		...BlockkitElement.properties,
		session: { state: true },
		confirmingId: { state: true },
		cancellingId: { state: true },
		actionError: { state: true },
	}

	static styles = [
		baseStyles,
		css`
			.player {
				display: flex;
				align-items: center;
				gap: var(--_space-m);
			}

			.avatar {
				display: grid;
				place-items: center;
				width: 2.75rem;
				height: 2.75rem;
				border-radius: 50%;
				background: var(--_surface);
				color: var(--_text-muted);
				font-weight: 650;
				object-fit: cover;
			}

			section {
				display: flex;
				flex-direction: column;
				gap: var(--_space-s);
			}

			.row {
				display: flex;
				flex-wrap: wrap;
				align-items: center;
				justify-content: space-between;
				gap: var(--_space-s) var(--_space-m);
				padding: var(--_space-m);
				border: 1px solid var(--_border);
				border-radius: var(--_radius);
			}

			.row + .row {
				margin-top: var(--_space-s);
			}

			.row .info {
				display: flex;
				flex-direction: column;
			}

			.actions {
				display: flex;
				gap: var(--_space-s);
			}

			.actions button {
				min-height: 2.25rem;
			}
		`,
	]

	/** The player and what they own. */
	declare protected session?: PortalSession
	/** The subscription whose cancel button was pressed once and awaits confirmation. */
	declare protected confirmingId?: string
	/** The subscription being cancelled right now. */
	declare protected cancellingId?: string
	/** Why the last action failed. */
	declare protected actionError?: BlockkitErrorShape

	protected get heading(): string {
		return 'Your account'
	}

	protected async load(client: BlockkitClient): Promise<void> {
		this.session = await client.getPortalSession()
		this.confirmingId = undefined
		this.actionError = undefined
	}

	protected renderLoadError(error: BlockkitError): TemplateResult {
		return html`<slot name="portal-error">
			<div class="banner" role="alert">${error.message}</div>
			<button class="secondary" type="button" @click=${() => {
				this.reload()
			}}>
				Try again
			</button>
		</slot>`
	}

	protected renderContent(): TemplateResult {
		const session = this.session

		if (!session) {
			return html``
		}

		return html`
			<div class="player">
				${
					session.player.avatarUrl
						? html`<img class="avatar" src=${session.player.avatarUrl} alt="" />`
						: html`<span class="avatar" aria-hidden="true">
								${session.player.name.slice(0, 1).toUpperCase()}
							</span>`
				}
				<strong>${session.player.name}</strong>
			</div>
			${
				this.actionError
					? html`<div class="banner" role="alert">
							${this.actionError.message}
							${
								this.actionError.diagnosticsId
									? html`<div class="muted">Reference: ${this.actionError.diagnosticsId}</div>`
									: nothing
							}
						</div>`
					: nothing
			}
			<section aria-labelledby="subscriptions-heading">
				<h3 id="subscriptions-heading">Subscriptions</h3>
				${
					session.subscriptions.length === 0
						? html`<p class="muted">You have no subscriptions.</p>`
						: html`<ul>
							${session.subscriptions.map((subscription) => {
								return this.#renderSubscription(subscription)
							})}
						</ul>`
				}
			</section>
			<section aria-labelledby="purchases-heading">
				<h3 id="purchases-heading">Purchases</h3>
				${
					session.purchases.length === 0
						? html`<p class="muted">You have no purchases yet.</p>`
						: html`<ul>
							${session.purchases.map((purchase) => {
								return this.#renderPurchase(purchase)
							})}
						</ul>`
				}
			</section>
		`
	}

	/** Renders one subscription, with a two-step cancel while it can still be cancelled. */
	#renderSubscription(subscription: Subscription): TemplateResult {
		const cancellable = subscription.status === SubscriptionStatus.Active
		const confirming = this.confirmingId === subscription.id
		const cancelling = this.cancellingId === subscription.id

		return html`<li class="row">
			<span class="info">
				<strong>${subscription.productLabel}</strong>
				<span class="muted">
					${formatMoney(subscription.amount, subscription.currency)} /
					${formatInterval(subscription.interval, subscription.intervalCount)}
					·
					${
						subscription.status === SubscriptionStatus.Active
							? `renews ${formatDate(subscription.currentPeriodEnd)}`
							: subscription.status === SubscriptionStatus.Cancelling
								? `ends ${formatDate(subscription.currentPeriodEnd)}`
								: 'cancelled'
					}
				</span>
			</span>
			${
				cancellable
					? html`<span class="actions">
						${
							confirming
								? html`<button
										class="secondary"
										type="button"
										?disabled=${cancelling}
										@click=${() => {
											this.confirmingId = undefined
										}}
									>
										Keep
									</button>`
								: nothing
						}
						<button
							class="danger"
							type="button"
							?disabled=${cancelling}
							@click=${() => {
								if (confirming) {
									void this.#cancel(subscription)
								} else {
									this.confirmingId = subscription.id
								}
							}}
						>
							${cancelling ? 'Cancelling…' : confirming ? 'Confirm cancel' : 'Cancel'}
						</button>
					</span>`
					: html`<span class="badge">
						${subscription.status === SubscriptionStatus.Cancelling ? 'Cancelling' : 'Cancelled'}
					</span>`
			}
		</li>`
	}

	/** Renders one past purchase. */
	#renderPurchase(purchase: Purchase): TemplateResult {
		return html`<li class="row">
			<span class="info">
				<strong>${purchase.productLabel}</strong>
				<span class="muted">${formatDate(purchase.purchasedAt)}</span>
			</span>
			<span>${formatMoney(purchase.amount, purchase.currency)}</span>
		</li>`
	}

	/** Cancels a subscription and swaps the updated one into the list. */
	async #cancel(subscription: Subscription): Promise<void> {
		this.cancellingId = subscription.id
		this.actionError = undefined

		try {
			const updated = await this.api.cancelSubscription(subscription.id)

			if (this.session) {
				this.session = {
					...this.session,
					subscriptions: this.session.subscriptions.map((existing) => {
						return existing.id === updated.id ? updated : existing
					}),
				}
			}

			this.confirmingId = undefined
			this.emit(BlockkitEvent.SubscriptionCancelled, { subscription: updated })
			this.callbacks.onSubscriptionCancelled?.({ subscription: updated })
		} catch (error) {
			const shape = toBlockkitError(error)

			this.actionError = shape
			this.emit(BlockkitEvent.Error, { error: shape })
			this.callbacks.onError?.({ error: shape })
		} finally {
			this.cancellingId = undefined
		}
	}
}

if (typeof customElements !== 'undefined' && !customElements.get('blockkit-player-portal')) {
	customElements.define('blockkit-player-portal', BlockkitPlayerPortal)
}

declare global {
	interface HTMLElementTagNameMap {
		'blockkit-player-portal': BlockkitPlayerPortal
	}
}
