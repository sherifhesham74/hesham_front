// Car-shop auth. The old file was entirely commented out and the
// login/signup routes in routes/cars_shop.js stay disabled, exactly as
// before — but the controller now actually works (backed by the
// cars_shop model's signup/login), instead of exporting nothing.
const CarsShop = require("../models/cars_shop");
const jwt = require("jsonwebtoken");

const createToken = (_id) => {
  const secret = process.env.JWT_SECRET || process.env.SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set");
  return jwt.sign({ _id }, secret, { expiresIn: "3d" });
};

// login a carsShop
const loginCarsShop = async (req, res) => {
  const { email, password } = req.body;
  try {
    const carsShop = await CarsShop.login(email, password);
    // create a token
    const token = createToken(carsShop._id);
    res.status(200).json({email: email,token: token,id: carsShop._id });
  } catch (error) {
    res.json({ error: error.message });
  }
};

// signup a carsShop
const signupCarsShop = async (req, res) => {
  const { email, password } = req.body;
  try {
    const carsShop = await CarsShop.signup(email, password);
    // create a token
    const token = createToken(carsShop._id);
    res.status(200).json({ email, token });
  } catch (error) {
    res.json({ error: error.message });
  }
};

module.exports = { signupCarsShop, loginCarsShop };
