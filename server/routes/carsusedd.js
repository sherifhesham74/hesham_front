const express=require("express");
const router=express.Router();
const carsUseddModel=require("../models/carsusedd")
router.use(express.json());
const upload=require("../middleware/multer");
const { resolveImage } = require("../utils/imageUpload");
const cloudinary = require("../config/cloudinary");
router.get("/",async(req,res)=>{
    try {
        const posts=await carsUseddModel.find().populate("owner")
        res.json(posts)
    } catch (error) {
        res.status(500).json([])  
    }    
});

router.get("/:id",async (req,res)=>{
    try {
        const post=await carsUseddModel.findById({_id:req.params.id}).populate("owner")
        res.json(post)
    } catch (error) {
        res.status(500).json({ error: error.message })
        
    }
});
router.post("/", async (req, res) => {
  try {
    const imageUrl = await resolveImage(req);
    const data = { ...req.body };
    if (!data.owner || data.owner === "undefined" || data.owner === "null" || !mongoose.Types.ObjectId.isValid(data.owner)) delete data.owner;
    if (imageUrl) data.image = [imageUrl];
    else if (!data.image) delete data.image;
    const newPost = await carsUseddModel(data);
    await newPost.save();
    res.status(201).json(newPost);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// router.post("/", upload.array("image",12), async (req, res) => {
//     const { files } = req;
//     const  images = files.map(e => 
//       e.filename 
//     );
//     const newPost = await carsUsedModel({
//       image: images,
//       id: req.body.id,
//       name: req.body.name,
//       model: req.body.model,
//       price: req.body.price,
//       transmission: req.body.transmission,
//       motor: req.body.motor,
//       color: req.body.color,
//       year: req.body.year,
//       distance: req.body.distance,
//       owner: req.body.owner
      
//     });
//     try {
//       newPost.save();
//       res.json({
//         newPost,
//         files: files,
//         path: files.originalname,
//       });
//     } catch (error) {
//       res.json(error);
//     }
//   });

// router.post("/",async(req,res)=>{
//     const newPost=await carsUsedModel(req.body);
//     try {
//         newPost.save();
//         res.json(newPost);
//     } catch (error) {
//         res.json(error);   
//     }
// });

router.put("/:id",async(req,res)=>{
try {
    const updatedPost=await carsUseddModel.updateOne({_id:req.params.id},req.body,)
    res.json(updatedPost);
} catch (error) {
    res.status(500).json({ error: error.message });
}    

})

router.delete("/:id",async (req,res)=>{
try {
    const deletedPost=await carsUseddModel.deleteOne({_id:req.params.id})
    res.json(deletedPost);
} catch (error) {
    res.status(500).json({ error: error.message });
}
})
module.exports=router;
