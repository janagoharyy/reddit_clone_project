import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { votePost, removeVote } from '../api/endpoints';
import { errMsg } from '../api/client';

// Prefers post.myVote from the server (if the post routes return it).
// Falls back to localStorage, which is only a cache and is corrected by server responses.
export default function VoteButtons({ post }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const key = `vote:${user?.id}:${post._id}`;

  const [score, setScore] = useState(post.score || 0);
  const [myVote, setMyVote] = useState(() =>
    typeof post.myVote === 'number'
      ? post.myVote
      : Number(localStorage.getItem(key)) || 0
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // synchronous lock: state updates are async, so a fast double click could slip past `busy`
  const lockRef = useRef(false);

  const remember = (v) => {
    try {
      if (v === 0) localStorage.removeItem(key);
      else localStorage.setItem(key, String(v));
    } catch { /* storage unavailable */ }
  };

  async function vote(type) {
    if (!user) return navigate('/login');
    if (lockRef.current) return;
    lockRef.current = true;
    setBusy(true);
    setError('');

    const prevVote = myVote;
    const prevScore = score;

    try {
      let res;

      if (prevVote === type) {
        // clicking the same arrow again removes the vote
        setMyVote(0);
        setScore(prevScore - type);
        res = await removeVote(post._id);
        remember(0);
      } else {
        setMyVote(type);
        setScore(prevScore - prevVote + type);
        res = await votePost(post._id, type);
        remember(type);
      }

      // the server's score is the source of truth
      if (typeof res?.data?.score === 'number') setScore(res.data.score);

    } catch (err) {
      if (err.response?.status === 404 && prevVote === type) {
        // server has no vote to remove: UI was out of sync, so treat it as removed
        setMyVote(0);
        setScore(prevScore - prevVote);
        remember(0);
      } else {
        // revert and show why it failed
        setMyVote(prevVote);
        setScore(prevScore);
        setError(errMsg(err));
      }
    } finally {
      lockRef.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="votes">
      <button
        className={`vote-btn ${myVote === 1 ? 'up' : ''}`}
        onClick={() => vote(1)}
        disabled={busy}
        aria-label="Upvote"
      >▲</button>

      <span className="score">{score}</span>

      <button
        className={`vote-btn ${myVote === -1 ? 'down' : ''}`}
        onClick={() => vote(-1)}
        disabled={busy}
        aria-label="Downvote"
      >▼</button>

      {error && <span className="vote-error" title={error}>!</span>}
    </div>
  );
}