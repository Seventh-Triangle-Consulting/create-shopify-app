import { jest } from "@jest/globals";

// Mock the Shopify client so the test needs no store, token or network.
const request = jest.fn();
jest.unstable_mockModule("../clients/shopifyAuth.js", () => ({
  getClientForSession: () => ({ request }),
}));

// Import after the mock, otherwise the real client is loaded.
const { getProductsService } = await import("../services/productService.js");

const session = { shop: "demo.myshopify.com", accessToken: "token" };

describe("getProductsService", () => {
  test("returns the products as a plain list", async () => {
    const product = { id: "gid://shopify/Product/1", title: "Shirt" };
    request.mockResolvedValue({ data: { products: { edges: [{ node: product }] } } });

    const products = await getProductsService(session, 5);

    expect(products).toEqual([product]);
    expect(request).toHaveBeenCalledWith(expect.any(String), { first: 5 });
  });

  test("turns a Shopify GraphQL error into a 502", async () => {
    request.mockRejectedValue({
      body: { errors: { graphQLErrors: [{ message: "Field 'x' doesn't exist" }] } },
    });

    await expect(getProductsService(session, 5)).rejects.toMatchObject({
      statusCode: 502,
      message: "Field 'x' doesn't exist",
    });
  });
});
