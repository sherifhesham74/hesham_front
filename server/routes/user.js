const express = require("express");
const router = express.Router();
const userModel = require("../models/user");
router.use(express.json());
const upload = require("../middleware/multer");
// controller functions
const { loginUser, signupUser } = require("../controllers/userAuth");
const {
  passkeyRegisterOptions,
  passkeyRegisterVerify,
  passkeyLoginOptions,
  passkeyLoginVerify,
} = require("../controllers/passkeyAuth");

router.get("/", async (req, res) => {
  try {
    const users = await userModel.find();
    res.json(users);
  } catch (error) {
    res.status(500).json([]);
  }
});

router.get("/:id", async (req, res) => {
  try {
    const user = await userModel.findById({ _id: req.params.id });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/", upload.single("image"), async (req, res) => {
  try {
    const newPost = await userModel.create({
      image: req.file ? req.file.filename : req.body.image || null,
      fname: req.body.fname,
      lname: req.body.lname,
      phone: req.body.phone,
      email: req.body.email,
    });
    res.status(201).json(newPost);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const updatedUser = await userModel.updateOne(
      { _id: req.params.id },
      req.body
    );
    res.send("changes saved ...");
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const deletedUser = await userModel.deleteOne({ _id: req.params.id });
    res.json(deletedUser);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// login route
router.post("/login", loginUser);

// signup route
router.post("/signup", signupUser);

// self-service password reset, guarded by the master recovery PIN
// (RESET_PIN_HASH env var). See server/controllers/resetAuth.js.
const { forgotPassword } = require("../controllers/resetAuth");
router.post("/forgot-password", forgotPassword);

// passkey (fingerprint) login — an additional method; password login above
// is untouched. Registration needs a logged-in user; login does not.
router.post("/passkey/register/options", passkeyRegisterOptions);
router.post("/passkey/register/verify", passkeyRegisterVerify);
router.post("/passkey/login/options", passkeyLoginOptions);
router.post("/passkey/login/verify", passkeyLoginVerify);

module.exports = router;
