const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

const Post = require('../models/Post');
const Vote = require('../models/Vote');
const { voteLimiter } = require('../middleware/rateLimiters');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// makes sure the user is logged in
const requireAuth = (req, res, next) => {
    if (!req.user || !req.user.id) {
        return res.status(401).json({ message: 'Unauthorized' });
    }
    next();
};

/**
 * @swagger
 * /api/posts/{postId}/vote:
 *   put:
 *     summary: Upvote, downvote or switch my vote
 *     tags: [Votes]
 *     description: >
 *       Each user has at most one vote per post (enforced by a unique index on userId+postId).
 *       The vote is written with one atomic findOneAndUpdate that returns the previous vote,
 *       so the score change is computed from exactly one winner even under concurrent requests.
 *       Sending the same vote again changes nothing. Limited to 60 requests per minute per user.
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
 *         description: Vote saved. Returns the updated post score and my current vote.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message: { type: string }
 *                 score: { type: integer }
 *                 myVote: { type: integer, enum: [1, -1] }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/PostNotFound' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.put('/:postId/vote', requireAuth, voteLimiter, async (req, res) => {
    try {
        const { postId } = req.params;
        const userId = req.user.id;
        const { voteType } = req.body;

        if (!isValidId(postId)) {
            return res.status(400).json({ message: 'Invalid post ID' });
        }

        if (voteType !== 1 && voteType !== -1) {
            return res.status(400).json({ message: 'Invalid VoteType, must be 1 or -1' });
        }

        if (!(await Post.exists({ _id: postId }))) {
            return res.status(404).json({ message: 'Post not found' });
        }

        // Atomic: creates or updates the vote and returns the OLD document
        // (null when this is the user's first vote on the post).
        const upsertVote = () =>
            Vote.findOneAndUpdate(
                { userId, postId },
                { $set: { voteType } },
                { upsert: true, new: false }
            );

        let oldVote;
        try {
            oldVote = await upsertVote();
        } catch (err) {
            // Two first-time votes raced: the unique index rejected one insert.
            // Retry once; the document now exists so it becomes a normal update.
            if (err.code !== 11000) throw err;
            oldVote = await upsertVote();
        }

        const scoreChange = voteType - (oldVote ? oldVote.voteType : 0);

        const post = scoreChange !== 0
            ? await Post.findByIdAndUpdate(postId, { $inc: { score: scoreChange } }, { new: true })
            : await Post.findById(postId);

        if (!post) {
            return res.status(404).json({ message: 'Post not found' });
        }

        return res.status(200).json({
            message: 'Vote submitted successfully',
            score: post.score,
            myVote: voteType
        });

    } catch (error) {
        console.error('Vote error:', error);
        return res.status(500).json({ message: 'Server error' });
    }
});

/**
 * @swagger
 * /api/posts/{postId}/vote:
 *   delete:
 *     summary: Remove my vote
 *     tags: [Votes]
 *     description: >
 *       Uses an atomic findOneAndDelete, so only one of several concurrent requests
 *       removes the vote and adjusts the score.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/PostId'
 *     responses:
 *       200:
 *         description: Vote removed. Returns the updated post score.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message: { type: string }
 *                 score: { type: integer }
 *                 myVote: { type: integer, example: 0 }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/VoteNotFound' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.delete('/:postId/vote', requireAuth, voteLimiter, async (req, res) => {
    try {
        const { postId } = req.params;
        const userId = req.user.id;

        if (!isValidId(postId)) {
            return res.status(400).json({ message: 'Invalid post ID' });
        }

        // Atomic: only ONE request receives the deleted document.
        const oldVote = await Vote.findOneAndDelete({ userId, postId });

        if (!oldVote) {
            return res.status(404).json({ message: 'Vote not found' });
        }

        const post = await Post.findByIdAndUpdate(
            postId,
            { $inc: { score: -oldVote.voteType } },
            { new: true }
        );

        return res.status(200).json({
            message: 'Vote deleted successfully',
            score: post ? post.score : 0,
            myVote: 0
        });

    } catch (error) {
        console.error('Delete vote error:', error);
        return res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;