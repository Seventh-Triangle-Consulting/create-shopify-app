// Names of the Shopify custom data this app uses. The entries below are examples:
// replace them with your own. If a definition is also in shopify.app.toml, keep the
// key and type the same in both places.

// Each entry can be spread into a metafieldsSet input:
//   { ownerId, ...PRODUCT_METAFIELDS.BADGE, value }
export const PRODUCT_METAFIELDS = {
  // Created by this app: namespace "$app"
  BADGE: {
    namespace: "$app",
    key: "badge",
    type: "single_line_text_field",
  },
  // Created by the merchant in Shopify admin: namespace is usually "custom"
  MERCHANT_MATERIAL: {
    namespace: "custom",
    key: "material",
    type: "single_line_text_field",
  },
};

export const METAOBJECTS = {
  // Created by this app: type starts with "$app:"
  SIZE_CHART: {
    type: "$app:size_chart",
    fields: { TITLE: "title" },
  },
  // Created by the merchant in Shopify admin: plain type, no "$app:".
  // Needs the read_metaobjects scope (write_metaobjects to change it).
  MERCHANT_STORE_LOCATION: {
    type: "store_location",
    fields: { NAME: "name" },
  },
};
