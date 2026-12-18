import { jest } from "@jest/globals";

const client = { request: jest.fn() };
const getClientForSession = jest.fn(() => client);
const setMetafieldService = jest.fn();

// Replace the files the controller imports, so shopify.js and the database are never loaded.
jest.unstable_mockModule("../../clients/shopifyAuth.js", () => ({ getClientForSession }));
jest.unstable_mockModule("../../services/metafieldService.js", () => ({ setMetafieldService }));

// Must be await import(), after the mocks. A normal import would load the real files.
const { setMetafield } = await import("../../controllers/metafieldController.js");

const session = { shop: "test.myshopify.com", accessToken: "token" };
const body = { ownerType: "PRODUCT", ownerId: "1", namespace: "custom", key: "material", value: "Cotton" };

let res;
let next;

beforeEach(() => {
  res = { locals: { shopify: { session } }, status: jest.fn(() => res), json: jest.fn() };
  next = jest.fn();
});

describe("setMetafield", () => {
  test("passes the client and body to the service, and returns the metafield", async () => {
    const metafield = { id: "gid://shopify/Metafield/9", namespace: "custom", key: "material" };
    setMetafieldService.mockResolvedValue(metafield);

    await setMetafield({ body }, res, next);

    expect(getClientForSession).toHaveBeenCalledWith(session);
    expect(setMetafieldService).toHaveBeenCalledWith(client, body);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Metafield saved", data: { metafield } })
    );
  });

  test("passes a service error to next() and sends no response", async () => {
    const error = new Error("metafieldsSet failed");
    setMetafieldService.mockRejectedValue(error);

    await setMetafield({ body }, res, next);

    expect(next).toHaveBeenCalledWith(error);
    expect(res.json).not.toHaveBeenCalled();
  });
});
