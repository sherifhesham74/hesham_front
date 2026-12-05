const User = require("../models/user");
const jwt = require("jsonwebtoken");

const createToken = (_id) => {
  const secret = process.env.JWT_SECRET || process.env.SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set");
  return jwt.sign({ _id }, secret, { expiresIn: "3d" });
};

// login a user
const loginUser = async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.login(email, password);
    // create a token
    const token = createToken(user._id);
    // Tell the client whether this account already has a passkey, so the
    // login page can offer fingerprint enrollment right after login when
    // there is none. `passkeys` is part of the user doc (USER_FIELDS).
    const hasPasskey =
      Array.isArray(user.passkeys) && user.passkeys.length > 0;
    res.status(200).json({ email:email,token: token ,id:user._id, hasPasskey});
  } catch (error) {
    res.json({ error: error.message });
  }
};


// signup a user
const signupUser = async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.signup(email, password);
    // create a token
    const token = createToken(user._id);
    res.status(200).json({ email, token });
  } catch (error) {
    res.json({ error: error.message });
  }
};

module.exports = { signupUser, loginUser, createToken };
