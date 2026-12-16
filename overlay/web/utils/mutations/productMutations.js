// Always request userErrors and pass them to throwOnUserErrors (utils/helpers.js):
// Shopify returns invalid input there, in a successful response.
export const CREATE_PRODUCT = `mutation CreateProduct($input: ProductSetInput!) {
  productSet(input: $input, synchronous: true) {
    product {
      id
      title
      handle
      status
      variants(first: 100) {
        nodes {
          id
          title
          price
          sku
        }
      }
    }
    userErrors {
      field
      message
    }
  }
}
`;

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
