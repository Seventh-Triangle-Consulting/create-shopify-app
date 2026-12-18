import { jest } from "@jest/globals";

const ensureValidOfflineSession = jest.fn();
const request = jest.fn();
const shopifyClient = jest.fn(() => ({ request }));

jest.unstable_mockModule("../../shopify.js", () => ({ default: { ensureValidOfflineSession } }));
jest.unstable_mockModule("../../clients/shopifyClient.js", () => ({ shopifyClient }));

const { getClientForShop } = await import("../../clients/shopifyAuth.js");

const shop = "test.myshopify.com";
const session = { shop, accessToken: "token-1" };

describe("getClientForShop", () => {
  test("parallel requests for one shop share a single session check", async () => {
    ensureValidOfflineSession.mockResolvedValue(session);
    const client = await getClientForShop(shop);
    ensureValidOfflineSession.mockClear();

    await Promise.all([client.request("query"), client.request("query"), client.request("query")]);

    expect(ensureValidOfflineSession).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledTimes(3);
  });

  test("different shops are checked separately", async () => {
    ensureValidOfflineSession.mockImplementation(async (name) => ({ ...session, shop: name }));

    await Promise.all([getClientForShop(shop), getClientForShop("other.myshopify.com")]);

    expect(ensureValidOfflineSession).toHaveBeenCalledTimes(2);
  });

  test("uses the new token once the old one has been refreshed", async () => {
    ensureValidOfflineSession.mockResolvedValue(session);
    const client = await getClientForShop(shop);
    await client.request("query", { first: 1 });
    expect(shopifyClient).toHaveBeenLastCalledWith(shop, "token-1");

    ensureValidOfflineSession.mockResolvedValue({ ...session, accessToken: "token-2" });
    await client.request("query", { first: 1 });

    expect(shopifyClient).toHaveBeenLastCalledWith(shop, "token-2");
    expect(request).toHaveBeenLastCalledWith("query", { first: 1 });
  });

  test("checks again after a failed check", async () => {
    ensureValidOfflineSession.mockResolvedValue(session);
    const client = await getClientForShop(shop);

    ensureValidOfflineSession.mockRejectedValueOnce(new Error("refresh failed"));
    await expect(client.request("query")).rejects.toThrow("refresh failed");

    await client.request("query");
    expect(request).toHaveBeenCalledTimes(1);
  });

  test("throws straight away when the app is not installed on the shop", async () => {
    ensureValidOfflineSession.mockResolvedValue(undefined);

    await expect(getClientForShop(shop)).rejects.toThrow("Access token not found");
  });
});
