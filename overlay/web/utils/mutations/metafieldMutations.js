// Creates the metafield, or updates it if the owner already has one with this
// namespace and key. Takes up to 25 metafields in one call.
export const SET_METAFIELDS = `mutation SetMetafields($metafields: [MetafieldsSetInput!]!) {
  metafieldsSet(metafields: $metafields) {
    metafields {
      id
      namespace
      key
      type
      value
    }
    userErrors {
      field
      message
    }
  }
}
`;
