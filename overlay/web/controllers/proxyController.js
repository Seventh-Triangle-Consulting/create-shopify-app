import AppSuccess from "../middlewares/appSuccess.js";
import { catchAsync } from "../utils/helpers.js";

export const testProxy = catchAsync(async (req, res) => {
  // Added and signed by Shopify. logged_in_customer_id is empty for guests.
  const { shop, path_prefix, logged_in_customer_id } = req.query;

  return new AppSuccess(res, {
    message: "Proxy request received",
    data: {
      shop,
      pathPrefix: path_prefix,
      customerId: logged_in_customer_id || null,
    },
  });
});
