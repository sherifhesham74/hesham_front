const express=require("express");
const router=express.Router();
const carsnewModel=require("../models/carsnew")
router.use(express.json());
const upload=require("../middleware/multer");
const { resolveImage } = require("../utils/imageUpload");
const { isValidOwner } = require("../models/docModel");
const cloudinary = require("../config/cloudinary");

router.get("/",async(req,res)=>{
    try {
        const posts=await carsnewModel.findWithOwner()
        res.json(posts)
    } catch (error) {
        res.status(500).json([])  
    }    
});

router.get("/:id",async (req,res)=>{
    try {
        const post=await carsnewModel.findByIdWithOwner({_id:req.params.id})
        res.json(post)
    } catch (error) {
        res.status(500).json({ error: error.message })
        
    }
});

router.post("/", async (req, res) => {
  try {
    const imageUrl = await resolveImage(req);
    const data = { ...req.body };
    if (!isValidOwner(data.owner)) delete data.owner;
    if (imageUrl) data.image = [imageUrl];
    else if (!data.image) delete data.image;
    const newPost = await carsnewModel.create(data);
    res.status(201).json(newPost);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/:id",async(req,res)=>{
try {
    const updatedPost=await carsnewModel.updateOne({_id:req.params.id},req.body,)
    res.json(updatedPost);
} catch (error) {
    res.status(500).json({ error: error.message });
}    

})

router.delete("/:id",async (req,res)=>{
try {
    const deletedPost=await carsnewModel.deleteOne({_id:req.params.id})
    res.json(deletedPost);
} catch (error) {
    res.status(500).json({ error: error.message });
}
})
module.exports=router;
