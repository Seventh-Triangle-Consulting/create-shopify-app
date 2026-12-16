import Joi from "joi";

// Shared fields. Each schema below adds its own rules (required, default, ...).
const title = Joi.string().trim().max(255);
const status = Joi.string().valid("ACTIVE", "DRAFT", "ARCHIVED");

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
  title,
  status,
})
  .min(1)
  .required()
  .label("body");

const ignoreCase = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

const productOption = Joi.object({
  name: Joi.string().trim().required(), // "Size"
  values: Joi.array().items(Joi.string().trim()).min(1).unique().required(), // ["S", "M"]
});

const productVariant = Joi.object({
  // pattern: the keys aren't known in advance, e.g. { Size: "S", Color: "Red" }
  options: Joi.object().pattern(Joi.string(), Joi.string().trim()).min(1).required(),

  price: Joi.number().min(0).precision(2).required(), // "19.99" becomes 19.99
  // ref: compare with another field
  compareAtPrice: Joi.number().precision(2).greater(Joi.ref("price")).messages({
    "number.greater": "compareAtPrice must be higher than price",
  }),

  sku: Joi.string().trim().empty(""), // empty: treat "" as not sent

  requiresShipping: Joi.boolean().default(true),
  // when: the rules depend on another field
  weight: Joi.object({
    value: Joi.number().positive().required(),
    unit: Joi.string().valid("GRAMS", "KILOGRAMS", "OUNCES", "POUNDS").default("KILOGRAMS"),
  }).when("requiresShipping", {
    is: true,
    then: Joi.required(),
    otherwise: Joi.forbidden(),
  }),
});

// custom: a check across fields that Joi has no rule for. On an object it only runs
// once every field is valid, so options and variants are safe to read here.
// Return the value, otherwise Joi replaces it with undefined.
const checkVariants = (body, helpers) => {
  const seen = new Set();

  for (const [index, variant] of body.variants.entries()) {
    const matches =
      Object.keys(variant.options).length === body.options.length &&
      body.options.every(({ name, values }) => values.includes(variant.options[name]));
    if (!matches) return helpers.error("variant.options", { index });

    const key = JSON.stringify(body.options.map(({ name }) => variant.options[name]));
    if (seen.has(key)) return helpers.error("variant.duplicate", { index });
    seen.add(key);
  }

  return body;
};

export const createProductBody = Joi.object({
  title: title.required(),
  status: status.default("DRAFT"),
  description: Joi.string().allow(""),

  // Changes the value before checking it: " Summer Shirt! " -> "summer-shirt"
  handle: Joi.string()
    .trim()
    .lowercase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .messages({ "string.empty": "handle needs at least one letter or number" }),

  // single: "sale" is accepted as ["sale"]
  tags: Joi.array().items(Joi.string().trim()).single().unique(ignoreCase),

  // or: at least one of these fields
  seo: Joi.object({
    title: Joi.string().trim(),
    description: Joi.string().trim(),
  }).or("title", "description"),

  // alternatives: an image is either a URL or { url, alt }
  images: Joi.array()
    .items(
      Joi.alternatives().try(
        Joi.string().uri({ scheme: "https" }),
        Joi.object({
          url: Joi.string().uri({ scheme: "https" }).required(),
          alt: Joi.string().trim(),
        }),
      ),
    )
    .max(10),

  options: Joi.array()
    .items(productOption)
    .min(1)
    .max(3)
    .unique((a, b) => ignoreCase(a.name, b.name))
    .required()
    .messages({ "array.unique": "option names must be different" }),

  variants: Joi.array().items(productVariant).min(1).max(100).required(),
})
  .custom(checkVariants)
  .messages({
    "variant.options": "variants[{{#index}}] must have one valid value for every option",
    "variant.duplicate": "variants[{{#index}}] has the same options as another variant",
  })
  .required()
  .label("body");
