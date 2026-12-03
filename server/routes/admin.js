const express=require("express");
const router=express.Router();
const adminModel=require("../models/admin")
router.use(express.json());
// controller functions
const { loginAdmin, signupAdmin } = require('../controllers/adminAuth')


function checkError(err, response){
    if(!err) return res.json(response);
        res.json(err)
}

router.get("/",async(req,res)=>{
    try {
        // const posts=await adminModel.find().populate("author")
        const posts=await adminModel.find()
        res.json(posts)
    } catch (error) {
        res.status(500).json([])  
    }    
});

router.get("/:id",async (req,res)=>{
    try {
        // const post=await adminModel.findById({_id:req.params.id}).populate("author")
        const post=await adminModel.findById({_id:req.params.id})
        res.json(post)
    } catch (error) {
        res.status(500).json({ error: error.message });
        
    }
});

router.post("/", async (req, res) => {
  try {
    const newPost = await adminModel(req.body);
    await newPost.save();
    res.status(201).json(newPost);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/:id",async(req,res)=>{
try {
    const updatedPost=await adminModel.updateOne({_id:req.params.id},req.body,)
    res.json(updatedPost);
} catch (error) {
    res.status(500).json({ error: error.message });
}    

})

router.delete("/:id",async (req,res)=>{
try {
    const deletedPost=await adminModel.deleteOne({_id:req.params.id})
    res.json(deletedPost);
} catch (error) {
    res.status(500).json({ error: error.message });
}
})



// login route
router.post('/login', loginAdmin)

// signup route
router.post('/signup', signupAdmin)


module.exports=router;