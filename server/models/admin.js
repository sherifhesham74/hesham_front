// admin — admins (was a Mongoose model "Admin").
// Fields: email (unique, required), password (required, bcrypt hash).
// signup/login are the same validations and error messages as the old
// Mongoose statics; email uniqueness is enforced by a Postgres unique
// index as well as the duplicate check.
const { createDocModel, ADMIN_FIELDS } = require("./docModel");
module.exports = createDocModel("admins", { auth: true, fields: ADMIN_FIELDS });
