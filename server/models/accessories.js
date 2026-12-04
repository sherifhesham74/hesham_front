// accessories — principles judgments (was a Mongoose model "accesss").
// Fields: image, id, name, model, price (Date), transmission, motor,
// color, year, shopName. (No owner field, same as before.)
const { createDocModel, CAR_FIELDS } = require("./docModel");
module.exports = createDocModel("accessories", { fields: CAR_FIELDS });
