// schools — cases register (was a Mongoose model "schools").
// Fields: image, id, name, model, price (Date), transmission, motor,
// color, year, shopName. (No owner field, same as before.)
const { createDocModel, CAR_FIELDS } = require("./docModel");
module.exports = createDocModel("schools", { fields: CAR_FIELDS });
