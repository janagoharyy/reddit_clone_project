import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getCommunity, updateCommunity } from '../api/endpoints';
import { errMsg } from '../api/client';
import { forgetCommunities } from '../communityCache';
import { COMMUNITY_NAME_RULE, COMMUNITY_NAME_ERROR, cleanCommunityName } from '../utils';

export default function EditCommunity() {
  const { name } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [community, setCommunity] = useState(null);
  const [newName, setNewName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getCommunity(name)
      .then((res) => {
        setCommunity(res.data);
        setNewName(res.data.name);
        setDescription(res.data.description || '');
        setImage(res.data.image || '');
      })
      .catch((err) => setError(errMsg(err)));
  }, [name]);

  async function handleSubmit(e) {
    e.preventDefault();
        const cleanName = cleanCommunityName(newName);
    if (!COMMUNITY_NAME_RULE.test(cleanName)) return setError(COMMUNITY_NAME_ERROR);
    setBusy(true);
    setError('');
    try {
           const res = await updateCommunity(community._id, { name: cleanName, description, image: image.trim() });
      forgetCommunities(); //the cache still has the old name
      navigate(`/community/${res.data.name}`, { replace: true });
    } catch (err) {
      setError(errMsg(err)); //403 = "Only the moderator can do this"
      setBusy(false);
    }
  }

  if (!community) return error ? <div className="error">{error}</div> : <p className="muted">Loading...</p>;

  //only the moderator may see the form (the backend checks this too)
  if (community.moderatorId !== user.id) {
    return <div className="error">Only the moderator can edit this community. <Link to={`/community/${community.name}`}>Back</Link></div>;
  }

  return (
    <div className="card form-card">
      <h2>Edit c/{community.name}</h2>
      <form onSubmit={handleSubmit}>
                <label>Name</label>
        <input value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={21} required />
        <label>Description</label>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} maxLength={500} />
        <label>Image URL</label>
        <input placeholder="https://..." value={image} onChange={(e) => setImage(e.target.value)} />
        {error && <div className="error">{error}</div>}
        <div className="row">
          <button className="btn btn-small" disabled={busy}>{busy ? 'Saving...' : 'Save'}</button>
          <Link to={`/community/${community.name}`} className="btn btn-ghost btn-small">Cancel</Link>
        </div>
      </form>
    </div>
  );
}