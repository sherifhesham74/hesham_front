// cars_shop — car shops (was a Mongoose model "CarsShop").
// Fields: image, id, name, model, price (Date), transmission, motor,
// color, year, shopName. This is the collection the `owner` fields of the
// memo/judgment collections point at (populated on read).
// Auth (signup/login) is enabled on the model, exactly like the old
// commented-out Mongoose statics; the login/signup routes stay disabled,
// as they were in the old code.
const { createDocModel, SHOP_FIELDS } = require("./docModel");
module.exports = createDocModel("carsshops", { auth: true, fields: SHOP_FIELDS });
