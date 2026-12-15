import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import { useAuth } from './context/AuthContext';

import Login from './pages/Login';
import Register from './pages/Register';
import Feed from './pages/Feed';
import PostDetail from './pages/PostDetail';
import CreatePost from './pages/CreatePost';
import Communities from './pages/Communities';
import Community from './pages/Community';
import NotFound from './pages/NotFound';
import EditCommunity from './pages/EditCommunity';

// User profile pages
import Profile from './pages/Profile';
import EditProfile from './pages/EditProfile';
import UserProfile from './pages/UserProfile';

// Redirects to login if there is no logged-in user
function Protected({ children }) {
  const { user } = useAuth();

  return user
    ? children
    : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <>
      <Navbar />

      <main className="container">
        <Routes>

          {/* Main pages */}
          <Route path="/" element={<Feed />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Posts */}
          <Route
            path="/posts/:id"
            element={<PostDetail />}
          />

          <Route
            path="/create"
            element={
              <Protected>
                <CreatePost />
              </Protected>
            }
          />

          {/* Communities - colleague's original routes */}
          <Route
            path="/communities"
            element={
              <Protected>
                <Communities />
              </Protected>
            }
          />

          <Route
            path="/community/:name"
            element={
              <Protected>
                <Community />
              </Protected>
            }
          />

          <Route
            path="/community/:name/edit"
            element={
              <Protected>
                <EditCommunity />
              </Protected>
            }
          />

          {/* My Profile */}
          <Route
            path="/profile"
            element={
              <Protected>
                <Profile />
              </Protected>
            }
          />

          {/* Edit Profile */}
          <Route
            path="/profile/edit"
            element={
              <Protected>
                <EditProfile />
              </Protected>
            }
          />

          {/* Public User Profile */}
          <Route
            path="/users/:id"
            element={<UserProfile />}
          />

          {/* Page Not Found */}
          <Route path="*" element={<NotFound />} />

        </Routes>
      </main>
    </>
  );
}