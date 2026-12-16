const express = require ("express");
const router = express.Router();

const protect = require ("../middleware/authMiddleware");

const {
     getMyProfile,
    getUserProfile,
    updateProfile,
    searchUsers
} = require("../controllers/userController");
//protect only when accessing my own profile
/**
 * @swagger
 * /api/users/me:
 *   get:
 *     summary: Get my profile
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: The logged-in user
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user: { $ref: '#/components/schemas/PrivateUser' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.get("/me", protect, getMyProfile);

/**
 * @swagger
 * /api/users/me:
 *   put:
 *     summary: Edit my profile
 *     tags: [Users]
 *     description: >
 *       Send only the fields to change.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               username: { type: string, minLength: 3, maxLength: 20, example: omar_99 }
 *               displayName: { type: string, maxLength: 30, example: Omar }
 *               bio: { type: string, maxLength: 300, example: CS student }
 *               avatar: { type: string, description: 'Base64 JPEG, PNG or WEBP data URL up to 70 KB, or an empty string to remove it', example: '' }
 *     responses:
 *       200:
 *         description: Profile updated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message: { type: string, example: Profile updated successfully }
 *                 user: { $ref: '#/components/schemas/PrivateUser' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       409: { $ref: '#/components/responses/UserTaken' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.put("/me", protect, updateProfile);

/**
 * @swagger
 * /api/users/search:
 *   get:
 *     summary: Search for users
 *     tags: [Users]
 *     description: >
 *       Searches usernames and display names. Returns up to 20 users.
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         description: Search text
 *         schema: { type: string, example: omar }
 *     responses:
 *       200:
 *         description: Matching users
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 users:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/PublicUser' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.get("/search", searchUsers);

/**
 * @swagger
 * /api/users/{id}:
 *   get:
 *     summary: Get a user's public profile
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: User ID
 *         schema: { type: string, example: 6b098055e5dc519b422e6df5 }
 *     responses:
 *       200:
 *         description: The user
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user: { $ref: '#/components/schemas/PublicUser' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       404: { $ref: '#/components/responses/UserNotFound' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.get("/:id", getUserProfile);

module.exports = router;