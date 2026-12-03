const express=require("express");
const router=express.Router();
const schoolsModel=require("../models/schools")
router.use(express.json());
const upload=require("../middleware/multer");
const { resolveImage } = require("../utils/imageUpload");
const cloudinary = require("../config/cloudinary");

router.get("/",async(req,res)=>{
    try {
        const posts=await schoolsModel.find()
        res.json(posts)
    } catch (error) {
        res.status(500).json([])  
    }    
});

router.get("/:id",async (req,res)=>{
    try {
        const post=await schoolsModel.findById({_id:req.params.id})
        res.send(post)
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
    const newPost = await schoolsModel(data);
    await newPost.save();
    res.status(201).json(newPost);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
  

// router.post("/",async(req,res)=>{
//     const newPost=await schoolsModel(req.body);
//     try {
//         newPost.save();
//         res.json(newPost);
//     } catch (error) {
//         res.json(error);   
//     }
// });

router.put("/:id",async(req,res)=>{
try {
    const updatedPost=await schoolsModel.updateOne({_id:req.params.id},req.body,)
    res.json(updatedPost);
} catch (error) {
    res.status(500).json({ error: error.message });
}    

})

router.delete("/:id",async (req,res)=>{
try {
    const deletedPost=await schoolsModel.deleteOne({_id:req.params.id})
    res.json(deletedPost);
} catch (error) {
    res.status(500).json({ error: error.message });
}
})
module.exports=router;
