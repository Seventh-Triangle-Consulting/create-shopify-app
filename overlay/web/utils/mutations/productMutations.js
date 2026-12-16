// Always request userErrors and pass them to throwOnUserErrors (utils/helpers.js):
// Shopify returns invalid input there, in a successful response.
export const UPDATE_PRODUCT = `mutation UpdateProduct($product: ProductUpdateInput!) {
  productUpdate(product: $product) {
    product {
      id
      title
      handle
      status
    }
    userErrors {
      field
      message
    }
  }
}
`;
