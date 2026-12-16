const router = require('express').Router();
const auth = require('../middleware/authMiddleware');
const isModerator = require('../middleware/isModerator');

const {
  createCommunity, searchCommunities, getMyCommunities, getCommunity,
  joinCommunity, leaveCommunity, updateCommunity, removePost, removeComment, deleteCommunity
} = require('../controllers/communityController');

/**
 * @swagger
 * /api/communities:
 *   post:
 *     summary: Create a community
 *     tags: [Communities]
 *     description: >
 *       The creator becomes the moderator and joins automatically.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string, minLength: 3, maxLength: 21, description: 'Letters, numbers, underscores and single spaces between words', example: Cats of Cairo }
 *               description: { type: string, maxLength: 500, example: All about web development }
 *               image: { type: string, example: '' }
 *     responses:
 *       201:
 *         description: Community created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Community'
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       409: { $ref: '#/components/responses/CommunityNameTaken' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.post('/', auth, createCommunity);
/**
 * @swagger
 * /api/communities:
 *   get:
 *     summary: Search for communities
 *     tags: [Communities]
 *     description: >
 *       Returns up to 20 communities, biggest first. Without q it returns the biggest ones.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: query
 *         name: q
 *         description: Part of the community name
 *         schema: { type: string, example: web }
 *     responses:
 *       200:
 *         description: Matching communities
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Community' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.get('/', auth, searchCommunities);
/**
 * @swagger
 * /api/communities/mine:
 *   get:
 *     summary: Get the communities I joined
 *     tags: [Communities]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: My communities
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Community' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.get('/mine', auth, getMyCommunities);   
/**
 * @swagger
 * /api/communities/{name}:
 *   get:
 *     summary: Get one community
 *     tags: [Communities]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         description: Community name or ID
 *         schema: { type: string, example: webdev }
 *     responses:
 *       200:
 *         description: The community
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CommunityWithMembership'
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/CommunityNotFound' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.get('/:name', auth, getCommunity);
/**
 * @swagger
 * /api/communities/{id}/join:
 *   post:
 *     summary: Join a community
 *     tags: [Communities]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/CommunityId'
 *     responses:
 *       200:
 *         description: Already a member (nothing changes)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MembershipResult'
 *       201:
 *         description: Joined
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MembershipResult'
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/CommunityNotFound' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.post('/:id/join', auth, joinCommunity);
/**
 * @swagger
 * /api/communities/{id}/join:
 *   delete:
 *     summary: Leave a community
 *     tags: [Communities]
 *     description: >
 *       The moderator cannot leave their own community (400).
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/CommunityId'
 *     responses:
 *       200:
 *         description: Left the community
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MembershipResult'
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/CommunityNotFound' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.delete('/:id/join', auth, leaveCommunity);
/**
 * @swagger
 * /api/communities/{id}:
 *   patch:
 *     summary: Edit a community
 *     tags: [Moderation]
 *     description: >
 *       Send only the fields to change.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/CommunityId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string, minLength: 3, maxLength: 21, example: Cats of Giza }
 *               description: { type: string, maxLength: 500, example: New description }
 *               image: { type: string, example: '' }
 *     responses:
 *       200:
 *         description: Community updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Community'
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/NotModerator' }
 *       404: { $ref: '#/components/responses/CommunityNotFound' }
 *       409: { $ref: '#/components/responses/CommunityNameTaken' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.patch('/:id', auth, isModerator, updateCommunity);
/**
 * @swagger
 * /api/communities/{id}/posts/{postId}:
 *   delete:
 *     summary: Remove a post from the community
 *     tags: [Moderation]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/CommunityId'
 *       - $ref: '#/components/parameters/PostId'
 *     responses:
 *       200:
 *         description: Post removed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Message'
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/NotModerator' }
 *       404: { $ref: '#/components/responses/NotInCommunity' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.delete('/:id/posts/:postId', auth, isModerator, removePost);
/**
 * @swagger
 * /api/communities/{id}/comments/{commentId}:
 *   delete:
 *     summary: Remove a comment and all its replies
 *     tags: [Moderation]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/CommunityId'
 *       - $ref: '#/components/parameters/CommentId'
 *     responses:
 *       200:
 *         description: Comment removed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message: { type: string, example: Comment removed }
 *                 removed: { type: integer, description: Number of comments deleted, example: 3 }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/NotModerator' }
 *       404: { $ref: '#/components/responses/NotInCommunity' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.delete('/:id/comments/:commentId', auth, isModerator, removeComment);
/**
 * @swagger
 * /api/communities/{id}:
 *   delete:
 *     summary: Delete a community
 *     tags: [Moderation]
 *     description: >
 *       Also deletes its posts, comments, votes and memberships.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/CommunityId'
 *     responses:
 *       200:
 *         description: Community deleted
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Message'
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/NotModerator' }
 *       404: { $ref: '#/components/responses/CommunityNotFound' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.delete('/:id', auth, isModerator, deleteCommunity);

module.exports = router;