# @getblockkit/js-client

BlockKit's embeddable storefront components, as [Lit](https://lit.dev) web components:

- `<blockkit-checkout>` shows an order and takes payment for it.
- `<blockkit-player-portal>` is where a signed-in player sees what they own and cancels subscriptions.

Both can be **embedded** in the page, or **opened** as a modal.

## Install

```sh
npm install @getblockkit/js-client
```

```ts
import '@getblockkit/js-client' // registers both elements
```

Or with a script tag (Lit is bundled in):

```html
<script type="module" src="https://unpkg.com/@getblockkit/js-client/dist/blockkit.js"></script>
```

## First payment

1. On your server, create a checkout session with the BlockKit API. It returns a `clientToken`.
2. Pass the token to the element:

```html
<blockkit-checkout client-token="your-client-token"></blockkit-checkout>
```

3. Listen for the result:

```js
const checkout = document.querySelector('blockkit-checkout')

checkout.addEventListener('blockkit:payment-success', (event) => {
	const { payment } = event.detail
	window.location.href = `/confirmation?order=${payment.orderId}`
})

checkout.addEventListener('blockkit:payment-failure', (event) => {
	console.error(event.detail.error.diagnosticsId) // the checkout already shows the error
})
```

Or set callbacks when the element is ready:

```js
checkout.addEventListener('blockkit:ready', (event) => {
	event.detail.onPaymentSuccess = ({ payment }) => {}
	event.detail.onPaymentFailure = ({ error }) => {}
})
```

Loading and error states and redirects (3-D Secure, banks, wallets) are handled for you.

## Embedded or modal

Inline is the default. For a modal, set `presentation="modal"` and open it with `show()` or the `open` attribute:

```html
<blockkit-player-portal id="portal" client-token="…" presentation="modal"></blockkit-player-portal>
<button onclick="document.getElementById('portal').show()">My account</button>
```

`show()`, `close()` and the reflected `open` property work on both elements. A modal loads its session the first time it opens, closes on Esc, the backdrop and the × button, and traps focus (it uses a native `<dialog>`).

## Attributes and properties

| Attribute       | Property       | Notes                                                                 |
| --------------- | -------------- | --------------------------------------------------------------------- |
| `client-token`  | `clientToken`  | Required unless `client` is set.                                      |
| `api-url`       | `apiUrl`       | API origin. Defaults to `DEFAULT_API_URL`, a placeholder for now.     |
| `presentation`  | `presentation` | `inline` (default) or `modal`.                                        |
| `open`          | `open`         | Shows a `modal` element.                                              |
| `custom-styles` | `customStyles` | JSON of camelCase design tokens, see Styling.                         |
| –               | `client`       | A `BlockkitClient` that replaces HTTP, for mocks and tests (`demo/`). |

## Events

All bubble and cross shadow boundaries. The payload is in `event.detail`.

| Event                              | Element       | `detail`                |
| ---------------------------------- | ------------- | ----------------------- |
| `blockkit:ready`                   | both          | callbacks object to set |
| `blockkit:payment-success`         | checkout      | `{ payment }`           |
| `blockkit:payment-failure`         | checkout      | `{ error }`             |
| `blockkit:subscription-cancelled`  | player portal | `{ subscription }`      |
| `blockkit:error`                   | both          | `{ error }`             |
| `blockkit:open`, `blockkit:close`  | both          | none                    |

`error` is `{ code, message, diagnosticsId? }`.

## Styling

Override CSS variables on the element:

```css
blockkit-checkout {
	--blockkit-color-brand: #2f98ff;
	--blockkit-radius-medium: 8px;
	--blockkit-typography-brand: 'Inter', sans-serif;
}
```

Or use `custom-styles`, with each variable's name in camelCase:

```html
<blockkit-checkout custom-styles='{"blockkitColorBrand":"#2f98ff","blockkitRadiusMedium":"8px"}'>
```

Variables (all prefixed `--blockkit-`): `color-brand`, `color-brand-contrast`, `color-focus`, `color-loader`, `color-background`, `color-surface`, `color-border`, `color-text-primary`, `color-text-secondary`, `color-danger`, `color-success`, `radius-medium`, `space-small`, `space-medium`, `space-large`, `typography-brand`.

Dark theme: `class="blockkit-dark-theme"`.

Slots: `checkout-complete` and `checkout-error` on the checkout, `portal-error` on the portal, replace those screens.

## API contract

The elements call these endpoints with `Authorization: Bearer <client token>`, through `createClient` in `src/api.ts`. **They don't exist in the backend yet**; this is the contract it should serve. Types are in `src/types.ts`.

| Call                                              | Returns                                                       |
| ------------------------------------------------- | ------------------------------------------------------------- |
| `GET /v1/checkout/session`                        | `CheckoutSession`                                             |
| `POST /v1/checkout/payment` `{ paymentMethodId }` | `PayResult`: succeeded, requires_action + `redirectUrl`, failed |
| `GET /v1/portal/session`                          | `PortalSession`                                               |
| `POST /v1/portal/subscriptions/:id/cancel`        | the updated `Subscription`                                    |

Errors are `{ error: { code, message, diagnosticsId? } }` with a non-2xx status.

## Development

```sh
npm run dev        # demo page with a mocked API
npm run build      # dist/index.js (Lit external), dist/blockkit.js (standalone), .d.ts
npm run typecheck
npm run biome:lint
```
