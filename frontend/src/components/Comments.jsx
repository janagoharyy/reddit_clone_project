import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  getComments,
  createComment,
  editComment,
  deleteComment,
  removeCommunityComment
} from '../api/endpoints';
import { errMsg } from '../api/client';
import { timeAgo, idOf, nameOf } from '../utils';
import ConfirmModal from './ConfirmModal';

//turns the flat list from the API into a tree using parentCommentId
function buildTree(list) {
  const map = {};
  list.forEach((c) => (map[c._id] = { ...c, replies: [] }));

  const roots = [];

  list.forEach((c) => {
    const parent = c.parentCommentId
      ? map[idOf(c.parentCommentId)]
      : null;

    if (parent) parent.replies.push(map[c._id]);
    else roots.push(map[c._id]);
  });

  return roots;
}

function CommentForm({
  onSubmit,
  onCancel,
  placeholder,
  initial = '',
  submitLabel = 'Comment'
}) {
  const [text, setText] = useState(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handle(e) {
    e.preventDefault();

    if (!text.trim()) return;

    setBusy(true);
    setError('');

    try {
      await onSubmit(text.trim());
      setText('');
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handle} className="comment-form">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        maxLength={1000}
        rows={3}
      />

      {error && <div className="error">{error}</div>}

      <div className="row">
        <button
          className="btn btn-small"
          disabled={busy || !text.trim()}
        >
          {busy ? '...' : submitLabel}
        </button>

        {onCancel && (
          <button
            type="button"
            className="btn btn-ghost btn-small"
            onClick={onCancel}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

function CommentItem({
  comment,
  postId,
  depth,
  reload,
  communityId,
  isModerator
}) {
  const { user } = useAuth();

  const [replying, setReplying] = useState(false);
  const [editing, setEditing] = useState(false);

  const authorId = idOf(comment.authorId);
  const mine = user && authorId === user.id;
  const name = nameOf(comment.authorId) || 'user';

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  //Moderator removes other people's comments
  //Authors use their own Delete button
  const [confirmModRemove, setConfirmModRemove] = useState(false);
  const canModRemove = isModerator && !mine;

  //Delete own comment
  async function handleDelete() {
    try {
      await deleteComment(postId, comment._id);
      setConfirmDelete(false);
      reload();
    } catch (err) {
      setConfirmDelete(false);
      setDeleteError(errMsg(err));
    }
  }

  //Moderator removes a comment
  async function handleModRemove() {
    try {
      await removeCommunityComment(communityId, comment._id);
      setConfirmModRemove(false);
      reload();
    } catch (err) {
      setConfirmModRemove(false);
      setDeleteError(errMsg(err));
    }
  }

  return (
    <div className="comment">

      {/* Clickable author username */}
      <div className="meta">
        <strong>
          {authorId ? (
            <Link
              to={`/users/${authorId}`}
              className="author-link"
            >
              u/{name}
            </Link>
          ) : (
            <span>u/{name}</span>
          )}
        </strong>

        {" · "}{timeAgo(comment.createdAt)}

        {comment.isEdited && <span> · edited</span>}
      </div>

      {/* Edit comment */}
      {editing ? (
        <CommentForm
          initial={comment.content}
          submitLabel="Save"
          onCancel={() => setEditing(false)}
          onSubmit={async (text) => {
            await editComment(postId, comment._id, text);
            setEditing(false);
            reload();
          }}
        />
      ) : (
        <p className="comment-text">{comment.content}</p>
      )}

      {/* Comment actions */}
      {!editing && (
        <div className="comment-actions">

          {user && (
            <button onClick={() => setReplying(!replying)}>
              Reply
            </button>
          )}

          {mine && (
            <button onClick={() => setEditing(true)}>
              Edit
            </button>
          )}

          {mine && (
            <button onClick={() => setConfirmDelete(true)}>
              Delete
            </button>
          )}

          {canModRemove && (
            <button onClick={() => setConfirmModRemove(true)}>
              Remove (mod)
            </button>
          )}

        </div>
      )}

      {deleteError && (
        <div className="error">{deleteError}</div>
      )}

      {/* Author delete confirmation */}
      {confirmDelete && (
        <ConfirmModal
          title="Delete this comment?"
          message="All replies to it will be deleted too."
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(false)}
        />
      )}

      {/* Moderator removal confirmation */}
      {confirmModRemove && (
        <ConfirmModal
          title="Remove this comment?"
          message="All replies to it will be removed too."
          confirmLabel="Remove"
          onConfirm={handleModRemove}
          onCancel={() => setConfirmModRemove(false)}
        />
      )}

      {/* Reply form */}
      {replying && (
        <CommentForm
          placeholder="Write a reply..."
          submitLabel="Reply"
          onCancel={() => setReplying(false)}
          onSubmit={async (text) => {
            await createComment(postId, text, comment._id);
            setReplying(false);
            reload();
          }}
        />
      )}

      {/* Nested replies */}
      {comment.replies.length > 0 && (
        <div className={`replies ${depth >= 5 ? 'flat' : ''}`}>

          {comment.replies.map((r) => (
            <CommentItem
              key={r._id}
              comment={r}
              postId={postId}
              depth={depth + 1}
              reload={reload}
              communityId={communityId}
              isModerator={isModerator}
            />
          ))}

        </div>
      )}

    </div>
  );
}

export default function Comments({
  postId,
  onCountChange,
  communityId,
  isModerator
}) {
  const { user } = useAuth();

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await getComments(postId);

      //API returns { comments, page, limit, total, totalPages }
      const list = Array.isArray(res.data)
        ? res.data
        : res.data.comments;

      setComments(list);
      onCountChange?.(res.data.total ?? list.length);
      setError('');

    } catch (err) {
      setError(errMsg(err));

    } finally {
      setLoading(false);
    }
  }, [postId, onCountChange]);

  useEffect(() => {
    load();
  }, [load]);

  const tree = buildTree(comments);

  return (
    <section className="comments">

      <h3>Comments</h3>

      {/* Create new comment */}
      {user ? (
        <CommentForm
          placeholder="What are your thoughts?"
          onSubmit={async (text) => {
            await createComment(postId, text);
            load();
          }}
        />
      ) : (
        <p className="muted">
          <Link to="/login">Log in</Link> to comment.
        </p>
      )}

      {loading && (
        <p className="muted">Loading comments...</p>
      )}

      {error && (
        <div className="error">{error}</div>
      )}

      {!loading && !error && tree.length === 0 && (
        <p className="muted">No comments yet.</p>
      )}

      {/* Display comments */}
      {tree.map((c) => (
        <CommentItem
          key={c._id}
          comment={c}
          postId={postId}
          depth={0}
          reload={load}
          communityId={communityId}
          isModerator={isModerator}
        />
      ))}

    </section>
  );
}