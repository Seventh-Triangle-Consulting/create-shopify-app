// One page of products. Next page: first + after. Previous page: last + before.
export const GET_PRODUCTS = `query Products($first: Int, $after: String, $last: Int, $before: String) {
  products(first: $first, after: $after, last: $last, before: $before) {
    edges {
      node {
        id
        title
        handle
        status
      }
    }
    pageInfo {
      hasNextPage
      hasPreviousPage
      startCursor
      endCursor
    }
  }
}
`;
