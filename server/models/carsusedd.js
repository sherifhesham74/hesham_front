// carsusedd — clients register (was a Mongoose model "carsusedd").
// Fields: image, id, name, model, price (Date), transmission, motor,
// color, year, shopName, owner (ref to a CarsShop document).
const { createDocModel, CAR_FIELDS_WITH_OWNER } = require("./docModel");
module.exports = createDocModel("carsusedd", { fields: CAR_FIELDS_WITH_OWNER });
