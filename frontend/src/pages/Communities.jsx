import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getCommunities, getMyCommunities, createCommunity } from '../api/endpoints';
import { errMsg } from '../api/client';
import { COMMUNITY_NAME_RULE, COMMUNITY_NAME_ERROR, cleanCommunityName } from '../utils';

export default function Communities() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('discover'); //discover | mine
  const [q, setQ] = useState('');
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  //reload when the tab or the search text changes (search waits 300ms after typing stops)
  useEffect(() => {
    let alive = true;
    setLoading(true);
    const timer = setTimeout(() => {
      const req = tab === 'mine' ? getMyCommunities() : getCommunities(q.trim());
      req
        .then((res) => {
          if (!alive) return;
          setCommunities(Array.isArray(res.data) ? res.data : []);
          setError('');
        })
        .catch((err) => alive && setError(errMsg(err)))
        .finally(() => alive && setLoading(false));
    }, tab === 'discover' ? 300 : 0);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [tab, q]);

  async function handleCreate(e) {
    e.preventDefault();
    setFormError('');
       const cleanName = cleanCommunityName(name);
    if (!COMMUNITY_NAME_RULE.test(cleanName)) {
      return setFormError(COMMUNITY_NAME_ERROR);
    }
    setBusy(true);
    try {
      const res = await createCommunity({ name: cleanName, description, image: image.trim() });
      navigate(`/community/${res.data.name}`);
    } catch (err) {
      setFormError(errMsg(err)); //a 409 says "Community name already taken"
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="page-head">
        <h2>Communities</h2>
        <button className="btn btn-small" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Close' : '+ Create community'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="card form-card">
          <h3>Create a community</h3>
          <label>Name</label>
          <input placeholder="e.g. cats_of_cairo" value={name} onChange={(e) => setName(e.target.value)} maxLength={21} required />
          <span className="muted small">You become the moderator, and you can edit the name later.</span>
          <label>Description</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} maxLength={500} />
          <label>Image URL (optional)</label>
          <input placeholder="https://..." value={image} onChange={(e) => setImage(e.target.value)} />
          {formError && <div className="error">{formError}</div>}
          <button className="btn btn-small" disabled={busy}>{busy ? 'Creating...' : 'Create'}</button>
        </form>
      )}

      <div className="toolbar">
        <button className={`tab ${tab === 'discover' ? 'active' : ''}`} onClick={() => setTab('discover')}>Discover</button>
        <button className={`tab ${tab === 'mine' ? 'active' : ''}`} onClick={() => setTab('mine')}>My communities</button>
      </div>

      {tab === 'discover' && (
        <input className="search" type="search" placeholder="Search communities..." value={q} onChange={(e) => setQ(e.target.value)} />
      )}

      {loading && <p className="muted">Loading...</p>}
      {error && <div className="error">{error}</div>}
      {!loading && !error && communities.length === 0 && (
        <p className="muted">
          {tab === 'mine' ? "You haven't joined any community yet." : q ? 'No community matches your search.' : 'No communities yet.'}
        </p>
      )}

      {!loading && communities.map((c) => (
        <Link key={c._id} to={`/community/${c.name}`} className="card community-card">
          <CommunityAvatar community={c} />
          <div className="community-info">
            <strong>c/{c.name}</strong>
            <span className="muted small"> · {c.memberCount} {c.memberCount === 1 ? 'member' : 'members'}</span>
            {c.description && <p className="muted">{c.description}</p>}
          </div>
        </Link>
      ))}
    </div>
  );
}

//round image, or the first letter if there is no image or it fails to load
export function CommunityAvatar({ community, size = 44 }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [community.image]);
  const style = { width: size, height: size, fontSize: size * 0.45 };
  return community.image && !broken ? (
    <img className="avatar" style={style} src={community.image} alt="" onError={() => setBroken(true)} />
  ) : (
    <div className="avatar avatar-letter" style={style}>{community.name?.[0]?.toUpperCase()}</div>
  );
}