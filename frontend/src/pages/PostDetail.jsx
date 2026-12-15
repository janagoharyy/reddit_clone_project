import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import VoteButtons from '../components/VoteButtons';
import Comments from '../components/Comments';
import ConfirmModal from '../components/ConfirmModal';
import { useAuth } from '../context/AuthContext';
import {
  getPost,
  editPost,
  deletePost,
  generateSummary,
  getCommunity,
  removeCommunityPost
} from '../api/endpoints';
import { errMsg } from '../api/client';
import { timeAgo, idOf, nameOf } from '../utils';

export default function PostDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [community, setCommunity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [editError, setEditError] = useState('');

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // AI summary states
  const [summary, setSummary] = useState('');
  const [showSummary, setShowSummary] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState('');

  // Retrieve post and community information
  useEffect(() => {
    setLoading(true);
    setError('');
    setCommunity(null);
    setSummary('');
    setShowSummary(false);
    setSummaryError('');
    setEditing(false);
    setEditError('');
    setDeleteError('');
    setConfirmDelete(false);
    setConfirmRemove(false);

    getPost(id)
      .then(async (res) => {
        setPost(res.data);

        try {
          const c = await getCommunity(
            idOf(res.data.communityId)
          );

          setCommunity(c.data);

        } catch {
          /* Community information is optional */
        }
      })
      .catch((err) => setError(errMsg(err)))
      .finally(() => setLoading(false));

  }, [id]);

  if (loading) return <p className="muted">Loading...</p>;

  if (error) return <div className="error">{error}</div>;

  if (!post) return null;

  // Post author and ownership
  const authorId = idOf(post.authorId);

  const mine =
    !!user &&
    !!authorId &&
    String(authorId) === String(user.id);

  const author = nameOf(post.authorId);

  // Community moderator permissions
  const isModerator = !!(
    user &&
    community &&
    String(community.moderatorId) === String(user.id)
  );

  // Moderator removes another user's post
  async function handleModRemove() {
    try {
      await removeCommunityPost(
        community._id,
        post._id
      );

      navigate(`/community/${community.name}`);

    } catch (err) {
      setConfirmRemove(false);
      setDeleteError(errMsg(err));
    }
  }

  // Start editing
  function startEdit() {
    setTitle(post.title);
    setContent(post.content);
    setEditError('');
    setEditing(true);
  }

  // Save edited post
  async function saveEdit(e) {
    e.preventDefault();

    try {
      const res = await editPost(post._id, {
        title,
        content
      });

      setPost(res.data);
      setSummary('');
      setShowSummary(false);
      setEditing(false);

    } catch (err) {
      setEditError(errMsg(err));
    }
  }

  // Author deletes their own post
  async function handleDelete() {
    try {
      await deletePost(post._id);
      navigate('/');

    } catch (err) {
      setConfirmDelete(false);
      setDeleteError(errMsg(err));
    }
  }

  // Generate AI summary
  async function handleSummary() {

    if (summary) {
      return setShowSummary(!showSummary);
    }

    setSummaryLoading(true);
    setSummaryError('');

    try {
      const res = await generateSummary(post._id);

      setSummary(res.data.summary);
      setShowSummary(true);

    } catch (err) {
      setSummaryError(errMsg(err));

    } finally {
      setSummaryLoading(false);
    }
  }

  return (
    <div>

      <article className="card post-card">

        <VoteButtons post={post} />

        <div className="post-body">

          <div className="meta">

            {/* Community link */}
            {community && (
              <Link
                to={`/community/${community.name}`}
                className="community-link"
              >
                c/{community.name}
              </Link>
            )}

            {/* Clickable author username */}
            {author && (
              <span>
                {" · "}

                {authorId ? (
                  <Link
                    to={`/users/${authorId}`}
                    className="author-link"
                  >
                    u/{author}
                  </Link>
                ) : (
                  <span>u/{author}</span>
                )}

              </span>
            )}

            {/* Post creation date */}
            <span> · {timeAgo(post.createdAt)}</span>

          </div>

          {/* Edit or display post */}
          {editing ? (

            <form onSubmit={saveEdit}>

              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />

              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={8}
                required
              />

              {editError && (
                <div className="error">{editError}</div>
              )}

              <div className="row">

                <button className="btn btn-small">
                  Save
                </button>

                <button
                  type="button"
                  className="btn btn-ghost btn-small"
                  onClick={() => setEditing(false)}
                >
                  Cancel
                </button>

              </div>

            </form>

          ) : (

            <>

              {/* Post title */}
              <h2 className="post-heading">
                {post.title}
              </h2>

              {/* Post content */}
              <p className="post-content">
                {post.content}
              </p>

              {/* Post image */}
              {post.image && (
                <img
                  className="post-image"
                  src={post.image}
                  alt="Post attachment"
                />
              )}

              {/* Post video */}
              {post.video && (
                <video
                  className="post-video"
                  src={post.video}
                  controls
                  preload="metadata"
                />
              )}

            </>

          )}

          {/* Post actions */}
          {!editing && (

            <div className="row">

              {/* AI summary button */}
              {user && (
                <button
                  className="btn btn-ghost btn-small"
                  onClick={handleSummary}
                  disabled={summaryLoading}
                >
                  {summaryLoading
                    ? 'Summarizing...'
                    : summary
                      ? showSummary
                        ? 'Hide summary'
                        : 'Show summary'
                      : '✨ AI summary'}
                </button>
              )}

              {/* Edit own post */}
              {mine && (
                <button
                  className="btn btn-ghost btn-small"
                  onClick={startEdit}
                >
                  Edit
                </button>
              )}

              {/* Delete own post */}
              {mine && (
                <button
                  className="btn btn-danger btn-small"
                  onClick={() => setConfirmDelete(true)}
                >
                  Delete
                </button>
              )}

              {/* Moderator removes other users' posts */}
              {isModerator && !mine && (
                <button
                  className="btn btn-danger btn-small"
                  onClick={() => setConfirmRemove(true)}
                >
                  Remove (moderator)
                </button>
              )}

            </div>

          )}

          {deleteError && (
            <div className="error">{deleteError}</div>
          )}

          {summaryError && (
            <div className="error">{summaryError}</div>
          )}

          {/* Display AI summary */}
          {summary && showSummary && (
            <div className="summary">
              <strong>AI summary</strong>
              <p>{summary}</p>
            </div>
          )}

        </div>

      </article>

      {/* Comments with moderator permissions */}
      <Comments
        postId={post._id}
        communityId={community?._id}
        isModerator={isModerator}
      />

      {/* Author delete confirmation */}
      {confirmDelete && (
        <ConfirmModal
          title="Delete this post?"
          message="Its comments and votes will be deleted too. This can't be undone."
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(false)}
        />
      )}

      {/* Moderator removal confirmation */}
      {confirmRemove && (
        <ConfirmModal
          title="Remove this post?"
          message={`It will be removed from c/${community?.name}. This can't be undone.`}
          confirmLabel="Remove"
          onConfirm={handleModRemove}
          onCancel={() => setConfirmRemove(false)}
        />
      )}

    </div>
  );
}