/* eslint-disable */
import * as types from './graphql';



/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "mutation ApplyCartCoupon($input: ApplyCartCouponInput!) {\n  applyCartCoupon(input: $input) {\n    ...CheckoutSessionFields\n  }\n}": typeof types.ApplyCartCouponDocument,
    "fragment CheckoutSessionFields on CheckoutSession {\n  id\n  amount\n  subtotalAmount\n  discountAmount\n  coupon {\n    code\n    minBasketAmount\n  }\n  currency\n  expiresAt\n  lines {\n    priceId\n    productLabel\n    variantLabel\n    thumbnailUrl\n    quantity\n    amount\n  }\n  signInProviders\n  paymentMethods {\n    visa {\n      enabled\n    }\n    mastercard {\n      enabled\n    }\n    cartesBancaires {\n      enabled\n    }\n  }\n  mollie {\n    profileId\n    testmode\n  }\n  player {\n    id\n    provider\n    references\n  }\n}": typeof types.CheckoutSessionFieldsFragmentDoc,
    "mutation CreateCartLine($input: CreateCartLineInput!) {\n  createCartLine(input: $input) {\n    ...CheckoutSessionFields\n  }\n}": typeof types.CreateCartLineDocument,
    "mutation CreateCart($input: CreateCartInput!) {\n  createCart(input: $input) {\n    ...CheckoutSessionFields\n  }\n}": typeof types.CreateCartDocument,
    "mutation CreatePayment($input: CreatePaymentInput!) {\n  createPayment(input: $input) {\n    transactionId\n    redirectUrl\n  }\n}": typeof types.CreatePaymentDocument,
    "mutation DecreaseCartLineQuantity($input: ChangeCartLineQuantityInput!) {\n  decreaseCartLineQuantity(input: $input) {\n    ...CheckoutSessionFields\n  }\n}": typeof types.DecreaseCartLineQuantityDocument,
    "mutation DeleteCartLine($input: DeleteCartLineInput!) {\n  deleteCartLine(input: $input) {\n    ...CheckoutSessionFields\n  }\n}": typeof types.DeleteCartLineDocument,
    "mutation DeleteCart($input: DeleteCartInput!) {\n  deleteCart(input: $input)\n}": typeof types.DeleteCartDocument,
    "query GetCheckoutSession($id: ID!) {\n  checkoutSession(id: $id) {\n    ...CheckoutSessionFields\n  }\n}": typeof types.GetCheckoutSessionDocument,
    "query GetTransaction($id: ID!) {\n  transaction(id: $id) {\n    id\n    status\n    amount\n    currency\n    paymentMethod\n  }\n}": typeof types.GetTransactionDocument,
    "mutation IncreaseCartLineQuantity($input: ChangeCartLineQuantityInput!) {\n  increaseCartLineQuantity(input: $input) {\n    ...CheckoutSessionFields\n  }\n}": typeof types.IncreaseCartLineQuantityDocument,
    "mutation RemoveCartCoupon($input: RemoveCartCouponInput!) {\n  removeCartCoupon(input: $input) {\n    ...CheckoutSessionFields\n  }\n}": typeof types.RemoveCartCouponDocument,
};
const documents: Documents = {
    "mutation ApplyCartCoupon($input: ApplyCartCouponInput!) {\n  applyCartCoupon(input: $input) {\n    ...CheckoutSessionFields\n  }\n}": types.ApplyCartCouponDocument,
    "fragment CheckoutSessionFields on CheckoutSession {\n  id\n  amount\n  subtotalAmount\n  discountAmount\n  coupon {\n    code\n    minBasketAmount\n  }\n  currency\n  expiresAt\n  lines {\n    priceId\n    productLabel\n    variantLabel\n    thumbnailUrl\n    quantity\n    amount\n  }\n  signInProviders\n  paymentMethods {\n    visa {\n      enabled\n    }\n    mastercard {\n      enabled\n    }\n    cartesBancaires {\n      enabled\n    }\n  }\n  mollie {\n    profileId\n    testmode\n  }\n  player {\n    id\n    provider\n    references\n  }\n}": types.CheckoutSessionFieldsFragmentDoc,
    "mutation CreateCartLine($input: CreateCartLineInput!) {\n  createCartLine(input: $input) {\n    ...CheckoutSessionFields\n  }\n}": types.CreateCartLineDocument,
    "mutation CreateCart($input: CreateCartInput!) {\n  createCart(input: $input) {\n    ...CheckoutSessionFields\n  }\n}": types.CreateCartDocument,
    "mutation CreatePayment($input: CreatePaymentInput!) {\n  createPayment(input: $input) {\n    transactionId\n    redirectUrl\n  }\n}": types.CreatePaymentDocument,
    "mutation DecreaseCartLineQuantity($input: ChangeCartLineQuantityInput!) {\n  decreaseCartLineQuantity(input: $input) {\n    ...CheckoutSessionFields\n  }\n}": types.DecreaseCartLineQuantityDocument,
    "mutation DeleteCartLine($input: DeleteCartLineInput!) {\n  deleteCartLine(input: $input) {\n    ...CheckoutSessionFields\n  }\n}": types.DeleteCartLineDocument,
    "mutation DeleteCart($input: DeleteCartInput!) {\n  deleteCart(input: $input)\n}": types.DeleteCartDocument,
    "query GetCheckoutSession($id: ID!) {\n  checkoutSession(id: $id) {\n    ...CheckoutSessionFields\n  }\n}": types.GetCheckoutSessionDocument,
    "query GetTransaction($id: ID!) {\n  transaction(id: $id) {\n    id\n    status\n    amount\n    currency\n    paymentMethod\n  }\n}": types.GetTransactionDocument,
    "mutation IncreaseCartLineQuantity($input: ChangeCartLineQuantityInput!) {\n  increaseCartLineQuantity(input: $input) {\n    ...CheckoutSessionFields\n  }\n}": types.IncreaseCartLineQuantityDocument,
    "mutation RemoveCartCoupon($input: RemoveCartCouponInput!) {\n  removeCartCoupon(input: $input) {\n    ...CheckoutSessionFields\n  }\n}": types.RemoveCartCouponDocument,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "mutation ApplyCartCoupon($input: ApplyCartCouponInput!) {\n  applyCartCoupon(input: $input) {\n    ...CheckoutSessionFields\n  }\n}"): typeof import('./graphql').ApplyCartCouponDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "fragment CheckoutSessionFields on CheckoutSession {\n  id\n  amount\n  subtotalAmount\n  discountAmount\n  coupon {\n    code\n    minBasketAmount\n  }\n  currency\n  expiresAt\n  lines {\n    priceId\n    productLabel\n    variantLabel\n    thumbnailUrl\n    quantity\n    amount\n  }\n  signInProviders\n  paymentMethods {\n    visa {\n      enabled\n    }\n    mastercard {\n      enabled\n    }\n    cartesBancaires {\n      enabled\n    }\n  }\n  mollie {\n    profileId\n    testmode\n  }\n  player {\n    id\n    provider\n    references\n  }\n}"): typeof import('./graphql').CheckoutSessionFieldsFragmentDoc;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "mutation CreateCartLine($input: CreateCartLineInput!) {\n  createCartLine(input: $input) {\n    ...CheckoutSessionFields\n  }\n}"): typeof import('./graphql').CreateCartLineDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "mutation CreateCart($input: CreateCartInput!) {\n  createCart(input: $input) {\n    ...CheckoutSessionFields\n  }\n}"): typeof import('./graphql').CreateCartDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "mutation CreatePayment($input: CreatePaymentInput!) {\n  createPayment(input: $input) {\n    transactionId\n    redirectUrl\n  }\n}"): typeof import('./graphql').CreatePaymentDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "mutation DecreaseCartLineQuantity($input: ChangeCartLineQuantityInput!) {\n  decreaseCartLineQuantity(input: $input) {\n    ...CheckoutSessionFields\n  }\n}"): typeof import('./graphql').DecreaseCartLineQuantityDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "mutation DeleteCartLine($input: DeleteCartLineInput!) {\n  deleteCartLine(input: $input) {\n    ...CheckoutSessionFields\n  }\n}"): typeof import('./graphql').DeleteCartLineDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "mutation DeleteCart($input: DeleteCartInput!) {\n  deleteCart(input: $input)\n}"): typeof import('./graphql').DeleteCartDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "query GetCheckoutSession($id: ID!) {\n  checkoutSession(id: $id) {\n    ...CheckoutSessionFields\n  }\n}"): typeof import('./graphql').GetCheckoutSessionDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "query GetTransaction($id: ID!) {\n  transaction(id: $id) {\n    id\n    status\n    amount\n    currency\n    paymentMethod\n  }\n}"): typeof import('./graphql').GetTransactionDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "mutation IncreaseCartLineQuantity($input: ChangeCartLineQuantityInput!) {\n  increaseCartLineQuantity(input: $input) {\n    ...CheckoutSessionFields\n  }\n}"): typeof import('./graphql').IncreaseCartLineQuantityDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "mutation RemoveCartCoupon($input: RemoveCartCouponInput!) {\n  removeCartCoupon(input: $input) {\n    ...CheckoutSessionFields\n  }\n}"): typeof import('./graphql').RemoveCartCouponDocument;


export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}
