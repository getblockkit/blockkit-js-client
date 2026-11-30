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
    "mutation CreatePayment($input: CreatePaymentInput!) {\n  createPayment(input: $input) {\n    transactionId\n    redirectUrl\n  }\n}": typeof types.CreatePaymentDocument,
    "query GetCheckoutSession($id: ID!) {\n  checkoutSession(id: $id) {\n    id\n    amount\n    currency\n    expiresAt\n    lines {\n      priceId\n      quantity\n      amount\n    }\n    signInProviders\n    paymentMethods {\n      visa {\n        enabled\n      }\n      mastercard {\n        enabled\n      }\n      cartesBancaires {\n        enabled\n      }\n    }\n    mollie {\n      profileId\n      testmode\n    }\n    player {\n      id\n      provider\n      references\n    }\n  }\n}": typeof types.GetCheckoutSessionDocument,
    "query GetTransaction($id: ID!) {\n  transaction(id: $id) {\n    id\n    status\n    amount\n    currency\n    paymentMethod\n  }\n}": typeof types.GetTransactionDocument,
};
const documents: Documents = {
    "mutation CreatePayment($input: CreatePaymentInput!) {\n  createPayment(input: $input) {\n    transactionId\n    redirectUrl\n  }\n}": types.CreatePaymentDocument,
    "query GetCheckoutSession($id: ID!) {\n  checkoutSession(id: $id) {\n    id\n    amount\n    currency\n    expiresAt\n    lines {\n      priceId\n      quantity\n      amount\n    }\n    signInProviders\n    paymentMethods {\n      visa {\n        enabled\n      }\n      mastercard {\n        enabled\n      }\n      cartesBancaires {\n        enabled\n      }\n    }\n    mollie {\n      profileId\n      testmode\n    }\n    player {\n      id\n      provider\n      references\n    }\n  }\n}": types.GetCheckoutSessionDocument,
    "query GetTransaction($id: ID!) {\n  transaction(id: $id) {\n    id\n    status\n    amount\n    currency\n    paymentMethod\n  }\n}": types.GetTransactionDocument,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "mutation CreatePayment($input: CreatePaymentInput!) {\n  createPayment(input: $input) {\n    transactionId\n    redirectUrl\n  }\n}"): typeof import('./graphql').CreatePaymentDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "query GetCheckoutSession($id: ID!) {\n  checkoutSession(id: $id) {\n    id\n    amount\n    currency\n    expiresAt\n    lines {\n      priceId\n      quantity\n      amount\n    }\n    signInProviders\n    paymentMethods {\n      visa {\n        enabled\n      }\n      mastercard {\n        enabled\n      }\n      cartesBancaires {\n        enabled\n      }\n    }\n    mollie {\n      profileId\n      testmode\n    }\n    player {\n      id\n      provider\n      references\n    }\n  }\n}"): typeof import('./graphql').GetCheckoutSessionDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "query GetTransaction($id: ID!) {\n  transaction(id: $id) {\n    id\n    status\n    amount\n    currency\n    paymentMethod\n  }\n}"): typeof import('./graphql').GetTransactionDocument;


export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}
