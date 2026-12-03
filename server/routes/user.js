const express = require("express");
const router = express.Router();
const userModel = require("../models/user");
router.use(express.json());
const upload = require("../middleware/multer");
// const userAuth = require("../controllers/userAuth");
// controller functions
const { loginUser, signupUser } = require("../controllers/userAuth");

router.get("/", async (req, res) => {
  try {
    const users = await userModel.find({});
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
    const newPost = await userModel({
      image: req.file ? req.file.filename : req.body.image || null,
      fname: req.body.fname,
      lname: req.body.lname,
      phone: req.body.phone,
      email: req.body.email,
    });
    await newPost.save();
    res.status(201).json(newPost);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// router.post("/",async (req,res)=>{
//     const newUser=userModel(req.body);
// try {
//     newUser.save()
//     res.json({sucsseful_inserted:newUser})
// } catch (error) {
//     res.json(error);
// }
// });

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

module.exports = router;
