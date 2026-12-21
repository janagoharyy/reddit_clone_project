import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PostCard from '../components/PostCard';
import Pagination from '../components/Pagination';
import ConfirmModal from '../components/ConfirmModal';
import { CommunityAvatar } from './Communities';
import { useAuth } from '../context/AuthContext';
import {
  getCommunity, getCommunityPosts, joinCommunity, leaveCommunity, removeCommunityPost, deleteCommunity,
} from '../api/endpoints';
import { errMsg } from '../api/client';
import { forgetCommunities } from '../communityCache';

const LIMIT = 10;

export default function Community() {
  const { name } = useParams(); //the URL can hold the name, or an id when you arrive from a post
  const { user } = useAuth();
  const navigate = useNavigate();

  const [community, setCommunity] = useState(null);
  const [pageError, setPageError] = useState('');
  const [posts, setPosts] = useState([]);
  const [sort, setSort] = useState('new');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [postsError, setPostsError] = useState('');
  const [joinBusy, setJoinBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [removeTarget, setRemoveTarget] = useState(null); //post waiting for confirmation
  const [confirmDelete, setConfirmDelete] = useState(false); //delete-community popup

  const isModerator = !!(user && community && String(community.moderatorId) === String(user.id));

  //1) load the community (gives us _id, isMember, memberCount, moderatorId)
  useEffect(() => {
    setCommunity(null);
    setPageError('');
    setPosts([]);
    setPage(1);
    getCommunity(name)
      .then((res) => {
        setCommunity(res.data);
        //opened by id: switch the URL to the name
        if (res.data.name !== name) navigate(`/community/${res.data.name}`, { replace: true });
      })
      .catch((err) =>
        setPageError(err.response?.status === 404 ? 'This community does not exist.' : errMsg(err))
      );
  }, [name]);

  //2) load the posts, but only once we know the real id
  const communityId = community?._id;
  useEffect(() => {
    if (!communityId) return;
    setLoading(true);
    getCommunityPosts(communityId, page, LIMIT, sort)
      .then((res) => {
        setPosts(res.data);
        setPostsError('');
      })
      .catch((err) => setPostsError(errMsg(err)))
      .finally(() => setLoading(false));
  }, [communityId, page, sort]);

  //switching the sort goes back to page 1
  function changeSort(value) {
    setSort(value);
    setPage(1);
  }

  async function toggleJoin() {
    setJoinBusy(true);
    setActionError('');
    try {
      const res = community.isMember
        ? await leaveCommunity(community._id)
        : await joinCommunity(community._id);
      //the server answers { joined, memberCount }: use it directly
      setCommunity({ ...community, isMember: res.data.joined, memberCount: res.data.memberCount });
    } catch (err) {
      setActionError(errMsg(err));
    } finally {
      setJoinBusy(false);
    }
  }

  async function confirmRemove() {
    const post = removeTarget;
    setRemoveTarget(null);
    setActionError('');
    try {
      await removeCommunityPost(community._id, post._id);
      setPosts((list) => list.filter((p) => p._id !== post._id));
    } catch (err) {
      setActionError(errMsg(err));
    }
  }

  async function handleDeleteCommunity() {
    setConfirmDelete(false);
    setActionError('');
    try {
      await deleteCommunity(community._id);
      forgetCommunities(); //the cache still remembers this community
      navigate('/communities');
    } catch (err) {
      setActionError(errMsg(err));
    }
  }

  if (pageError) {
    return <div className="error">{pageError} <Link to="/communities">Back to communities</Link></div>;
  }
  if (!community) return <p className="muted">Loading...</p>;

  return (
    <div>
      <div className="card community-header">
        <CommunityAvatar community={community} size={64} />
        <div className="community-info">
          <h2>
            c/{community.name}
            {isModerator && <span className="badge">Moderator</span>}
          </h2>
          <span className="muted small">
            {community.memberCount} {community.memberCount === 1 ? 'member' : 'members'}
          </span>
          {community.description && <p className="community-desc">{community.description}</p>}
        </div>

        <div className="row header-actions">
          {/* the moderator cannot leave, so no button for them */}
          {user && !isModerator && (
            <button className="btn btn-ghost btn-small" onClick={toggleJoin} disabled={joinBusy}>
              {community.isMember ? 'Leave' : 'Join'}
            </button>
          )}
          {user && (
            <Link to={`/create?community=${community._id}`} className="btn btn-small">+ Post here</Link>
          )}
          {isModerator && (
            <Link to={`/community/${community.name}/edit`} className="btn btn-ghost btn-small">Edit community</Link>
          )}
          {isModerator && (
            <button className="btn btn-danger btn-small" onClick={() => setConfirmDelete(true)}>Delete community</button>
          )}
        </div>
      </div>

      <div className="toolbar">
        <button className={`tab ${sort === 'new' ? 'active' : ''}`} onClick={() => changeSort('new')}>New</button>
        <button className={`tab ${sort === 'top' ? 'active' : ''}`} onClick={() => changeSort('top')}>Top</button>
      </div>

      {actionError && <div className="error">{actionError}</div>}
      {loading && <p className="muted">Loading posts...</p>}
      {postsError && <div className="error">{postsError}</div>}
      {!loading && !postsError && posts.length === 0 && <p className="muted">No posts in this community yet.</p>}

      {!loading && posts.map((p) => (
        <div key={p._id}>
          <PostCard post={p} communityName={community.name} />
          {isModerator && (
            <div className="mod-bar">
              <button className="btn btn-danger btn-small" onClick={() => setRemoveTarget(p)}>
                Remove as moderator
              </button>
            </div>
          )}
        </div>
      ))}

      <Pagination page={page} setPage={setPage} hasMore={posts.length === LIMIT} />

      {removeTarget && (
        <ConfirmModal
          title="Remove this post?"
          message={`"${removeTarget.title}" will be removed from c/${community.name}. This can't be undone.`}
          confirmLabel="Remove"
          onConfirm={confirmRemove}
          onCancel={() => setRemoveTarget(null)}
        />
      )}

      {confirmDelete && (
        <ConfirmModal
          title={`Delete c/${community.name}?`}
          message="The community, all its posts, comments and votes will be permanently deleted, and all members removed. This can't be undone."
          confirmLabel="Delete community"
          onConfirm={handleDeleteCommunity}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </div>
  );
}