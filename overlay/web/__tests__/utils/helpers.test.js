import { jest } from "@jest/globals";
import { buildProductSetInput, catchAsync, throwOnUserErrors } from "../../utils/helpers.js";

describe("catchAsync", () => {
  test("passes an error from the handler to next()", async () => {
    const error = new Error("boom");
    const next = jest.fn();

    await catchAsync(async () => {
      throw error;
    })({}, {}, next);

    expect(next).toHaveBeenCalledWith(error);
  });

  test("does not call next() when the handler succeeds", async () => {
    const next = jest.fn();

    await catchAsync(async () => "ok")({}, {}, next);

    expect(next).not.toHaveBeenCalled();
  });
});

describe("throwOnUserErrors", () => {
  test("does nothing when there are no errors", () => {
    expect(() => throwOnUserErrors("productSet", [])).not.toThrow();
    expect(() => throwOnUserErrors("productSet", undefined)).not.toThrow();
  });

  test("throws a 400 with the field path joined by dots", () => {
    const userErrors = [
      { field: ["input", "title"], message: "Title can't be blank" },
      { field: null, message: "Something else" },
    ];

    let error;
    try {
      throwOnUserErrors("productSet", userErrors);
    } catch (e) {
      error = e;
    }

    expect(error).toMatchObject({
      statusCode: 400,
      message: "productSet failed",
      errors: [
        { field: "input.title", message: "Title can't be blank" },
        { field: null, message: "Something else" },
      ],
    });
  });
});

describe("buildProductSetInput", () => {
  const body = {
    title: "Shirt",
    status: "DRAFT",
    description: "<p>Soft</p>",
    images: ["https://example.com/a.jpg", { url: "https://example.com/b.jpg", alt: "Back" }],
    options: [{ name: "Size", values: ["S", "M"] }],
    variants: [
      {
        options: { Size: "S" },
        price: 10,
        compareAtPrice: 15,
        sku: "SHIRT-S",
        requiresShipping: true,
        weight: { value: 200, unit: "GRAMS" },
      },
    ],
  };

  test("maps the request body to Shopify's ProductSetInput", () => {
    expect(buildProductSetInput(body)).toEqual({
      title: "Shirt",
      status: "DRAFT",
      descriptionHtml: "<p>Soft</p>",
      files: [
        { originalSource: "https://example.com/a.jpg", contentType: "IMAGE" },
        { originalSource: "https://example.com/b.jpg", alt: "Back", contentType: "IMAGE" },
      ],
      productOptions: [{ name: "Size", values: [{ name: "S" }, { name: "M" }] }],
      variants: [
        {
          optionValues: [{ optionName: "Size", name: "S" }],
          price: 10,
          compareAtPrice: 15,
          sku: "SHIRT-S",
          inventoryItem: {
            requiresShipping: true,
            measurement: { weight: { value: 200, unit: "GRAMS" } },
          },
        },
      ],
    });
  });

  test("leaves out images and weight when they are not sent", () => {
    const { weight, ...variant } = body.variants[0];
    const input = buildProductSetInput({ ...body, images: undefined, variants: [variant] });

    expect(input.files).toBeUndefined();
    expect(input.variants[0].inventoryItem.measurement).toBeUndefined();
  });
});
