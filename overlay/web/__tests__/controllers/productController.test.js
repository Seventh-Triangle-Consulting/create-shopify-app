import { jest } from "@jest/globals";

const client = { request: jest.fn() };
const getClientForSession = jest.fn(() => client);
const getProductsService = jest.fn();
const createProductService = jest.fn();
const updateProductService = jest.fn();

// Replace the files the controller imports, so shopify.js and the database are never
// loaded. List every export the controller uses, or the import below fails.
jest.unstable_mockModule("../../clients/shopifyAuth.js", () => ({ getClientForSession }));
jest.unstable_mockModule("../../services/productService.js", () => ({
  getProductsService,
  createProductService,
  updateProductService,
}));

// Must be await import(), after the mocks. A normal import would load the real files.
const { createProduct, getProducts, updateProduct } = await import(
  "../../controllers/productController.js"
);

const session = { shop: "test.myshopify.com", accessToken: "token" };
const product = { id: "gid://shopify/Product/1", title: "Shirt" };

let res;
let next;

beforeEach(() => {
  res = { locals: { shopify: { session } }, status: jest.fn(() => res), json: jest.fn() };
  next = jest.fn();
});

describe("getProducts", () => {
  const pageInfo = { hasNextPage: false, hasPreviousPage: false };

  test("passes the client and query to the service, and returns the products", async () => {
    getProductsService.mockResolvedValue({ products: [product], pageInfo });

    await getProducts({ query: { limit: "5", after: "abc" } }, res, next);

    expect(getClientForSession).toHaveBeenCalledWith(session);
    expect(getProductsService).toHaveBeenCalledWith(client, { limit: 5, after: "abc" });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ data: { products: [product], pageInfo } })
    );
  });

  test("uses a limit of 10 when none is sent", async () => {
    getProductsService.mockResolvedValue({ products: [], pageInfo });

    await getProducts({ query: {} }, res, next);

    expect(getProductsService).toHaveBeenCalledWith(client, { limit: 10 });
  });

  test("passes a service error to next() and sends no response", async () => {
    const error = new Error("Shopify is down");
    getProductsService.mockRejectedValue(error);

    await getProducts({ query: {} }, res, next);

    expect(next).toHaveBeenCalledWith(error);
    expect(res.json).not.toHaveBeenCalled();
  });
});

describe("createProduct", () => {
  test("passes the body to the service and returns 201", async () => {
    const body = { title: "Shirt" };
    createProductService.mockResolvedValue(product);

    await createProduct({ body }, res, next);

    expect(createProductService).toHaveBeenCalledWith(client, body);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ data: { product } }));
  });
});

describe("updateProduct", () => {
  test("passes the id and the changes to the service", async () => {
    const body = { title: "Shirt" };
    updateProductService.mockResolvedValue(product);

    await updateProduct({ params: { id: "1" }, body }, res, next);

    expect(updateProductService).toHaveBeenCalledWith(client, "1", body);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ data: { product } }));
  });
});
