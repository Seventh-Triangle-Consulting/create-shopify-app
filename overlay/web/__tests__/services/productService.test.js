import { jest } from "@jest/globals";
import {
  createProductService,
  getProductsService,
  updateProductService,
} from "../../services/productService.js";

// A fake Shopify client, so the test needs no store, token or network.
const request = jest.fn();
const client = { request };

describe("getProductsService", () => {
  const product = { id: "gid://shopify/Product/1", title: "Shirt" };
  const pageInfo = { hasNextPage: true, hasPreviousPage: false, startCursor: "a", endCursor: "b" };
  const response = { data: { products: { edges: [{ node: product }], pageInfo } } };

  test("returns the products as a plain list, with pageInfo", async () => {
    request.mockResolvedValue(response);

    const result = await getProductsService(client, { limit: 5 });

    expect(result).toEqual({ products: [product], pageInfo });
    expect(request).toHaveBeenCalledWith(expect.any(String), { first: 5 });
  });

  test("uses first/after for the next page and last/before for the previous one", async () => {
    request.mockResolvedValue(response);

    await getProductsService(client, { limit: 5, after: "b" });
    await getProductsService(client, { limit: 5, before: "a" });

    expect(request).toHaveBeenNthCalledWith(1, expect.any(String), { first: 5, after: "b" });
    expect(request).toHaveBeenNthCalledWith(2, expect.any(String), { last: 5, before: "a" });
  });

  test("turns a Shopify GraphQL error into a 502", async () => {
    request.mockRejectedValue({
      body: { errors: { graphQLErrors: [{ message: "Field 'x' doesn't exist" }] } },
    });

    await expect(getProductsService(client, { limit: 5 })).rejects.toMatchObject({
      statusCode: 502,
      message: "Field 'x' doesn't exist",
    });
  });
});

describe("createProductService", () => {
  const body = {
    title: "Shirt",
    options: [{ name: "Size", values: ["S"] }],
    variants: [{ options: { Size: "S" }, price: 10 }],
  };

  test("sends the product as input, and returns it with variants as a plain list", async () => {
    const product = { id: "gid://shopify/Product/1", title: "Shirt" };
    const variant = { id: "gid://shopify/ProductVariant/1", title: "S" };
    const created = { ...product, variants: { nodes: [variant] } };
    request.mockResolvedValue({ data: { productSet: { product: created, userErrors: [] } } });

    const result = await createProductService(client, body);

    expect(result).toEqual({ ...product, variants: [variant] });
    // The full mapping is tested in utils/helpers.test.js.
    expect(request).toHaveBeenCalledWith(expect.any(String), {
      input: expect.objectContaining({
        title: "Shirt",
        productOptions: [{ name: "Size", values: [{ name: "S" }] }],
      }),
    });
  });

  test("turns Shopify userErrors into a 400", async () => {
    const userErrors = [{ field: ["input", "title"], message: "Title can't be blank" }];
    request.mockResolvedValue({ data: { productSet: { product: null, userErrors } } });

    await expect(createProductService(client, body)).rejects.toMatchObject({
      statusCode: 400,
      errors: [{ field: "input.title", message: "Title can't be blank" }],
    });
  });
});

describe("updateProductService", () => {
  test("sends the Shopify ID and the changes, and returns the product", async () => {
    const product = { id: "gid://shopify/Product/1", title: "New title" };
    request.mockResolvedValue({ data: { productUpdate: { product, userErrors: [] } } });

    const result = await updateProductService(client, "1", { title: "New title" });

    expect(result).toEqual(product);
    expect(request).toHaveBeenCalledWith(expect.any(String), { product });
  });

  test("turns Shopify userErrors into a 400", async () => {
    const userErrors = [{ field: ["title"], message: "Title can't be blank" }];
    request.mockResolvedValue({ data: { productUpdate: { product: null, userErrors } } });

    await expect(updateProductService(client, "1", { title: "" })).rejects.toMatchObject({
      statusCode: 400,
      errors: [{ field: "title", message: "Title can't be blank" }],
    });
  });
});
