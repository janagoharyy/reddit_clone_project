require('dotenv').config();

const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');
const connectDB = require('./config/db');
const postRoutes = require('./routes/postRoutes');
const voteRoutes = require('./routes/voteRoutes');
const communityRoutes = require('./routes/communityRoutes');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const aiRoutes = require('./routes/aiRoutes');
const commentRoutes = require('./routes/commentRoutes');
const { globalLimiter, authLimiter } = require('./middleware/rateLimiters');
const app = express();

app.use(cors());
app.use(express.json());

const attachUser = require('./middleware/attachUser');
app.use(attachUser);
app.set('trust proxy', 1);
//if i deploy my app, requests will come from proxy which will make all users appear as one and share same rate limit
//thats why ineed to trust proxy and reads real ip address
app.use('/api', globalLimiter);
app.use('/api/auth', authLimiter);
// API documentation page
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customSiteTitle: 'Reddit Clone API',
    swaggerOptions: { persistAuthorization: true }
}));
app.use('/api/posts', postRoutes);
app.use('/api/posts', voteRoutes);
app.use('/api/communities', communityRoutes);
app.use('/api/auth', authRoutes);
app.use('/api', commentRoutes);
app.use('/api/users', userRoutes);
app.use('/api/ai', aiRoutes);

app.get('/', (req, res) => {
    res.send('Reddit Clone Backend is running!');
});

const PORT = process.env.PORT || 5000;

console.log('About to connect to MongoDB...');

connectDB()
    .then(() => {
        console.log('Database connection completed!');
        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    })
    .catch((error) => {
        console.error('Server startup failed:', error.message);
    });