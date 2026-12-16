const express=require('express');
const mongoose=require('mongoose');
const router=express.Router();

const Post=require('../models/Post');
const Vote=require('../models/Vote');
const { voteLimiter } = require('../middleware/rateLimiters');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// (added) makes sure the user is logged in
const requireAuth = (req, res, next) => {
    if (!req.user || !req.user.id) {
        return res.status(401).json({ message: 'Unauthorized' });
    }
    next();
};
//UPVOTE OR DOWNVOTE A POST  ,CHANGE VOTE
/**
 * @swagger
 * /api/posts/{postId}/vote:
 *   put:
 *     summary: Upvote, downvote or switch my vote
 *     tags: [Votes]
 *     description: >
 *       Each user has at most one vote per post. Sending the same vote again changes nothing.
 *       Limited to 60 requests per minute per user.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/PostId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [voteType]
 *             properties:
 *               voteType: { type: integer, enum: [1, -1], description: 1 = upvote and -1 = downvote, example: 1 }
 *     responses:
 *       200:
 *         description: Vote saved
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Message'
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/PostNotFound' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.put('/:postId/vote', requireAuth, voteLimiter, async (req, res) => {
    try {
        const postId = req.params.postId;
         const userId=req.user.id;
        const {voteType}= req.body;
        let scoreChange = 0;
        
        if (!isValidId(postId)) { 
            return res.status(400).json({ message: 'Invalid post ID' });
        }

        //Validate voteType
        if(voteType !==1 && voteType !== -1){
            return res.status(400).json({message: 'Invalid VoteType , must be 1 or -1'});
        }
        
        //Check if post exists
        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({ message: 'Post not found' });
        }

        const existingVote= await Vote.findOne({userId,postId});
        if(existingVote){
            //change only if voteType is different
            if(existingVote.voteType!==voteType){
                scoreChange=voteType-existingVote.voteType;
                existingVote.voteType=voteType;  //changes old vote to new one
                await existingVote.save();
            }
         } else{
            await Vote.create({
                userId,postId,voteType
            });
            scoreChange=voteType;
            //update post score
        }

        if(scoreChange!==0){
            await Post.findByIdAndUpdate(postId , { $inc: { score:scoreChange}});
                }


        return res.status(200).json({message: 'Vote submitted successfully'});
          

            }catch (error) {
             console.error('Vote error:', error);
             return res.status(500).json({ message: error.message });
    }
});

//Delete Vote
/**
 * @swagger
 * /api/posts/{postId}/vote:
 *   delete:
 *     summary: Remove my vote
 *     tags: [Votes]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/PostId'
 *     responses:
 *       200:
 *         description: Vote removed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Message'
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/VoteNotFound' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.delete('/:postId/vote', requireAuth, async(req,res)=>{
    try{
        const postId=req.params.postId;
        const userId=req.user.id;
        
        if (!isValidId(postId)) { 
            return res.status(400).json({ message: 'Invalid post ID' });
        }

        //1]find post using id
        const post=await Post.findById(postId);
        if(!post){
            return res.status(404).json({message:'Post not found'});
        }
        //2]find user's vote
        const exisitngVote=await Vote.findOne({userId,postId});
        if(!exisitngVote){
            return res.status(404).json({message:'Vote not found'});
        }

        //3]delete the vote
        const scoreChange=-exisitngVote.voteType; //undo vote
        await exisitngVote.deleteOne(); 
        await Post.findByIdAndUpdate(postId,{$inc:{score:scoreChange}});
        //$inc can increment or decrement aala hsab elvalue + wla -

        return res.status(200).json({message:'Vote deleted successfully'});

    }catch(error){
        console.error('Delete vote error:', error);
       return res.status(500).json({message:error.message});
    }

})

module.exports = router;
