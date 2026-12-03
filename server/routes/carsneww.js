const express=require("express");
const router=express.Router();
const carsnewwModel=require("../models/carsneww")
router.use(express.json());
const upload=require("../middleware/multer");
const { resolveImage } = require("../utils/imageUpload");
const cloudinary = require("../config/cloudinary");

router.get("/",async(req,res)=>{
    try {
        const posts=await carsnewwModel.find().populate("owner")
        res.json(posts)
    } catch (error) {
        res.json(error)  
    }    
});

router.get("/:id",async (req,res)=>{
    try {
        const post=await carsnewwModel.findById({_id:req.params.id}).populate("owner")
        res.json(post)
        // res.download(post)
    } catch (error) {
        res.json(error)
        
    }
});

router.post("/", async (req, res) => {
  try {
    const imageUrl = await resolveImage(req);
    const data = { ...req.body };
    if (data.owner === "") delete data.owner;
    if (imageUrl) data.image = imageUrl;
    else if (!data.image) delete data.image;
    const newPost = await carsnewwModel(data);
    await newPost.save();
    res.json(newPost);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


router.put("/:id",async(req,res)=>{
try {
    const updatedPost=await carsnewwModel.updateOne({_id:req.params.id},req.body,)
    res.json(updatedPost);
} catch (error) {
    res.json(error);
}    

})

router.delete("/:id",async (req,res)=>{
try {
    const deletedPost=await carsnewwModel.deleteOne({_id:req.params.id})
    res.json(deletedPost);
} catch (error) {
    res.json(error);
}
})
module.exports=router;
