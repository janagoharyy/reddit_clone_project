const express=require('express');
const mongoose=require('mongoose');
const router=express.Router();

const Post=require('../models/Post');
const ai=require('../config/gemini');
const buildSummaryPrompt = require('../config/aiPrompt');
const { aiLimiter } = require('../middleware/rateLimiters');
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// retries temporary Gemini errors (503 overloaded, 429 rate limit)
async function generateWithRetry(params, retries = 2) {
    for (let attempt = 0; ; attempt++) {
        try {
            return await ai.models.generateContent(params);
        } catch (err) {
            const retryable = err.status === 503 || err.status === 429;
            if (!retryable || attempt >= retries) throw err;
            await sleep(1000 * 2 ** attempt); // waits 1s, then 2s
        }
    }
}

//make sure user is logged in
const requireAuth = (req, res, next) => {
    if (!req.user || !req.user.id) {
        return res.status(401).json({ message: 'Unauthorized' });
    }
    next();
};

/**
 * @swagger
 * /api/ai/generate/{postId}:
 *   post:
 *     summary: Summarize a post with AI
 *     tags: [AI]
 *     description: >
 *       The summary is saved on the post, so asking again returns the saved one.
 *       The summary length scales with the post length (one sentence for most posts,
 *       two for long ones). Limited to 10 requests per hour per user.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/PostId'
 *     responses:
 *       200:
 *         description: The summary
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 summary: { type: string, example: Froze on a live rate-limiter task in a first backend interview; asks how to stay calm under pressure. }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/PostNotFound' }
 *       422: { $ref: '#/components/responses/CannotSummarize' }
 *       502: { $ref: '#/components/responses/AiUnavailable' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.post('/generate/:postId', requireAuth, aiLimiter, async(req,res)=>{
    try{
        const postId=req.params.postId;
         if (!isValidId(postId)) { // 
            return res.status(400).json({ message: 'Invalid post ID' });
        }
        const post=await Post.findById(postId);  //1)find post in mongodb

        //if post doesnt exist in mongodb
        if(!post){
            return res.status(404).json({message:'Post not found'});
        }

        //2)checks if post has content to summarize (ashan prevent unnecessary api calls)
        if (!post.content?.trim()) { //checks if content is empty or only whitespace
            return res.status(422).json({
                message: post.image
                    ? 'Image-only posts cannot be summarized yet'
                    : 'Post has no content to summarize'
            });
        }

        //3)checks if summary exists CACHED
        //cached summary counts towards the ailimit
      if (post.summary) {
          console.log('Using cached summary'); //testing caching 

         return res.status(200).json({
        summary: post.summary
    });
}
        //4)summary length scales with the post length:
        //about 20% of the post, between 12 and 45 words; long posts (250+ words) may use 2 sentences
        const wordCount = post.content.trim().split(/\s+/).length;
        const maxWords = Math.min(45, Math.max(12, Math.round(wordCount * 0.2)));
        const maxSentences = wordCount > 250 ? 2 : 1;

        const prompt = buildSummaryPrompt(post.title, post.content, maxWords, maxSentences);

        //handles gemini error
        let response;

        try{
            response = await generateWithRetry({
                model: 'gemini-3.5-flash-lite',
                contents: prompt,
                config: {
                    temperature: 0.2,
                    //hard safety net on the output length (never lower than 60 tokens)
                    maxOutputTokens: Math.max(60, Math.ceil(maxWords * 4)),
                },
            });
            } catch(error){
              console.error('Gemini API error:', error.status, error.message);

               return res.status(502).json({
                message: 'AI is busy right now, please try again in a moment.'
            });
               }

        const summary = response.text?.trim(); //extracts generated text from response

        //checks if gemini actually generated a usable summary
        if(!summary || summary==='NO_SUMMARY'){
            return res.status(422).json({
                message: 'This post cannot be summarized'
            });
        }

        post.summary = summary;
        await post.save(); //save summary in mongodb

        return res.status(200).json({summary});

    }catch(error){
        console.error('Generate summary error:', error);
        res.status(500).json({message:error.message});
    }
})

module.exports=router;