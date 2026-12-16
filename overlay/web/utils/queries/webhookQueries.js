// Webhook subscriptions created through the API (not the ones in shopify.app.toml)
export const GET_WEBHOOK_SUBSCRIPTIONS = `query WebhookSubscriptions($first: Int!) {
  webhookSubscriptions(first: $first) {
    edges {
      node {
        id
        topic
        endpoint {
          __typename
          ... on WebhookHttpEndpoint { callbackUrl }
        }
      }
    }
  }
}
`;
