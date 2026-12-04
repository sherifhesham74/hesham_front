// user — site users (was a Mongoose model "User").
// Fields: fname, lname, phone (Number), email (unique, required),
// password (required, bcrypt hash), adress.
// signup/login are the same validations and error messages as the old
// Mongoose statics; email uniqueness is enforced by a Postgres unique
// index as well as the duplicate check.
const { createDocModel, USER_FIELDS } = require("./docModel");
module.exports = createDocModel("users", { auth: true, fields: USER_FIELDS });
