import { jest } from "@jest/globals";

const ensureValidOfflineSession = jest.fn();
const request = jest.fn();
const shopifyClient = jest.fn(() => ({ request }));

jest.unstable_mockModule("../../shopify.js", () => ({ default: { ensureValidOfflineSession } }));
jest.unstable_mockModule("../../clients/shopifyClient.js", () => ({ shopifyClient }));

const { getAutoRefreshClientForShop, getClientForShop } = await import(
  "../../clients/shopifyAuth.js"
);

const shop = "test.myshopify.com";
const session = { shop, accessToken: "token-1" };

describe("getClientForShop", () => {
  test("parallel calls for one shop share a single session check", async () => {
    ensureValidOfflineSession.mockResolvedValue(session);

    await Promise.all([getClientForShop(shop), getClientForShop(shop), getClientForShop(shop)]);

    expect(ensureValidOfflineSession).toHaveBeenCalledTimes(1);
    expect(shopifyClient).toHaveBeenCalledWith(shop, "token-1");
  });

  test("different shops are checked separately", async () => {
    ensureValidOfflineSession.mockImplementation(async (name) => ({ ...session, shop: name }));

    await Promise.all([getClientForShop(shop), getClientForShop("other.myshopify.com")]);

    expect(ensureValidOfflineSession).toHaveBeenCalledTimes(2);
  });

  test("checks again after a failed check", async () => {
    ensureValidOfflineSession.mockRejectedValueOnce(new Error("refresh failed"));
    await expect(getClientForShop(shop)).rejects.toThrow("refresh failed");

    ensureValidOfflineSession.mockResolvedValue(session);
    await expect(getClientForShop(shop)).resolves.toEqual({ request });
  });

  test("throws when the app is not installed on the shop", async () => {
    ensureValidOfflineSession.mockResolvedValue(undefined);

    await expect(getClientForShop(shop)).rejects.toThrow("Access token not found");
  });
});

describe("getAutoRefreshClientForShop", () => {
  test("uses the new token once the old one has been refreshed", async () => {
    ensureValidOfflineSession.mockResolvedValue(session);
    const client = await getAutoRefreshClientForShop(shop);
    await client.request("query", { first: 1 });
    expect(shopifyClient).toHaveBeenLastCalledWith(shop, "token-1");

    ensureValidOfflineSession.mockResolvedValue({ ...session, accessToken: "token-2" });
    await client.request("query", { first: 1 });

    expect(shopifyClient).toHaveBeenLastCalledWith(shop, "token-2");
    expect(request).toHaveBeenLastCalledWith("query", { first: 1 });
  });

  test("throws straight away when the app is not installed", async () => {
    ensureValidOfflineSession.mockResolvedValue(undefined);

    await expect(getAutoRefreshClientForShop(shop)).rejects.toThrow("Access token not found");
  });
});
