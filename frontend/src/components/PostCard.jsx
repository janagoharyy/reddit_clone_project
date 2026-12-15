import { Link } from 'react-router-dom';
import VoteButtons from './VoteButtons';
import { timeAgo, idOf, nameOf } from '../utils';
import { useCommunity } from '../communityCache';

export default function PostCard({ post, communityName }) {

  const author = nameOf(post.authorId);
  const authorId = idOf(post.authorId);
  const communityId = idOf(post.communityId);

  // Community caching
  const fetched = useCommunity(
    communityName ? null : communityId
  );

  const cname = communityName || fetched?.name;

  return (
    <article className="card post-card">

      <VoteButtons post={post} />

      <div className="post-body">

        <div className="meta">

          {/* Community */}
          {communityId && (
            <Link
              to={`/community/${cname || communityId}`}
              className="community-link"
            >
              c/{cname || 'community'}
            </Link>
          )}

          {/* Post Author */}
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

          {/* Post Date */}
          <span> · {timeAgo(post.createdAt)}</span>

        </div>

        {/* Post Title */}
        <Link
          to={`/posts/${post._id}`}
          className="post-title"
        >
          {post.title}
        </Link>

        {/* Post Content */}
        <p className="post-snippet">
          {post.content?.length > 200
            ? post.content.slice(0, 200) + '…'
            : post.content}
        </p>

        {/* Post Image */}
        {post.image && (
          <img
            src={post.image}
            alt="Post attachment"
            className="post-image"
            loading="lazy"
          />
        )}

        {/* Post Video */}
        {post.video && (
          <video
            src={post.video}
            className="post-video"
            controls
            preload="metadata"
          />
        )}

        {/* Comments */}
        <Link
          to={`/posts/${post._id}`}
          className="muted small"
        >
          💬 {post.commentCount || 0} comments
        </Link>

      </div>

    </article>
  );
}