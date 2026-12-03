const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const carshopsModel = require("../models/cars_shop");
router.use(express.json());
const upload=require("../middleware/multer");
const { resolveImage } = require("../utils/imageUpload");
// const carsshopAuth = require("../controllers/carsshopAuth");
const { signupCarsShop, loginCarsShop } = require("../controllers/carsshopAuth");
const cloudinary = require("../config/cloudinary");

router.get("/", async (req, res) => {
  try {
    const posts = await carshopsModel.find();
    res.json(posts);
  } catch (error) {
    res.status(500).json([]);
  }
});

router.get("/:id", async (req, res) => {
  try {
    const post = await carshopsModel.findById({ _id: req.params.id });
    res.json(post);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
router.post("/", async (req, res) => {
  try {
    const imageUrl = await resolveImage(req);
    const data = { ...req.body };
    if (!data.owner || data.owner === "undefined" || data.owner === "null" || !mongoose.Types.ObjectId.isValid(data.owner)) delete data.owner;
    if (imageUrl) data.image = [imageUrl];
    else if (!data.image) delete data.image;
    const newPost = await carshopModel(data);
    await newPost.save();
    res.status(201).json(newPost);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// router.post("/",async(req,res)=>{
//     const newPost=await carshopsModel(req.body);
//     try {
//         newPost.save();
//         res.json(newPost);
//     } catch (error) {
//         res.json(error);
//     }
// });

router.put("/:id", async (req, res) => {
  try {
    const updatedPost = await carshopsModel.updateOne(
      { _id: req.params.id },
      req.body
    );
    res.json(updatedPost);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const deletedPost = await carshopsModel.deleteOne({ _id: req.params.id });
    res.json(deletedPost);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});



// // login route
// router.post('/login', loginCarsShop)

// // signup route
// router.post("/signup", signupCarsShop);

module.exports = router;
