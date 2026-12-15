import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchUsers } from '../api/endpoints';
import { errMsg } from '../api/client';

export default function SearchBar() {
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);

  const searchRef = useRef(null);
  const navigate = useNavigate();

  // Search automatically when the user types
  useEffect(() => {
    const value = query.trim();

    setUsers([]);
    setError('');

    if (!value) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const timer = setTimeout(async () => {
      try {
        const res = await searchUsers(value);

        if (!cancelled) {
          setUsers(
            Array.isArray(res.data)
              ? res.data
              : res.data.users || []
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(errMsg(err));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (
        searchRef.current &&
        !searchRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener(
        'mousedown',
        handleClickOutside
      );
    };
  }, []);

  // Open the selected user's profile
  function selectUser(user) {
    const id = user.id || user._id;

    if (!id) return;

    setQuery('');
    setUsers([]);
    setOpen(false);

    navigate(`/users/${id}`);
  }

  return (
    <div className="navbar-search" ref={searchRef}>

      <input
        type="search"
        className="navbar-search-input"
        placeholder="Search users..."
        aria-label="Search users"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
        }}
      />

      {open && query.trim() && (
        <div className="navbar-search-dropdown">

          <div className="search-heading">Users</div>

          {loading && (
            <p className="search-message">Searching...</p>
          )}

          {error && (
            <p className="search-message error">{error}</p>
          )}

          {!loading && !error && users.length === 0 && (
            <p className="search-message">No users found.</p>
          )}

          {!loading && !error && users.map((user) => (
            <button
              type="button"
              key={user.id || user._id}
              className="search-user-item"
              onClick={() => selectUser(user)}
            >

              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt=""
                  className="search-avatar"
                />
              ) : (
                <div className="search-avatar-placeholder">
                  {user.username?.charAt(0).toUpperCase()}
                </div>
              )}

              <div className="search-user-info">
                <strong>
                  {user.displayName || user.username}
                </strong>

                <span>u/{user.username}</span>
              </div>

            </button>
          ))}

        </div>
      )}

    </div>
  );
}