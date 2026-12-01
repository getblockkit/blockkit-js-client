/* eslint-disable */
import type { DocumentTypeDecoration } from '@graphql-typed-document-node/core';
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** Input for applying a coupon to a cart. */
export type ApplyCartCouponInput = {
  /** ID of the checkout session (the cart) to apply the coupon to. */
  checkoutSessionId: string | number;
  /** The coupon's code, as the player typed it; matched ignoring case. */
  code: string;
};

/** Input for changing the quantity of a cart's line. */
export type ChangeCartLineQuantityInput = {
  /** How many units to add or take off, 1-99 (default 1). */
  by?: number | null | undefined;
  /** ID of the checkout session (the cart) the line is in. */
  checkoutSessionId: string | number;
  /** ID of the line's price. */
  priceId: string | number;
};

/** One line of the cart to check out. */
export type CheckoutLineInput = {
  /** ID of one of the shop's prices. Each price can appear once. */
  priceId: string | number;
  /** Number of units, 1-99 (default 1). */
  quantity?: number | null | undefined;
};

/** Input for creating a cart from a player's browser. */
export type CreateCartInput = {
  /** The cart: 1-99 lines, every price in the same currency. */
  lines: Array<CheckoutLineInput>;
  /**
   * Absolute `https` URL (or `http` on a loopback host) the player is sent to after 3-D Secure: the page the
   * checkout is on.
   */
  redirectUrl: string;
  /** ID of the shop whose prices the cart holds. */
  shopId: string | number;
};

/** Input for adding a price to a cart. */
export type CreateCartLineInput = {
  /** ID of the checkout session (the cart) to add to. */
  checkoutSessionId: string | number;
  /** ID of one of the shop's prices, in the cart's currency. */
  priceId: string | number;
  /** Number of units to add, 1-99 (default 1). */
  quantity?: number | null | undefined;
};

/** Input for paying a checkout session. */
export type CreatePaymentInput = {
  /** `id` of the checkout session to pay. */
  checkoutSessionId: string | number;
  /** Card token from Mollie Components, created in the player's browser. */
  token: string;
};

/** A currency BlockKit supports, as an ISO 4217 code. */
export enum Currency {
  /** Euro. */
  Eur = 'EUR',
  /** Pound sterling. */
  Gbp = 'GBP',
  /** United States dollar. */
  Usd = 'USD'
}

/** Input for deleting a cart. */
export type DeleteCartInput = {
  /** ID of the checkout session (the cart) to delete. */
  checkoutSessionId: string | number;
};

/** Input for removing a line from a cart. */
export type DeleteCartLineInput = {
  /** ID of the checkout session (the cart) the line is in. */
  checkoutSessionId: string | number;
  /** ID of the line's price. */
  priceId: string | number;
};

/** A way players pay, from Mollie's payment methods. */
export enum PaymentMethod {
  /** Apple Pay. */
  ApplePay = 'APPLE_PAY',
  /** BANCOMAT Pay, for Italian mobile payments. */
  BancomatPay = 'BANCOMAT_PAY',
  /** Bancontact, for Belgian cards. */
  Bancontact = 'BANCONTACT',
  /** Belfius Pay Button, for Belfius bank accounts in Belgium. */
  Belfius = 'BELFIUS',
  /** Bizum, for Spanish mobile payments. */
  Bizum = 'BIZUM',
  /** BLIK, for Polish mobile banking. */
  Blik = 'BLIK',
  /** Cartes Bancaires, the French card network. */
  CartesBancaires = 'CARTES_BANCAIRES',
  /** EPS, for Austrian bank accounts. */
  Eps = 'EPS',
  /** Google Pay. */
  GooglePay = 'GOOGLE_PAY',
  /** iDEAL, for Dutch bank accounts. */
  Ideal = 'IDEAL',
  /** KBC/CBC Payment Button, for KBC and CBC bank accounts in Belgium. */
  Kbc = 'KBC',
  /** Mastercard credit and debit cards. */
  Mastercard = 'MASTERCARD',
  /** MB WAY, for Portuguese mobile payments. */
  MbWay = 'MB_WAY',
  /** MobilePay, for Danish and Finnish mobile payments. */
  Mobilepay = 'MOBILEPAY',
  /** MyBank, for Italian bank accounts. */
  Mybank = 'MYBANK',
  /** Pay by Bank, straight from a bank account. */
  PayByBank = 'PAY_BY_BANK',
  /** Przelewy24, for Polish bank accounts. */
  Przelewy24 = 'PRZELEWY24',
  /** Satispay, for Italian mobile payments. */
  Satispay = 'SATISPAY',
  /** Swish, for Swedish mobile payments. */
  Swish = 'SWISH',
  /** Trustly, straight from a bank account. */
  Trustly = 'TRUSTLY',
  /** TWINT, for Swiss mobile payments. */
  Twint = 'TWINT',
  /** Vipps, for Norwegian mobile payments. */
  Vipps = 'VIPPS',
  /** Visa credit and debit cards. */
  Visa = 'VISA',
  /** Wero, the European mobile wallet. */
  Wero = 'WERO'
}

/** An account provider players can sign in with before they pay. */
export enum PlayerSignInProvider {
  /** A Discord account. */
  Discord = 'DISCORD',
  /** The Microsoft account that owns the player's copy of Minecraft. */
  Microsoft = 'MICROSOFT',
  /**
   * A Steam account. Steam signs players in with OpenID 2.0, so there is no OAuth app: the method
   * takes only the shop's Steam Web API key, which reads the player's profile.
   */
  Steam = 'STEAM',
  /** A Twitch account. */
  Twitch = 'TWITCH'
}

/** Input for taking the coupon off a cart. */
export type RemoveCartCouponInput = {
  /** ID of the checkout session (the cart) to take the coupon off. */
  checkoutSessionId: string | number;
};

/** Where a transaction stands. */
export enum TransactionStatus {
  /** The provider rejected it or it failed. */
  Failed = 'FAILED',
  /** The money moved. */
  Ok = 'OK',
  /** The provider has it and the money hasn't settled. */
  Processing = 'PROCESSING'
}

export type ApplyCartCouponMutationVariables = Exact<{
  input: ApplyCartCouponInput;
}>;


export type ApplyCartCouponMutation = { applyCartCoupon: { id: string, amount: number, subtotalAmount: number, discountAmount: number, currency: Currency, expiresAt: string, signInProviders: Array<PlayerSignInProvider>, coupon: { code: string, minBasketAmount: number | null } | null, lines: Array<{ priceId: string, productLabel: string, variantLabel: string, thumbnailUrl: string | null, quantity: number, amount: number }>, paymentMethods: { visa: { enabled: boolean }, mastercard: { enabled: boolean }, cartesBancaires: { enabled: boolean } }, mollie: { profileId: string | null, testmode: boolean }, player: { id: string, provider: PlayerSignInProvider, references: Array<string> } | null } };

export type CheckoutSessionFieldsFragment = { id: string, amount: number, subtotalAmount: number, discountAmount: number, currency: Currency, expiresAt: string, signInProviders: Array<PlayerSignInProvider>, coupon: { code: string, minBasketAmount: number | null } | null, lines: Array<{ priceId: string, productLabel: string, variantLabel: string, thumbnailUrl: string | null, quantity: number, amount: number }>, paymentMethods: { visa: { enabled: boolean }, mastercard: { enabled: boolean }, cartesBancaires: { enabled: boolean } }, mollie: { profileId: string | null, testmode: boolean }, player: { id: string, provider: PlayerSignInProvider, references: Array<string> } | null };

export type CreateCartLineMutationVariables = Exact<{
  input: CreateCartLineInput;
}>;


export type CreateCartLineMutation = { createCartLine: { id: string, amount: number, subtotalAmount: number, discountAmount: number, currency: Currency, expiresAt: string, signInProviders: Array<PlayerSignInProvider>, coupon: { code: string, minBasketAmount: number | null } | null, lines: Array<{ priceId: string, productLabel: string, variantLabel: string, thumbnailUrl: string | null, quantity: number, amount: number }>, paymentMethods: { visa: { enabled: boolean }, mastercard: { enabled: boolean }, cartesBancaires: { enabled: boolean } }, mollie: { profileId: string | null, testmode: boolean }, player: { id: string, provider: PlayerSignInProvider, references: Array<string> } | null } };

export type CreateCartMutationVariables = Exact<{
  input: CreateCartInput;
}>;


export type CreateCartMutation = { createCart: { id: string, amount: number, subtotalAmount: number, discountAmount: number, currency: Currency, expiresAt: string, signInProviders: Array<PlayerSignInProvider>, coupon: { code: string, minBasketAmount: number | null } | null, lines: Array<{ priceId: string, productLabel: string, variantLabel: string, thumbnailUrl: string | null, quantity: number, amount: number }>, paymentMethods: { visa: { enabled: boolean }, mastercard: { enabled: boolean }, cartesBancaires: { enabled: boolean } }, mollie: { profileId: string | null, testmode: boolean }, player: { id: string, provider: PlayerSignInProvider, references: Array<string> } | null } };

export type CreatePaymentMutationVariables = Exact<{
  input: CreatePaymentInput;
}>;


export type CreatePaymentMutation = { createPayment: { transactionId: string, redirectUrl: string | null } };

export type DecreaseCartLineQuantityMutationVariables = Exact<{
  input: ChangeCartLineQuantityInput;
}>;


export type DecreaseCartLineQuantityMutation = { decreaseCartLineQuantity: { id: string, amount: number, subtotalAmount: number, discountAmount: number, currency: Currency, expiresAt: string, signInProviders: Array<PlayerSignInProvider>, coupon: { code: string, minBasketAmount: number | null } | null, lines: Array<{ priceId: string, productLabel: string, variantLabel: string, thumbnailUrl: string | null, quantity: number, amount: number }>, paymentMethods: { visa: { enabled: boolean }, mastercard: { enabled: boolean }, cartesBancaires: { enabled: boolean } }, mollie: { profileId: string | null, testmode: boolean }, player: { id: string, provider: PlayerSignInProvider, references: Array<string> } | null } };

export type DeleteCartLineMutationVariables = Exact<{
  input: DeleteCartLineInput;
}>;


export type DeleteCartLineMutation = { deleteCartLine: { id: string, amount: number, subtotalAmount: number, discountAmount: number, currency: Currency, expiresAt: string, signInProviders: Array<PlayerSignInProvider>, coupon: { code: string, minBasketAmount: number | null } | null, lines: Array<{ priceId: string, productLabel: string, variantLabel: string, thumbnailUrl: string | null, quantity: number, amount: number }>, paymentMethods: { visa: { enabled: boolean }, mastercard: { enabled: boolean }, cartesBancaires: { enabled: boolean } }, mollie: { profileId: string | null, testmode: boolean }, player: { id: string, provider: PlayerSignInProvider, references: Array<string> } | null } };

export type DeleteCartMutationVariables = Exact<{
  input: DeleteCartInput;
}>;


export type DeleteCartMutation = { deleteCart: boolean };

export type GetCheckoutSessionQueryVariables = Exact<{
  id: string | number;
}>;


export type GetCheckoutSessionQuery = { checkoutSession: { id: string, amount: number, subtotalAmount: number, discountAmount: number, currency: Currency, expiresAt: string, signInProviders: Array<PlayerSignInProvider>, coupon: { code: string, minBasketAmount: number | null } | null, lines: Array<{ priceId: string, productLabel: string, variantLabel: string, thumbnailUrl: string | null, quantity: number, amount: number }>, paymentMethods: { visa: { enabled: boolean }, mastercard: { enabled: boolean }, cartesBancaires: { enabled: boolean } }, mollie: { profileId: string | null, testmode: boolean }, player: { id: string, provider: PlayerSignInProvider, references: Array<string> } | null } | null };

export type GetTransactionQueryVariables = Exact<{
  id: string | number;
}>;


export type GetTransactionQuery = { transaction: { id: string, status: TransactionStatus, amount: number, currency: Currency, paymentMethod: PaymentMethod | null } | null };

export type IncreaseCartLineQuantityMutationVariables = Exact<{
  input: ChangeCartLineQuantityInput;
}>;


export type IncreaseCartLineQuantityMutation = { increaseCartLineQuantity: { id: string, amount: number, subtotalAmount: number, discountAmount: number, currency: Currency, expiresAt: string, signInProviders: Array<PlayerSignInProvider>, coupon: { code: string, minBasketAmount: number | null } | null, lines: Array<{ priceId: string, productLabel: string, variantLabel: string, thumbnailUrl: string | null, quantity: number, amount: number }>, paymentMethods: { visa: { enabled: boolean }, mastercard: { enabled: boolean }, cartesBancaires: { enabled: boolean } }, mollie: { profileId: string | null, testmode: boolean }, player: { id: string, provider: PlayerSignInProvider, references: Array<string> } | null } };

export type RemoveCartCouponMutationVariables = Exact<{
  input: RemoveCartCouponInput;
}>;


export type RemoveCartCouponMutation = { removeCartCoupon: { id: string, amount: number, subtotalAmount: number, discountAmount: number, currency: Currency, expiresAt: string, signInProviders: Array<PlayerSignInProvider>, coupon: { code: string, minBasketAmount: number | null } | null, lines: Array<{ priceId: string, productLabel: string, variantLabel: string, thumbnailUrl: string | null, quantity: number, amount: number }>, paymentMethods: { visa: { enabled: boolean }, mastercard: { enabled: boolean }, cartesBancaires: { enabled: boolean } }, mollie: { profileId: string | null, testmode: boolean }, player: { id: string, provider: PlayerSignInProvider, references: Array<string> } | null } };

export class TypedDocumentString<TResult, TVariables>
  extends String
  implements DocumentTypeDecoration<TResult, TVariables>
{
  __apiType?: NonNullable<DocumentTypeDecoration<TResult, TVariables>['__apiType']>;
  private value: string;
  public __meta__?: Record<string, any> | undefined;

  constructor(value: string, __meta__?: Record<string, any> | undefined) {
    super(value);
    this.value = value;
    this.__meta__ = __meta__;
  }

  override toString(): string & DocumentTypeDecoration<TResult, TVariables> {
    return this.value;
  }
}
export const CheckoutSessionFieldsFragmentDoc = new TypedDocumentString(`
    fragment CheckoutSessionFields on CheckoutSession {
  id
  amount
  subtotalAmount
  discountAmount
  coupon {
    code
    minBasketAmount
  }
  currency
  expiresAt
  lines {
    priceId
    productLabel
    variantLabel
    thumbnailUrl
    quantity
    amount
  }
  signInProviders
  paymentMethods {
    visa {
      enabled
    }
    mastercard {
      enabled
    }
    cartesBancaires {
      enabled
    }
  }
  mollie {
    profileId
    testmode
  }
  player {
    id
    provider
    references
  }
}
    `, {"fragmentName":"CheckoutSessionFields"}) as unknown as TypedDocumentString<CheckoutSessionFieldsFragment, unknown>;
export const ApplyCartCouponDocument = new TypedDocumentString(`
    mutation ApplyCartCoupon($input: ApplyCartCouponInput!) {
  applyCartCoupon(input: $input) {
    ...CheckoutSessionFields
  }
}
    fragment CheckoutSessionFields on CheckoutSession {
  id
  amount
  subtotalAmount
  discountAmount
  coupon {
    code
    minBasketAmount
  }
  currency
  expiresAt
  lines {
    priceId
    productLabel
    variantLabel
    thumbnailUrl
    quantity
    amount
  }
  signInProviders
  paymentMethods {
    visa {
      enabled
    }
    mastercard {
      enabled
    }
    cartesBancaires {
      enabled
    }
  }
  mollie {
    profileId
    testmode
  }
  player {
    id
    provider
    references
  }
}`) as unknown as TypedDocumentString<ApplyCartCouponMutation, ApplyCartCouponMutationVariables>;
export const CreateCartLineDocument = new TypedDocumentString(`
    mutation CreateCartLine($input: CreateCartLineInput!) {
  createCartLine(input: $input) {
    ...CheckoutSessionFields
  }
}
    fragment CheckoutSessionFields on CheckoutSession {
  id
  amount
  subtotalAmount
  discountAmount
  coupon {
    code
    minBasketAmount
  }
  currency
  expiresAt
  lines {
    priceId
    productLabel
    variantLabel
    thumbnailUrl
    quantity
    amount
  }
  signInProviders
  paymentMethods {
    visa {
      enabled
    }
    mastercard {
      enabled
    }
    cartesBancaires {
      enabled
    }
  }
  mollie {
    profileId
    testmode
  }
  player {
    id
    provider
    references
  }
}`) as unknown as TypedDocumentString<CreateCartLineMutation, CreateCartLineMutationVariables>;
export const CreateCartDocument = new TypedDocumentString(`
    mutation CreateCart($input: CreateCartInput!) {
  createCart(input: $input) {
    ...CheckoutSessionFields
  }
}
    fragment CheckoutSessionFields on CheckoutSession {
  id
  amount
  subtotalAmount
  discountAmount
  coupon {
    code
    minBasketAmount
  }
  currency
  expiresAt
  lines {
    priceId
    productLabel
    variantLabel
    thumbnailUrl
    quantity
    amount
  }
  signInProviders
  paymentMethods {
    visa {
      enabled
    }
    mastercard {
      enabled
    }
    cartesBancaires {
      enabled
    }
  }
  mollie {
    profileId
    testmode
  }
  player {
    id
    provider
    references
  }
}`) as unknown as TypedDocumentString<CreateCartMutation, CreateCartMutationVariables>;
export const CreatePaymentDocument = new TypedDocumentString(`
    mutation CreatePayment($input: CreatePaymentInput!) {
  createPayment(input: $input) {
    transactionId
    redirectUrl
  }
}
    `) as unknown as TypedDocumentString<CreatePaymentMutation, CreatePaymentMutationVariables>;
export const DecreaseCartLineQuantityDocument = new TypedDocumentString(`
    mutation DecreaseCartLineQuantity($input: ChangeCartLineQuantityInput!) {
  decreaseCartLineQuantity(input: $input) {
    ...CheckoutSessionFields
  }
}
    fragment CheckoutSessionFields on CheckoutSession {
  id
  amount
  subtotalAmount
  discountAmount
  coupon {
    code
    minBasketAmount
  }
  currency
  expiresAt
  lines {
    priceId
    productLabel
    variantLabel
    thumbnailUrl
    quantity
    amount
  }
  signInProviders
  paymentMethods {
    visa {
      enabled
    }
    mastercard {
      enabled
    }
    cartesBancaires {
      enabled
    }
  }
  mollie {
    profileId
    testmode
  }
  player {
    id
    provider
    references
  }
}`) as unknown as TypedDocumentString<DecreaseCartLineQuantityMutation, DecreaseCartLineQuantityMutationVariables>;
export const DeleteCartLineDocument = new TypedDocumentString(`
    mutation DeleteCartLine($input: DeleteCartLineInput!) {
  deleteCartLine(input: $input) {
    ...CheckoutSessionFields
  }
}
    fragment CheckoutSessionFields on CheckoutSession {
  id
  amount
  subtotalAmount
  discountAmount
  coupon {
    code
    minBasketAmount
  }
  currency
  expiresAt
  lines {
    priceId
    productLabel
    variantLabel
    thumbnailUrl
    quantity
    amount
  }
  signInProviders
  paymentMethods {
    visa {
      enabled
    }
    mastercard {
      enabled
    }
    cartesBancaires {
      enabled
    }
  }
  mollie {
    profileId
    testmode
  }
  player {
    id
    provider
    references
  }
}`) as unknown as TypedDocumentString<DeleteCartLineMutation, DeleteCartLineMutationVariables>;
export const DeleteCartDocument = new TypedDocumentString(`
    mutation DeleteCart($input: DeleteCartInput!) {
  deleteCart(input: $input)
}
    `) as unknown as TypedDocumentString<DeleteCartMutation, DeleteCartMutationVariables>;
export const GetCheckoutSessionDocument = new TypedDocumentString(`
    query GetCheckoutSession($id: ID!) {
  checkoutSession(id: $id) {
    ...CheckoutSessionFields
  }
}
    fragment CheckoutSessionFields on CheckoutSession {
  id
  amount
  subtotalAmount
  discountAmount
  coupon {
    code
    minBasketAmount
  }
  currency
  expiresAt
  lines {
    priceId
    productLabel
    variantLabel
    thumbnailUrl
    quantity
    amount
  }
  signInProviders
  paymentMethods {
    visa {
      enabled
    }
    mastercard {
      enabled
    }
    cartesBancaires {
      enabled
    }
  }
  mollie {
    profileId
    testmode
  }
  player {
    id
    provider
    references
  }
}`) as unknown as TypedDocumentString<GetCheckoutSessionQuery, GetCheckoutSessionQueryVariables>;
export const GetTransactionDocument = new TypedDocumentString(`
    query GetTransaction($id: ID!) {
  transaction(id: $id) {
    id
    status
    amount
    currency
    paymentMethod
  }
}
    `) as unknown as TypedDocumentString<GetTransactionQuery, GetTransactionQueryVariables>;
export const IncreaseCartLineQuantityDocument = new TypedDocumentString(`
    mutation IncreaseCartLineQuantity($input: ChangeCartLineQuantityInput!) {
  increaseCartLineQuantity(input: $input) {
    ...CheckoutSessionFields
  }
}
    fragment CheckoutSessionFields on CheckoutSession {
  id
  amount
  subtotalAmount
  discountAmount
  coupon {
    code
    minBasketAmount
  }
  currency
  expiresAt
  lines {
    priceId
    productLabel
    variantLabel
    thumbnailUrl
    quantity
    amount
  }
  signInProviders
  paymentMethods {
    visa {
      enabled
    }
    mastercard {
      enabled
    }
    cartesBancaires {
      enabled
    }
  }
  mollie {
    profileId
    testmode
  }
  player {
    id
    provider
    references
  }
}`) as unknown as TypedDocumentString<IncreaseCartLineQuantityMutation, IncreaseCartLineQuantityMutationVariables>;
export const RemoveCartCouponDocument = new TypedDocumentString(`
    mutation RemoveCartCoupon($input: RemoveCartCouponInput!) {
  removeCartCoupon(input: $input) {
    ...CheckoutSessionFields
  }
}
    fragment CheckoutSessionFields on CheckoutSession {
  id
  amount
  subtotalAmount
  discountAmount
  coupon {
    code
    minBasketAmount
  }
  currency
  expiresAt
  lines {
    priceId
    productLabel
    variantLabel
    thumbnailUrl
    quantity
    amount
  }
  signInProviders
  paymentMethods {
    visa {
      enabled
    }
    mastercard {
      enabled
    }
    cartesBancaires {
      enabled
    }
  }
  mollie {
    profileId
    testmode
  }
  player {
    id
    provider
    references
  }
}`) as unknown as TypedDocumentString<RemoveCartCouponMutation, RemoveCartCouponMutationVariables>;