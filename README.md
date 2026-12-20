# Reddit Clone

A full-stack Reddit-inspired social platform where users can create posts, interact through comments and voting, explore communities, and engage in discussions. The application also integrates **AI-powered post summarization** using Google Gemini to help users understand lengthy posts more efficiently.

**Live Demo:** https://webproject-seven-ebon.vercel.app/

## Features

- **User Authentication:** Account registration, login, and authenticated access using JWT.
- **Communities:** Create and explore communities and participate in topic-based discussions.
- **Posts:** Create and manage posts within the platform.
- **Voting System:** Upvote and downvote posts.
- **Nested Comments:** Support threaded discussions with replies to existing comments.
- **AI-Powered Summarization:** Generate contextual summaries of lengthy posts using Google Gemini.
- **Feed Pagination:** Load posts in paginated batches for a more manageable browsing experience.
- **Rate Limiting:** Protect API endpoints against excessive requests.
- **API Documentation:** Explore and test backend endpoints through Swagger UI.

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React, JavaScript, Vite |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Tokens (JWT), bcryptjs |
| AI Integration | Google Gemini API |
| Image Storage | Cloudinary |
| API Testing | Postman |
| API Documentation | Swagger UI |
| Deployment | Vercel, Railway |

## Application Architecture

The application follows a client-server architecture:

1. **Frontend:** React provides the user interface and communicates with the backend through HTTP requests.
2. **Backend:** Node.js and Express.js handle API requests, authentication, business logic, and application functionality.
3. **Database:** MongoDB stores application data, including users, communities, posts, votes, and comments.
4. **AI Integration:** The backend communicates with Google Gemini to generate post summaries. Generated summaries are stored with their corresponding posts to avoid unnecessary repeated API calls.

## Project Structure

```text
reddit_clone_project/
│
├── backend/
│   ├── config/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── index.html
│   └── package.json
│
├── postman/
├── .postman/
│
└── README.md
```

## Getting Started

Follow these steps to run the project locally.

### Prerequisites

- Node.js and npm
- MongoDB database (local or MongoDB Atlas)
- Google Gemini API key
- Cloudinary account (for image uploads)

### 1. Clone the Repository

```bash
git clone https://github.com/janagoharyy/reddit_clone_project.git

cd reddit_clone_project
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` directory:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
GEMINI_API_KEY=your_gemini_api_key

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

Start the backend development server:

```bash
npm run dev
```

The backend will run on:

```text
http://localhost:5000
```

### 3. Frontend Setup

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
npm install
```

Create a `.env` file inside the `frontend` directory:

```env
VITE_API_URL=http://localhost:5000
```

Start the frontend development server:

```bash
npm run dev
```

Vite will provide a local URL, typically:

```text
http://localhost:5173
```

### 4. API Documentation

Once the backend is running, access the interactive Swagger documentation at:

```text
http://localhost:5000/api-docs
```

## AI-Powered Post Summarization

The application integrates the Google Gemini API to generate contextual summaries of user-created posts.

The implementation includes:

- Retrieving the requested post from MongoDB.
- Checking whether the post contains text that can be summarized.
- Reusing previously generated summaries when available.
- Generating summaries with length adapted to the original post.
- Saving generated summaries in MongoDB for subsequent requests.
- Applying rate limiting to control AI requests.

This integration allows users to understand lengthy discussions without having to read every word.

## Deployment

The application is deployed using:

- **Frontend:** Vercel
- **Backend:** Railway
- **Database:** MongoDB

**Live Application:** https://webproject-seven-ebon.vercel.app/

For local development, configure the frontend API URL to point to your local backend server.

## Team

Developed collaboratively by a team of three as part of a Web Development university project.
