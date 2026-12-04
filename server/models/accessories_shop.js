// accessories_shop — accessory shops (was a Mongoose model "AccessoriesShop").
// Fields: image, id, name, model, price (Date), transmission, motor,
// color, year, shopName.
// Auth (signup/login) is enabled on the model, exactly like the old
// commented-out Mongoose statics; the login/signup routes stay disabled,
// as they were in the old code.
const { createDocModel, SHOP_FIELDS } = require("./docModel");
module.exports = createDocModel("accessories_shops", { auth: true, fields: SHOP_FIELDS });
