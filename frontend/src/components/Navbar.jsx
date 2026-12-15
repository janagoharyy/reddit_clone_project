import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SearchBar from './SearchBar';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">

        <Link to="/" className="brand">
          reddit<span>clone</span>
        </Link>

        <nav>
          <Link to="/">Home</Link>

          <Link to="/communities">Communities</Link>

          {user && (
            <Link to="/create" className="btn btn-small">
              + New post
            </Link>
          )}
        </nav>

        {user && <SearchBar />}

        <div className="navbar-user">
          {user ? (
            <>
              <Link to="/profile" className="muted">
                u/{user.username}
              </Link>

              <button
                className="btn btn-ghost btn-small"
                onClick={handleLogout}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="btn btn-ghost btn-small"
              >
                Log in
              </Link>

              <Link to="/register" className="btn btn-small">
                Sign up
              </Link>
            </>
          )}
        </div>

      </div>
    </header>
  );
}