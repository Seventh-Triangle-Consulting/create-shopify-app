import { shopifyRequest, throwOnUserErrors } from "../utils/helpers.js";
import { METAFIELD_OWNER_TYPES } from "../utils/constants/shopifyConstants.js";
import { SET_METAFIELDS } from "../utils/mutations/metafieldMutations.js";

export const setMetafieldService = async (
  client,
  { ownerType, ownerId, namespace, key, type, value },
) => {
  const { data } = await shopifyRequest(client, SET_METAFIELDS, {
    metafields: [
      {
        ownerId: `gid://shopify/${METAFIELD_OWNER_TYPES[ownerType]}/${ownerId}`,
        namespace,
        key,
        type,
        // Shopify stores every value as a string: 5 -> "5", ["a"] -> '["a"]'
        value: typeof value === "string" ? value : JSON.stringify(value),
      },
    ],
  });
  throwOnUserErrors("metafieldsSet", data.metafieldsSet.userErrors);
  return data.metafieldsSet.metafields[0];
};
