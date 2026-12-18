import AppSuccess from "../middlewares/appSuccess.js";
import { getClientForSession } from "../clients/shopifyAuth.js";
import { catchAsync } from "../utils/helpers.js";
import { setMetafieldService } from "../services/metafieldService.js";

export const setMetafield = catchAsync(async (req, res) => {
  const client = getClientForSession(res.locals.shopify.session);
  const metafield = await setMetafieldService(client, req.body);

  return new AppSuccess(res, {
    message: "Metafield saved",
    data: { metafield },
  });
});
