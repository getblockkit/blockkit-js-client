/* eslint-disable */
import type { DocumentTypeDecoration } from '@graphql-typed-document-node/core';
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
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

/** Where a transaction stands. */
export enum TransactionStatus {
  /** The provider rejected it or it failed. */
  Failed = 'FAILED',
  /** The money moved. */
  Ok = 'OK',
  /** The provider has it and the money hasn't settled. */
  Processing = 'PROCESSING'
}

export type CreatePaymentMutationVariables = Exact<{
  input: CreatePaymentInput;
}>;


export type CreatePaymentMutation = { createPayment: { transactionId: string, redirectUrl: string | null } };

export type GetCheckoutSessionQueryVariables = Exact<{
  id: string | number;
}>;


export type GetCheckoutSessionQuery = { checkoutSession: { id: string, amount: number, currency: Currency, expiresAt: string, signInProviders: Array<PlayerSignInProvider>, lines: Array<{ priceId: string, quantity: number, amount: number }>, paymentMethods: { visa: { enabled: boolean }, mastercard: { enabled: boolean }, cartesBancaires: { enabled: boolean } }, mollie: { profileId: string | null, testmode: boolean }, player: { id: string, provider: PlayerSignInProvider, references: Array<string> } | null } | null };

export type GetTransactionQueryVariables = Exact<{
  id: string | number;
}>;


export type GetTransactionQuery = { transaction: { id: string, status: TransactionStatus, amount: number, currency: Currency, paymentMethod: PaymentMethod | null } | null };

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

export const CreatePaymentDocument = new TypedDocumentString(`
    mutation CreatePayment($input: CreatePaymentInput!) {
  createPayment(input: $input) {
    transactionId
    redirectUrl
  }
}
    `) as unknown as TypedDocumentString<CreatePaymentMutation, CreatePaymentMutationVariables>;
export const GetCheckoutSessionDocument = new TypedDocumentString(`
    query GetCheckoutSession($id: ID!) {
  checkoutSession(id: $id) {
    id
    amount
    currency
    expiresAt
    lines {
      priceId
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
}
    `) as unknown as TypedDocumentString<GetCheckoutSessionQuery, GetCheckoutSessionQueryVariables>;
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