import Joi from "joi";
import { METAFIELD_OWNER_TYPES } from "../constants/shopifyConstants.js";

// Shopify checks the namespace, key, type and value itself and returns any problem
// as userErrors (a 400), so only the shape of the request is checked here.
export const setMetafieldBody = Joi.object({
  ownerType: Joi.string().valid(...Object.keys(METAFIELD_OWNER_TYPES)).required(),
  ownerId: Joi.string()
    .pattern(/^\d+$/)
    .required()
    .messages({ "string.pattern.base": "ownerId must be a number" }),
  namespace: Joi.string().trim().required(), // "custom" for the merchant's own fields
  key: Joi.string().trim().required(),
  // Optional when the metafield has a definition in Shopify admin
  type: Joi.string().trim(),
  // Lists and JSON types can be sent as arrays or objects
  value: Joi.alternatives()
    .try(Joi.string(), Joi.number(), Joi.boolean(), Joi.array(), Joi.object())
    .required(),
})
  .required()
  .label("body");
