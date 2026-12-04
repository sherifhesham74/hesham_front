// carsused — cassation judgments (was a Mongoose model "carsused").
// Fields: image, id, name, model, price (Date), transmission, motor,
// color, year, shopName, owner (ref to a CarsShop document).
const { createDocModel, CAR_FIELDS_WITH_OWNER } = require("./docModel");
module.exports = createDocModel("carsused", { fields: CAR_FIELDS_WITH_OWNER });
