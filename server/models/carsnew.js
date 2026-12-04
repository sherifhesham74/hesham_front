// carsnew — cassation memos (was a Mongoose model "carsnew").
// Fields: image, id, name, model, price (Date), transmission, motor,
// color, year, shopName, owner (ref to a CarsShop document).
const { createDocModel, CAR_FIELDS_WITH_OWNER } = require("./docModel");
module.exports = createDocModel("carsnew", { fields: CAR_FIELDS_WITH_OWNER });
