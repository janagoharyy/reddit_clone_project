import { useEffect, useState } from 'react';
import PostCard from '../components/PostCard';
import Pagination from '../components/Pagination';
import { getFeed } from '../api/endpoints';
import { errMsg } from '../api/client';

const LIMIT = 10;

export default function Feed() {
  const [posts, setPosts] = useState([]);
  const [sort, setSort] = useState('new');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    getFeed(sort, page, LIMIT)
      .then((res) => {
        setPosts(res.data);
        setError('');
      })
      .catch((err) => setError(errMsg(err)))
      .finally(() => setLoading(false));
  }, [sort, page]);

  return (
    <div>
      <div className="toolbar">
        <button className={`tab ${sort === 'new' ? 'active' : ''}`} onClick={() => { setSort('new'); setPage(1); }}>New</button>
        <button className={`tab ${sort === 'top' ? 'active' : ''}`} onClick={() => { setSort('top'); setPage(1); }}>Top</button>
      </div>

      {loading && <p className="muted">Loading posts...</p>}
      {error && <div className="error">{error}</div>}
      {!loading && !error && posts.length === 0 && <p className="muted">No posts yet.</p>}

      {!loading && posts.map((p) => (
        <PostCard key={p._id} post={p} />
      ))}

      <Pagination page={page} setPage={setPage} hasMore={posts.length === LIMIT} />
    </div>
  );
}