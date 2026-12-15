import { useEffect, useState, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { createPost, getMyCommunities } from '../api/endpoints';
import { errMsg } from '../api/client';

export default function CreatePost() {

  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [communities, setCommunities] = useState([]);
  const [communityId, setCommunityId] = useState(
    params.get('community') || ''
  );

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const [media, setMedia] = useState(null);
  const [preview, setPreview] = useState('');
  const [mediaError, setMediaError] = useState('');

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const photoInput = useRef(null);
  const videoInput = useRef(null);

  // Retrieve communities the user has joined
  useEffect(() => {
    getMyCommunities()
      .then((res) =>
        setCommunities(
          Array.isArray(res.data) ? res.data : []
        )
      )
      .catch((err) => setError(errMsg(err)))
      .finally(() => setLoaded(true));
  }, []);

  // Generate media preview
  useEffect(() => {

    if (!media) {
      setPreview('');
      return;
    }

    const url = URL.createObjectURL(media);

    setPreview(url);

    return () => URL.revokeObjectURL(url);

  }, [media]);

  // Select and validate media
  function handleMediaChange(e) {

    const file = e.target.files[0];

    if (!file) return;

    e.target.value = '';

    setMediaError('');

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'video/mp4',
      'video/webm'
    ];

    if (!allowedTypes.includes(file.type)) {
      setMediaError(
        'Please select a JPG, PNG, WEBP, MP4 or WEBM file.'
      );
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setMediaError('Media size must not exceed 10 MB.');
      return;
    }

    setMedia(file);
  }

  // Remove selected media
  function removeMedia() {
    setMedia(null);
    setMediaError('');
  }

  // Create post
  async function handleSubmit(e) {

    e.preventDefault();

    if (busy || mediaError || !loaded) return;

    setError('');

    if (!communityId) {
      return setError('Please choose a community');
    }

    if (!communities.some((c) => c._id === communityId)) {
      return setError('Please choose a community you have joined');
    }

    if (!title.trim()) {
      return setError('Please enter a title');
    }

    if (!content.trim() && !media) {
      return setError('Please provide content or media');
    }

    setBusy(true);

    try {

      const formData = new FormData();

      formData.append('title', title.trim());
      formData.append('content', content.trim());
      formData.append('communityId', communityId);

      if (media) {
        formData.append('media', media);
      }

      const res = await createPost(formData);

      navigate(`/posts/${res.data._id}`);

    } catch (err) {

      setError(errMsg(err));

    } finally {

      setBusy(false);

    }
  }

  return (
    <div className="card form-card">

      <h2>Create a post</h2>

      <form onSubmit={handleSubmit}>

        {/* Message when the user has no joined communities */}

        {loaded && communities.length === 0 && (
          <div className="muted small">
            You haven't joined any community yet.{' '}
            <Link to="/communities" className="link">
              Find or create one
            </Link>.
          </div>
        )}

        {/* Community */}

        <label>Community</label>

        <select
          value={communityId}
          onChange={(e) => setCommunityId(e.target.value)}
          required
        >
          <option value="">Choose a community</option>

          {communities.map((c) => (
            <option key={c._id} value={c._id}>
              c/{c.name}
            </option>
          ))}
        </select>

        {/* Title */}

        <label>Title</label>

        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Enter post title"
          required
        />

        {/* Media Upload */}

        <label>Media (optional)</label>

        <div className="post-media-upload">

          <input
            type="file"
            ref={photoInput}
            accept="image/jpeg,image/png,image/webp"
            onChange={handleMediaChange}
            hidden
          />

          <input
            type="file"
            ref={videoInput}
            accept="video/mp4,video/webm"
            onChange={handleMediaChange}
            hidden
          />

          {media && preview ? (

            <div className="post-media-preview">

              {media.type.startsWith('image/') ? (

                <img
                  src={preview}
                  alt="Post preview"
                />

              ) : (

                <video
                  src={preview}
                  controls
                />

              )}

              <p className="muted small">
                {media.name}
              </p>

              <button
                type="button"
                className="btn btn-ghost btn-small"
                onClick={removeMedia}
                disabled={busy}
              >
                Remove Media
              </button>

            </div>

          ) : (

            <>
              <h3>Add photos or videos</h3>

              <p className="muted small">
                Choose media from your computer
              </p>
            </>

          )}

          <div className="post-media-actions">

            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => photoInput.current.click()}
              disabled={busy}
            >
              Add Photo
            </button>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => videoInput.current.click()}
              disabled={busy}
            >
              Add Video
            </button>

          </div>

          <p className="muted small">
            JPG, PNG, WEBP, MP4 or WEBM.
            Maximum size: 10 MB.
          </p>

          {mediaError && (
            <div className="error">
              {mediaError}

              <button
                type="button"
                className="btn btn-ghost btn-small"
                onClick={() => setMediaError('')}
              >
                Dismiss
              </button>
            </div>
          )}

        </div>

        {/* Content */}

        <label>
          Content {media ? '(optional)' : ''}
        </label>

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write something..."
          rows={8}
          required={!media}
        />

        {error && (
          <div className="error">{error}</div>
        )}

        <button
          type="submit"
          className="btn"
          disabled={
            busy ||
            !!mediaError ||
            !loaded ||
            communities.length === 0
          }
        >
          {busy ? 'Posting...' : 'Post'}
        </button>

      </form>

    </div>
  );
}