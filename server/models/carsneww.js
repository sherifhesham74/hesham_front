// carsneww — powers of attorney register (was a Mongoose model "carsneww").
// Fields: image, id, name, model, price (Date), transmission, motor,
// color, year, shopName, owner (ref to a CarsShop document).
const { createDocModel, CAR_FIELDS_WITH_OWNER } = require("./docModel");
module.exports = createDocModel("carsneww", { fields: CAR_FIELDS_WITH_OWNER });
