# @getblockkit/js-client

BlockKit's embeddable storefront components, as [Lit](https://lit.dev) web components:

- `<blockkit-checkout>` is an overlay that takes a player through paying an order: the order, signing in, choosing how to pay, and the payment's status. Its UI components live in `src/ui`.
- `<blockkit-player-portal>` is where a signed-in player sees what they own and cancels subscriptions.

The checkout is always an overlay. The player portal can be **embedded** in the page or **opened** as a modal.

## Install

The package is published to [GitHub Packages](https://github.com/orgs/getblockkit/packages), not npmjs.com. GitHub's registry needs a token even for public packages, so point the `@getblockkit` scope at it in your `.npmrc`:

```ini
@getblockkit:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

Set `NODE_AUTH_TOKEN` to a GitHub token with `read:packages` (locally, `export NODE_AUTH_TOKEN=$(gh auth token)` after `gh auth refresh -s read:packages`; in CI, a build secret). Then:

```sh
npm install @getblockkit/js-client
```

```ts
import '@getblockkit/js-client' // registers both elements
```

For a page without a bundler, copy `node_modules/@getblockkit/js-client/dist/blockkit.js` (Lit is bundled in) to your own static assets and load it:

```html
<script type="module" src="/blockkit.js"></script>
```

## First payment

1. On your server, create a checkout session with the BlockKit headless API (see [Creating a checkout session](#creating-a-checkout-session)). Hand its `id` to the browser.
2. Put the element on the page and open it:

```html
<blockkit-checkout
	checkout-session-id="0193f6a2-…"
	shop-id="U2hvcDo…"
	mollie-profile-id="pfl_…"
></blockkit-checkout>
<button onclick="document.querySelector('blockkit-checkout').show()">Pay</button>
```

3. Listen for the result:

```js
const checkout = document.querySelector('blockkit-checkout')

checkout.addEventListener('blockkit:payment-success', (event) => {
	const { payment } = event.detail // { transactionId, status, amount, currency, network }
	window.location.href = `/confirmation?transaction=${payment.transactionId}`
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

### The checkout's screens

1. **Your order**: the cart's lines and total, and until when it is reserved.
2. **Sign in**: the player signs in with Microsoft (the account that owns Minecraft). The browser goes to the API's `/players/oauth/<shop>/microsoft/authorize` and comes back to the same page with `?blockkit_checkout=<session id>`; the checkout then reopens by itself on screen 3, or on screen 2 with the `player_sign_in_error` explained. The page must be on the origin of the session's `redirectUrl`.
3. **Payment**: saved cards and wallets (Apple Pay, Google Pay) from the client's `getPaymentMethods`, and a new card through Mollie Components when `mollie-profile-id` is set.
4. **Status**: polls the payment every 2.5 s until it is `OK` or `FAILED`; after 3 minutes it tells the player it is still processing. A payment that needs 3-D Secure sends the player to Mollie first; the transaction is kept in `sessionStorage`, so the checkout reopens on this screen when the player is back on a page with the same `checkout-session-id`.

## Embedded or modal

For the player portal, inline is the default. For a modal, set `presentation="modal"` and open it with `show()` or the `open` attribute:

```html
<blockkit-player-portal id="portal" client-token="…" presentation="modal"></blockkit-player-portal>
<button onclick="document.getElementById('portal').show()">My account</button>
```

`show()`, `close()` and the reflected `open` property work on both elements. A modal loads its session the first time it opens, closes on Esc, the backdrop and the × button, and traps focus (it uses a native `<dialog>`).

## Attributes and properties

| Attribute       | Property       | Notes                                                                 |
| --------------- | -------------- | --------------------------------------------------------------------- |
| `client-token`  | `clientToken`  | Player portal: required unless `client` is set.                       |
| `checkout-session-id` | `checkoutSessionId` | Checkout: the session to pay. Required.                    |
| `shop-id`       | `shopId`       | Checkout: the shop's ID (`shop_…`), for the player sign-in.          |
| `mollie-profile-id` | `mollieProfileId` | Checkout: Mollie profile for new cards; without it there is no new card option. |
| `mollie-testmode` | `mollieTestmode` | Checkout: Mollie Components in test mode.                         |
| `api-url`       | `apiUrl`       | Origin of the API the element talks to, e.g. `https://checkout.example.com`. Defaults to `DEFAULT_CHECKOUT_API_URL` or `DEFAULT_PORTAL_API_URL`, placeholders for now. |
| `presentation`  | `presentation` | Player portal: `inline` (default) or `modal`.                         |
| `open`          | `open`         | Shows the checkout, or a `modal` portal.                              |
| `custom-styles` | `customStyles` | JSON of camelCase design tokens, see Styling.                         |
| –               | `client`       | A `BlockkitClient` that replaces HTTP, for mocks, tests, or routing calls through your server (the `blockkit-shop` repo). |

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

The checkout uses the design system's tokens, set on the element, so override them on it:

```css
blockkit-checkout {
	--blockkit-card: #fffdf7;
	--blockkit-radius: 6px;
	--blockkit-font-sans: 'Inter', sans-serif;
}
```

The player portal reads its own variables (all prefixed `--blockkit-`): `color-brand`, `color-brand-contrast`, `color-focus`, `color-loader`, `color-background`, `color-surface`, `color-border`, `color-text-primary`, `color-text-secondary`, `color-danger`, `color-success`, `radius-medium`, `space-small`, `space-medium`, `space-large`, `typography-brand`.

Either can also take `custom-styles`, with each variable's name in camelCase:

```html
<blockkit-checkout custom-styles='{"blockkitCard":"#fffdf7","blockkitRadius":"6px"}'>
```

Dark theme: `class="blockkit-dark-theme"`.

Slots: `checkout-complete`, `checkout-expired` and `checkout-error` on the checkout, `portal-error` on the portal, replace those screens.

## Creating a checkout session

Your server creates the session with the headless API, authenticated with an access token for your API credentials (the client credentials grant at the OpenAuth API's `/token`, with `provider=api_credentials` and your client ID and secret) and the shop's ID:

```graphql
mutation ($input: CreateCheckoutSessionInput!) {
	createCheckoutSession(input: $input) {
		id
		amount
		currency
		expiresAt
	}
}
```

```sh
curl https://checkout.example.com/graphql \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "X-BlockKit-Shop-Id: $SHOP_ID" \
  -H "Content-Type: application/json" \
  -d '{"query":"…","variables":{"input":{"lines":[{"priceId":"…","quantity":1}],"redirectUrl":"https://shop.example.com/checkout"}}}'
```

The session's `id` is what authorizes paying it, so only give it to that player. It expires after 30 minutes or once paid. Never expose your access token to the browser.

## API contract

Each element talks to its own API, at its own origin. The checkout talks to the GraphQL API at `<api-url>/graphql` with no access token (the checkout session ID authorizes it), through `createClient` in `src/api.ts`. Its operations are in `src/graphql/operations/checkout`, and their types are generated from the backend's schema into `src/graphql/generated`. After a schema change, run `npm run graphql:codegen` (it expects the `blockkit-backend` repo next to this one) and commit the result.

| `BlockkitClient` call | Over HTTP                                                                |
| --------------------- | ------------------------------------------------------------------------ |
| `getCheckoutSession`  | `query checkoutSession(id)`                                              |
| `getPaymentMethods`   | Nothing yet: the API has no saved cards or wallets, so it returns none.  |
| `createPayment`       | `mutation createPayment` with a Mollie card token; other sources throw `payment_method_unsupported`. |
| `getPayment`          | `query transaction(id)`. The API still requires a merchant access token for it, so polling from the browser fails with `UNAUTHENTICATED` until it is made public. |
| `playerSignInUrl`     | `/players/oauth/<shop id>/<provider>/authorize`                           |

Errors throw a `BlockkitError` whose `code` is the API's `extensions.code`, e.g. `UNAUTHENTICATED`, `CHECKOUT_SESSION_NOT_FOUND`, `CHECKOUT_SESSION_USED` or `RATE_LIMITED`.

The portal's calls are not served yet. They stay as the REST contract the player portal API will replace:

| Call                                       | Returns                    |
| ------------------------------------------ | -------------------------- |
| `GET /v1/portal/session`                   | `PortalSession`            |
| `POST /v1/portal/subscriptions/:id/cancel` | the updated `Subscription` |

Types are in `src/types.ts`.

## Demo storefront

The demo storefront, a [Next.js Commerce](https://github.com/vercel/commerce) port that sells a BlockKit shop's catalog and pays with `<blockkit-checkout>`, lives in the `blockkit-shop` repo. See its `.env.example` and `wrangler.jsonc` for settings.

## Development

```sh
npm install        # needs NODE_AUTH_TOKEN for @getblockkit/* packages, see .npmrc
npm run build      # dist/index.js (Lit external), dist/blockkit.js (standalone), .d.ts
npm run typecheck
npm test
npm run graphql:codegen   # after a backend schema change
npm run biome:lint
```

## Releasing

Bump `version` in `package.json`, then publish a GitHub release tagged `v<version>`. The `Publish package` workflow typechecks, tests, builds and runs `npm publish` to GitHub Packages. Releases are the only trigger.

## License

MIT
