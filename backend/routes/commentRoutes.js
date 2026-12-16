const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

const Post = require('../models/Post');
const Comment = require('../models/Comments');
const { commentLimiter ,userLimiter} = require('../middleware/rateLimiters');

const MAX_COMMENT_LENGTH = 1000;
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
//checks whether a value is a valid MongoDB ObjectId

//CL Checks that the authentication middleware has identified a logged-in user. 
const requireAuth = (req, res, next) => {
    if (!req.user || !req.user.id) {
        return res.status(401).json({ message: 'Unauthorized' });
    }
    next();
};

// shared content validation, returns an error message or null
const validateContent = (content) => {
    if (typeof content !== 'string' || !content.trim()) {
        return 'Comment content is required';
    }
    if (content.trim().length > MAX_COMMENT_LENGTH) {
        return `Comment must be at most ${MAX_COMMENT_LENGTH} characters`;
    }
    return null;
};


//Create comment endpoint
/**
 * @swagger
 * /api/posts/{postId}/comments:
 *   post:
 *     summary: Add a comment or a reply
 *     tags: [Comments]
 *     description: >
 *       To reply to a comment, send its ID as parentCommentId. The parent must be on the same post.
 *       Limited to 20 comments per 5 minutes per user.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/PostId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [content]
 *             properties:
 *               content: { type: string, maxLength: 1000, example: Nice post! }
 *               parentCommentId: { type: string, nullable: true, description: Only for replies, example: null }
 *     responses:
 *       201:
 *         description: Comment created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message: { type: string, example: Comment created successfully }
 *                 comment: { $ref: '#/components/schemas/SavedComment' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/PostNotFound' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.post('/posts/:postId/comments', requireAuth, commentLimiter, async (req, res) => {
    try {
        const postId = req.params.postId;
        const authorId = req.user.id; //get it from authenticated user
        const { content, parentCommentId } = req.body;

        if (!isValidId(postId)) {
            return res.status(400).json({ message: 'Invalid post ID' });
        }

        //validate content
        const contentError = validateContent(content);
        if (contentError) {
            return res.status(400).json({ message: contentError });
        }

        const post = await Post.findById(postId);

        if (!post) {
            return res.status(404).json({ message: 'Post not found' });
        }

        // Validate parent comment IF PROVIDED
        if (parentCommentId) {

            if (!isValidId(parentCommentId)) {
                return res.status(400).json({ message: 'Invalid parent comment ID' });
            }

            const parent = await Comment.findById(parentCommentId);

            if (!parent) {
                return res.status(404).json({
                    message: 'Parent comment not found'
                });
            }

            if (parent.postId.toString() !== postId) {
                return res.status(400).json({
                    message: 'Parent comment belongs to another post'
                });
            }
        }

        const comment = await Comment.create({
            content: content.trim(),
            authorId,
            postId,
            parentCommentId: parentCommentId || null
        });
        await Post.findByIdAndUpdate(postId, { $inc: { commentCount: 1 } });
        return res.status(201).json({ message: 'Comment created successfully', comment });

    } catch (error) {
        console.error('Create comment error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
});


//Get comment endpoint
/**
 * @swagger
 * /api/posts/{postId}/comments:
 *   get:
 *     summary: Get the comments of a post
 *     tags: [Comments]
 *     description: >
 *       Oldest first, as a flat list. The frontend uses parentCommentId to build the threads.
 *     parameters:
 *       - $ref: '#/components/parameters/PostId'
 *       - $ref: '#/components/parameters/Page'
 *       - in: query
 *         name: limit
 *         description: Comments per page
 *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
 *     responses:
 *       200:
 *         description: One page of comments
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 comments:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Comment' }
 *                 page: { type: integer, example: 1 }
 *                 limit: { type: integer, example: 20 }
 *                 total: { type: integer, example: 45 }
 *                 totalPages: { type: integer, example: 3 }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       404: { $ref: '#/components/responses/PostNotFound' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.get('/posts/:postId/comments', async (req, res) => {
    try {
        const postId = req.params.postId;

        if (!isValidId(postId)) {
            return res.status(400).json({ message: 'Invalid post ID' });
        }

        //1)fetch post
        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({ message: 'Post not found' });
        }

        // (added) pagination params
        const page = Math.max(parseInt(req.query.page) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);

        //2)get all comments (now paginated, sorted oldest first, with author info)
        const [comments, total] = await Promise.all([
            Comment.find({ postId: postId })
                .sort({ createdAt: 1 }) 
                .skip((page - 1) * limit)
                .limit(limit)
                .populate('authorId', 'username avatar') // adjust to your User fields
                .lean(),
            Comment.countDocuments({ postId: postId })
        ]);

        return res.status(200).json({
            comments,
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
        });

    } catch (error) {
        console.error('Get comments error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
});


//Edit comment endpoint
/**
 * @swagger
 * /api/posts/{postId}/comments/{commentId}:
 *   put:
 *     summary: Edit my comment
 *     tags: [Comments]
 *     description: >
 *       Limited to 200 requests per 15 minutes per user.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/PostId'
 *       - $ref: '#/components/parameters/CommentId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [content]
 *             properties:
 *               content: { type: string, maxLength: 1000, example: Nice post! }
 *     responses:
 *       200:
 *         description: Comment updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message: { type: string, example: Comment updated successfully }
 *                 comment: { $ref: '#/components/schemas/SavedComment' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/OwnCommentNotFound' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.put('/posts/:postId/comments/:commentId', requireAuth,userLimiter, async (req, res) => {
    try {
        const { postId, commentId } = req.params;
        const authorId = req.user.id;
        const { content } = req.body;

        if (!isValidId(postId) || !isValidId(commentId)) {
            return res.status(400).json({ message: 'Invalid post or comment ID' });
        }

        //Validate content
        const contentError = validateContent(content);
        if (contentError) {
            return res.status(400).json({ message: contentError });
        }

        // Find comment in MONGODB
        const comment = await Comment.findOne({ _id: commentId, postId: postId, authorId: authorId });
        //Findone is Mongoose function that lets us search MongoDB using any combination of conditions

        if (!comment) {
            return res.status(404).json({
                message: 'Comment not found or unauthorized'
            });
        }

        //Edit comment
        comment.content = content.trim();
        comment.isEdited = true;      // (added)
        comment.editedAt = new Date(); // (added)
        await comment.save();
        return res.status(200).json({ message: 'Comment updated successfully', comment });

    } catch (error) {
        console.error('Edit comment error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
});


//Delete comment endpoint
/**
 * @swagger
 * /api/posts/{postId}/comments/{commentId}:
 *   delete:
 *     summary: Delete my comment and all its replies
 *     tags: [Comments]
 *     description: >
 *       Limited to 200 requests per 15 minutes per user.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/PostId'
 *       - $ref: '#/components/parameters/CommentId'
 *     responses:
 *       200:
 *         description: Comment deleted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message: { type: string, example: Comment and all its replies deleted successfully }
 *                 deletedCount: { type: integer, example: 3 }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/OwnCommentNotFound' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.delete('/posts/:postId/comments/:commentId', requireAuth, userLimiter, async (req, res) => {
    try {
        const { postId, commentId } = req.params;
        const authorId = req.user.id;

        if (!isValidId(postId) || !isValidId(commentId)) {
            return res.status(400).json({ message: 'Invalid post or comment ID' });
        }

        //1)find comment
        const comment = await Comment.findOne({
            _id: commentId,
            postId: postId,
            authorId: authorId
        });

        if (!comment) {
            return res.status(404).json({ message: 'Comment not found or unauthorized' });
        }

        //2)delete all replies recursively
        // (changed) instead of recursing one query per reply, collect all descendant IDs level by level
        const toDelete = [comment._id];
        let frontier = [comment._id];

        while (frontier.length) {
            const children = await Comment.find(
                { parentCommentId: { $in: frontier }, postId: postId },
                '_id'
            ).lean();

            frontier = children.map(c => c._id);
            toDelete.push(...frontier);
        }

        //3)delete replies first, then parent comment
        // (changed) now done in a single query: parent + all replies together
        const result = await Comment.deleteMany({ _id: { $in: toDelete } });
        await Post.findByIdAndUpdate(postId, { $inc: { commentCount: -result.deletedCount } }); 
        return res.status(200).json({
            message: 'Comment and all its replies deleted successfully',
            deletedCount: result.deletedCount
        });

    } catch (error) {
        console.error('Delete comment error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
});

module.exports = router;