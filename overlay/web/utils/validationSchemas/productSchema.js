import Joi from "joi";

// after = pageInfo.endCursor (next page), before = pageInfo.startCursor (previous page)
export const getProductsQuery = Joi.object({
  limit: Joi.number().integer().min(1).max(50),
  after: Joi.string(),
  before: Joi.string(),
})
  .oxor("after", "before")
  .messages({ "object.oxor": "use either after or before, not both" });

export const productIdParams = Joi.object({
  id: Joi.string()
    .pattern(/^\d+$/)
    .required()
    .messages({ "string.pattern.base": "id must be a number" }),
});

// required() matters: without it, a request with no body would pass.
export const updateProductBody = Joi.object({
  title: Joi.string().trim().max(255),
  status: Joi.string().valid("ACTIVE", "DRAFT", "ARCHIVED"),
})
  .min(1)
  .required()
  .label("body");
