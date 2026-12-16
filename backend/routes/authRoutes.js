const express = require("express");
const router = express.Router();
const { register,login,logout} = require("../controllers/authController");

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Create an account
 *     tags: [Auth]
 *     description: >
 *       The username and email must be unique (capital letters are ignored).
 *       Limited to 4 failed requests per 15 minutes per IP, shared with login.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [username, email, password]
 *             properties:
 *               username: { type: string, minLength: 3, maxLength: 20, description: 'Letters, numbers and underscores', example: omar_99 }
 *               email: { type: string, example: omar@test.com }
 *               password: { type: string, minLength: 6, example: secret123 }
 *     responses:
 *       201:
 *         description: Account created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message: { type: string, example: User registered successfully }
 *                 user: { $ref: '#/components/schemas/PrivateUser' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       409: { $ref: '#/components/responses/UserTaken' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.post("/register", register);
/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Log in and get a token
 *     tags: [Auth]
 *     description: >
 *       The token is valid for 7 days.
 *       Limited to 4 failed requests per 15 minutes per IP, shared with register.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [identifier, password]
 *             properties:
 *               identifier: { type: string, description: Username or email, example: omar_99 }
 *               password: { type: string, example: secret123 }
 *     responses:
 *       200:
 *         description: Logged in
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message: { type: string, example: Login successful }
 *                 token: { type: string, description: JWT to send in the Authorization header }
 *                 user: { $ref: '#/components/schemas/PrivateUser' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/WrongLogin' }
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 *       500: { $ref: '#/components/responses/ServerError' }
 */
router.post("/login", login);
/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Log out
 *     tags: [Auth]
 *     description: >
 *       The server does not store tokens, so the frontend logs the user out by deleting its token.
 *     responses:
 *       200:
 *         description: Logged out
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Message'
 *       429: { $ref: '#/components/responses/TooManyRequests' }
 */
router.post("/logout", logout);

module.exports = router;
