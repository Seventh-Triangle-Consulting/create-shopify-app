import { jest } from "@jest/globals";
import { setMetafieldService } from "../../services/metafieldService.js";

const request = jest.fn();
const client = { request };

describe("setMetafieldService", () => {
  const metafield = { id: "gid://shopify/Metafield/9", namespace: "custom", key: "material" };
  const body = {
    ownerType: "PRODUCT",
    ownerId: "1",
    namespace: "custom",
    key: "material",
    type: "single_line_text_field",
    value: "Cotton",
  };

  test("sends the owner's Shopify ID and returns the saved metafield", async () => {
    request.mockResolvedValue({ data: { metafieldsSet: { metafields: [metafield], userErrors: [] } } });

    const result = await setMetafieldService(client, body);

    expect(result).toEqual(metafield);
    expect(request).toHaveBeenCalledWith(expect.any(String), {
      metafields: [
        {
          ownerId: "gid://shopify/Product/1",
          namespace: "custom",
          key: "material",
          type: "single_line_text_field",
          value: "Cotton",
        },
      ],
    });
  });

  test("turns numbers and lists into the strings Shopify expects", async () => {
    request.mockResolvedValue({ data: { metafieldsSet: { metafields: [metafield], userErrors: [] } } });

    await setMetafieldService(client, { ...body, ownerType: "PRODUCT_VARIANT", value: 5 });
    await setMetafieldService(client, { ...body, value: ["Cotton", "Silk"] });

    const sent = (call) => request.mock.calls[call][1].metafields[0];
    expect(sent(0)).toMatchObject({ ownerId: "gid://shopify/ProductVariant/1", value: "5" });
    expect(sent(1).value).toBe('["Cotton","Silk"]');
  });

  test("turns Shopify userErrors into a 400", async () => {
    const userErrors = [{ field: ["metafields", "0", "value"], message: "Value is invalid" }];
    request.mockResolvedValue({ data: { metafieldsSet: { metafields: [], userErrors } } });

    await expect(setMetafieldService(client, body)).rejects.toMatchObject({
      statusCode: 400,
      errors: [{ field: "metafields.0.value", message: "Value is invalid" }],
    });
  });
});
