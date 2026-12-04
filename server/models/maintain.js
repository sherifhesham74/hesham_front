// maintain — archive (was a Mongoose model "maintain").
// Fields: image, id, name, model, price (Date), transmission, motor,
// color, year, shopName. (No owner field, same as before.)
const { createDocModel, CAR_FIELDS } = require("./docModel");
module.exports = createDocModel("maintain", { fields: CAR_FIELDS });
