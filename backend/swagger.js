// Builds the API documentation shown at /api-docs.
// The shared parts (schemas, parameters, responses) are defined here once.
// Each endpoint is described in an @swagger comment above its route in /routes.
const path = require('path');
const swaggerJsdoc = require('swagger-jsdoc');

const ID_EXAMPLE = '6b098055e5dc519b422e6df5';

// every error in this API has the same shape: { "message": "..." }
const messageResponse = (description, example) => ({
    description,
    content: {
        'application/json': {
            schema: { $ref: '#/components/schemas/Message' },
            example: { message: example }
        }
    }
});

const idParam = (name, description) => ({
    in: 'path',
    name,
    required: true,
    description,
    schema: { type: 'string', example: ID_EXAMPLE }
});

const id = { type: 'string', example: ID_EXAMPLE };
const date = { type: 'string', format: 'date-time' };

const publicUserFields = {
    id,
    username: { type: 'string', example: 'omar_99' },
    displayName: { type: 'string', example: 'Omar' },
    bio: { type: 'string', example: 'CS student' },
    avatar: { type: 'string', description: 'Base64 image, or an empty string' },
    createdAt: date
};

const postFields = {
    _id: id,
    title: { type: 'string', example: 'My first post' },
    content: { type: 'string', example: 'Hello everyone' },
    communityId: id,
    image: { type: 'string', description: 'Cloudinary URL, only if an image was uploaded' },
    video: { type: 'string', description: 'Cloudinary URL, only if a video was uploaded' },
    mediaPublicId: { type: 'string', description: 'Cloudinary id, used to delete the media' },
    score: { type: 'integer', example: 12 },
    commentCount: { type: 'integer', example: 3 },
    summary: { type: 'string', description: 'Saved AI summary, only if one was generated' },
    createdAt: date,
    updatedAt: date
};

const commentFields = {
    _id: id,
    content: { type: 'string', example: 'Nice post!' },
    postId: id,
    parentCommentId: {
        type: 'string',
        nullable: true,
        example: null,
        description: 'The comment this one replies to, or null for a top-level comment'
    },
    isEdited: { type: 'boolean', example: false },
    editedAt: { type: 'string', format: 'date-time', nullable: true, example: null },
    createdAt: date,
    updatedAt: date
};

const communityFields = {
    _id: id,
    name: { type: 'string', example: 'webdev' },
    description: { type: 'string', example: 'All about web development' },
    moderatorId: id,
    memberCount: { type: 'integer', example: 25 },
    image: { type: 'string', example: '' },
    createdAt: date
};

const options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'Reddit Clone API',
            version: '1.0.0',
            description:
                'To test endpoints that have a lock: run **POST /api/auth/login**, copy the `token` ' +
                'from the response, click **Authorize** and paste it (without the word Bearer).\n\n' +
                'All /api endpoints share a limit of 300 requests per 15 minutes per IP. ' +
                'Endpoints with a stricter limit mention it in their description.'
        },
        servers: [{ url: '/', description: 'This server' }],
        tags: [
            { name: 'Auth', description: 'Register, log in and log out' },
            { name: 'Users', description: 'Profiles and user search' },
            { name: 'Communities', description: 'Create, search, join and leave communities' },
            { name: 'Moderation', description: "Actions only the community's moderator can do" },
            { name: 'Posts', description: 'Feed, community posts, create, edit and delete' },
            { name: 'Votes', description: 'Upvote and downvote posts' },
            { name: 'Comments', description: 'Comments and nested replies' },
            { name: 'AI', description: 'Post summaries' }
        ],
        components: {
            securitySchemes: {
                bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
            },
            parameters: {
                PostId: idParam('postId', 'Post ID'),
                PostIdAsId: idParam('id', 'Post ID'),
                CommentId: idParam('commentId', 'Comment ID'),
                CommunityId: idParam('id', 'Community ID'),
                Page: {
                    in: 'query',
                    name: 'page',
                    description: 'Page number, starting from 1',
                    schema: { type: 'integer', minimum: 1, default: 1 }
                },
                PostLimit: {
                    in: 'query',
                    name: 'limit',
                    description: 'Posts per page',
                    schema: { type: 'integer', minimum: 1, maximum: 50, default: 10 }
                }
            },
            schemas: {
                Message: { type: 'object', properties: { message: { type: 'string' } } },
                PublicUser: { type: 'object', properties: publicUserFields },
                PrivateUser: {
                    type: 'object',
                    description: 'Same as PublicUser plus the email. Only sent to the user themselves.',
                    properties: {
                        ...publicUserFields,
                        email: { type: 'string', example: 'omar@test.com' }
                    }
                },
                PostAuthor: {
                    type: 'object',
                    properties: {
                        _id: id,
                        username: publicUserFields.username,
                        displayName: publicUserFields.displayName,
                        avatar: publicUserFields.avatar
                    }
                },
                CommentAuthor: {
                    type: 'object',
                    properties: {
                        _id: id,
                        username: publicUserFields.username,
                        avatar: publicUserFields.avatar
                    }
                },
                Post: {
                    type: 'object',
                    description: "A post with its author's details",
                    properties: {
                        ...postFields,
                        authorId: { $ref: '#/components/schemas/PostAuthor' }
                    }
                },
                NewPost: {
                    type: 'object',
                    description: 'A post that was just created. authorId is only the ID.',
                    properties: { ...postFields, authorId: id }
                },
                Comment: {
                    type: 'object',
                    description: "A comment with its author's details",
                    properties: {
                        ...commentFields,
                        authorId: { $ref: '#/components/schemas/CommentAuthor' }
                    }
                },
                SavedComment: {
                    type: 'object',
                    description: 'A comment that was just created or edited. authorId is only the ID.',
                    properties: { ...commentFields, authorId: id }
                },
                Community: { type: 'object', properties: communityFields },
                CommunityWithMembership: {
                    type: 'object',
                    properties: {
                        ...communityFields,
                        isMember: { type: 'boolean', description: 'Whether the logged-in user joined it' }
                    }
                },
                MembershipResult: {
                    type: 'object',
                    properties: {
                        joined: { type: 'boolean' },
                        memberCount: { type: 'integer', example: 26 }
                    }
                }
            },
            responses: {
                BadRequest: messageResponse('Invalid ID or invalid input', 'Invalid post ID'),
                Unauthorized: messageResponse('Not logged in, or the token is invalid or expired', 'Unauthorized'),
                WrongLogin: messageResponse('Wrong username, email or password', 'Invalid username, email or password'),
                NotModerator: messageResponse('The user is not the moderator of this community', 'Only the moderator can do this'),
                UserNotFound: messageResponse('User not found', 'User not found'),
                PostNotFound: messageResponse('Post not found', 'Post not found'),
                OwnPostNotFound: messageResponse('Post not found, or it belongs to another user', 'Post not found'),
                VoteNotFound: messageResponse('Post not found, or the user has not voted on it', 'Vote not found'),
                OwnCommentNotFound: messageResponse('Comment not found, or it belongs to another user', 'Comment not found or unauthorized'),
                CommunityNotFound: messageResponse('Community not found', 'Community not found'),
                NotInCommunity: messageResponse('The community was not found, or the item is not in it', 'Post not found in this community'),
                UserTaken: messageResponse('The username or email is already used', 'Username already exists'),
                CommunityNameTaken: messageResponse('The community name is already used', 'Community name already taken'),
                CannotSummarize: messageResponse('The post has no text, or it cannot be summarized', 'Post has no content to summarize'),
                AiUnavailable: messageResponse('Gemini failed to answer', 'AI service is currently unavailable'),
                TooManyRequests: messageResponse('Rate limit reached', 'Too many requests from this IP, please try again later'),
                ServerError: messageResponse('Unexpected server error', 'Internal server error')
            }
        }
    },
    // forward slashes are needed for this pattern to work on Windows
    apis: [path.join(__dirname, 'routes', '*.js').replace(/\\/g, '/')],
    failOnErrors: true // a mistake in a comment stops the server with a clear error
};

module.exports = swaggerJsdoc(options);
