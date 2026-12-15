const express=require('express');
const mongoose=require('mongoose');
const router=express.Router(); //router is a framework runs on node.js and handles requests and responses, making it easier to create API servers
const { postLimiter, userLimiter } = require('../middleware/rateLimiters');

const Post=require('../models/Post'); //import model
const Comment=require('../models/Comments'); //import model
const Vote=require('../models/Vote');
const upload = require('../middleware/upload');
const cloudinary = require('../config/cloudinary');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
//requireAuth middleware ensures that only authenticated users can access the route by checking whether req.user.id exists, otherwise returning 401 Unauthorized.
const requireAuth = (req, res, next) => {
    if (!req.user || !req.user.id) {  //if either is missing, request cant complete
        return res.status(401).json({ message: 'Unauthorized' });
    }
    next();
};
//extra
const uploadToCloudinary = (file) => {
    return new Promise((resolve, reject) => {

        const resourceType = file.mimetype.startsWith('video/')
            ? 'video'
            : 'image';

        const stream = cloudinary.uploader.upload_stream(
            {
                folder: 'reddit_clone/posts',
                resource_type: resourceType
            },
            (error, result) => {

                if (error) {
                    return reject(error);
                }

                resolve(result);
            }
        );

        stream.end(file.buffer);
    });
};

router.post('/', requireAuth, postLimiter,

    (req, res, next) => {
        upload.single('media')(req, res, (error) => {

            if (error) {
                return res.status(400).json({
                    message: error.code === 'LIMIT_FILE_SIZE'
                        ? 'Media size must not exceed 10 MB'
                        : error.message
                });
            }

            next();
        });
    },

    async (req, res) => {

        let uploadedMedia = null;

        try {

            const { title, content, communityId } = req.body;
            const authorId = req.user.id;

            // Validate title
            if (typeof title !== 'string' || !title.trim()) {
                return res.status(400).json({
                    message: 'Title is required'
                });
            }

            // Validate content
            if (
                content !== undefined &&
                typeof content !== 'string'
            ) {
                return res.status(400).json({
                    message: 'Invalid content'
                });
            }

            // Require text or media
            if (!content?.trim() && !req.file) {
                return res.status(400).json({
                    message: 'Please provide content or media'
                });
            }

            // Validate community
            if (!communityId || !isValidId(communityId)) {
                return res.status(400).json({
                    message: 'Valid community ID is required'
                });
            }

            const postData = {
                title: title.trim(),
                content: content?.trim() || '',
                authorId,
                communityId
            };

            // Upload media if provided
            if (req.file) {

                uploadedMedia = await uploadToCloudinary(req.file);

                if (uploadedMedia.resource_type === 'video') {
                    postData.video = uploadedMedia.secure_url;
                } else {
                    postData.image = uploadedMedia.secure_url;
                }

                postData.mediaPublicId = uploadedMedia.public_id;
            }

            // Save post in MongoDB
            const newPost = await Post.create(postData);

            return res.status(201).json(newPost);

        } catch (error) {

            // Remove uploaded media if MongoDB saving fails
            if (uploadedMedia) {
                try {
                    await cloudinary.uploader.destroy(
                        uploadedMedia.public_id,
                        {
                            resource_type: uploadedMedia.resource_type
                        }
                    );
                } catch (cleanupError) {
                    console.error('Media cleanup error:', cleanupError);
                }
            }

            console.error('Create post error:', error);

            return res.status(500).json({
                message: 'Could not create post'
            });
        }
    }
);

//Get posts on feed
router.get('/', async (req, res) => {
    try {
        // 1. Sorting
        const sortType = req.query.sort; //reads sorting option sent by frontend
        let sortOption = { createdAt: -1 }; //default sorting is descending by creation date

        if (sortType === 'top') {
            sortOption = { score: -1 , createdAt:-1 }; //sort by score and if same score then by date
        }

        // 2. Pagination
        let page = Number(req.query.page) || 1;    //which page user wants
        let limit = Number(req.query.limit) || 10; // limit:how many posts per page
        page = Math.max(Math.floor(page), 1); //makes sure page no is always positive and int
        limit = Math.min(Math.max(Math.floor(limit), 1), 50);  
        const skip = (page - 1) * limit; //how many skips b4 reaching page

        // 3. Retrieve posts
        const posts = await Post.find()
            .populate('authorId', 'username displayName avatar')
            .sort(sortOption)
            .skip(skip)
            .limit(limit);

        res.status(200).json(posts);

    } catch (error) {
        console.error('Get feed error:', error);
        res.status(500).json({ message: error.message });
    }
}); 

//EDIT POST
router.patch('/:id',requireAuth,userLimiter,async(req,res)=>{  //frontend haybaatlo el id ashan yedit fl post
    try{
        const postId=req.params.id; //id hwa el requested one , params contains variable ml url
        const {title,content,image}=req.body; //extracts updated fields sent by frontend
        const authorId = req.user.id;
        const changes = {};

        //Validations
        if (!isValidId(postId)) { 
            return res.status(400).json({ message: 'Invalid post ID' });
        }
        if (title !== undefined && (typeof title !== 'string' || !title.trim())) {
            return res.status(400).json({ message: 'Title cannot be empty' });
        }
        if (content !== undefined && (typeof content !== 'string' || !content.trim())) {
            return res.status(400).json({ message: 'Content cannot be empty' });
        }

        if (title !== undefined) changes.title = title;
        if (content !== undefined) changes.content = content;
        if (image !== undefined) changes.image = image;

        //check for empty updates (title aw content aw image)
        if (Object.keys(changes).length === 0) { 
            return res.status(400).json({ message: 'Nothing to update' });
        }

        const update = { $set: changes };
        if (changes.title !== undefined || changes.content !== undefined) {
        update.$unset = { summary: "" }; //old summary no longer matches the edited post
           }
    //this is for seeing the post author and be able to see their profiles
       const updatedPost = await Post.findOneAndUpdate(
    { _id: postId, authorId },
    update,
    { new: true, runValidators: true }
   ).populate('authorId', 'username displayName avatar');

        //updates post inside mongodb by finding it first by id
        //findOneAndUpdate() lets us search using multiple conditions.

        if(!updatedPost){
            return res.status(404).json({message:'Post not found'});
        }
        res.status(200).json(updatedPost);
    }catch(error){
        console.error('Edit post error:', error);
        res.status(500).json({message:error.message});
    }
});

// Delete post endpoint
router.delete('/:id', requireAuth, userLimiter, async (req, res) => {

    try {
        const authorId = req.user.id;
        const postId = req.params.id;

        // Validate post ID
        if (!isValidId(postId)) {
            return res.status(400).json({
                message: 'Invalid post ID'
            });
        }

        // Delete post only if the logged-in user is its author
        const deletedPost = await Post.findOneAndDelete({
            _id: postId,
            authorId: authorId
        });

        if (!deletedPost) {
            return res.status(404).json({
                message: 'Post not found or you are not the author'
            });
        }

        // Delete associated comments
        await Comment.deleteMany({ postId: postId });

        // Delete associated votes
        await Vote.deleteMany({ postId: postId });

        // Delete associated media from Cloudinary
        if (deletedPost.mediaPublicId) {

            try {
                await cloudinary.uploader.destroy(
                    deletedPost.mediaPublicId,
                    {
                        resource_type: deletedPost.video
                            ? 'video'
                            : 'image',

                        invalidate: true
                    }
                );

            } catch (mediaError) {
                console.error(
                    'Cloudinary deletion error:',
                    mediaError
                );
            }
        }

        return res.status(200).json({
            message: 'Post deleted successfully'
        });

    } catch (error) {

        console.error('Delete post error:', error);

        return res.status(500).json({
            message: 'Could not delete post'
        });
    }
});

//Viewing posts inside a community
router.get('/community/:communityId',async(req,res)=>{ //ghayart f route el url ashan tbaa gher elget eltania
    try{
        const communityId=req.params.communityId;
        if (!isValidId(communityId)) {
            return res.status(400).json({ message: 'Invalid community ID' });
        }
        //Pagination
        const page = Math.max(Math.floor(Number(req.query.page)) || 1, 1);
        const limit = Math.min(Math.max(Math.floor(Number(req.query.limit)) || 10, 1), 50);
         
        //Find post in community and sort by date, skip and limit for pagination
        const posts=await Post.find({communityId:communityId})
            .populate('authorId', 'username displayName avatar')
            .sort({ createdAt: -1 })       
            .skip((page - 1) * limit)      
            .limit(limit); 
        res.status(200).json(posts);
    }catch(error){
        console.error('Get community posts error:', error);
        res.status(500).json({message:error.message});
    }
});

//Open one POST
router.get('/:id',async(req,res)=>{
   try{
        const postId=req.params.id;

        if (!isValidId(postId)) { 
            return res.status(400).json({ message: 'Invalid post ID' });
        }
       
        const getPost = await Post.findById(postId)
         .populate('authorId', 'username displayName avatar');
        if(!getPost){
            return res.status(404).json({message:'Post not found '});
        }
        res.status(200).json(getPost);
   } catch(error){
     console.error('Get post error:', error);
    res.status(500).json({message:error.message});
   }
});


module.exports = router;
