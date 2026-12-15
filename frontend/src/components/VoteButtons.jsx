import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { votePost, removeVote } from '../api/endpoints';
import { errMsg } from '../api/client';

//The backend has no "what did I vote?" endpoint, so the user's own vote is remembered in localStorage.
export default function VoteButtons({ post }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const key = `vote:${user?.id}:${post._id}`;

  const [score, setScore] = useState(post.score || 0);
  const [myVote, setMyVote] = useState(() => Number(localStorage.getItem(key)) || 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function vote(type) {
    if (!user) return navigate('/login');
    if (busy) return;
    setBusy(true);
    setError('');
    const prevVote = myVote;
    const prevScore = score;
    try {
      if (prevVote === type) {
        //clicking the same arrow again removes the vote
        setMyVote(0);
        setScore(prevScore - type);
        await removeVote(post._id);
        localStorage.removeItem(key);
      } else {
        setMyVote(type);
        setScore(prevScore - prevVote + type);
        await votePost(post._id, type);
        localStorage.setItem(key, String(type));
      }
    } catch (err) {
      //revert and show why it failed
      setMyVote(prevVote);
      setScore(prevScore);
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="votes">
      <button className={`vote-btn ${myVote === 1 ? 'up' : ''}`} onClick={() => vote(1)} aria-label="Upvote">▲</button>
      <span className="score">{score}</span>
      <button className={`vote-btn ${myVote === -1 ? 'down' : ''}`} onClick={() => vote(-1)} aria-label="Downvote">▼</button>
      {error && <span className="vote-error" title={error}>!</span>}
    </div>
  );
}
