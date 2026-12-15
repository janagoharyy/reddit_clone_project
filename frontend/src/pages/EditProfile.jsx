import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getMyProfile, updateProfile } from "../api/endpoints";
import { errMsg } from "../api/client";
import { useAuth } from "../context/AuthContext";
import AvatarPicker from "../components/AvatarPicker";

export default function EditProfile() {

    const navigate = useNavigate();
    const { updateUser } = useAuth();

    const [username, setUsername] = useState("");
    const [displayName, setDisplayName] = useState("");
    const [bio, setBio] = useState("");
    const [avatar, setAvatar] = useState("");

    const [avatarError, setAvatarError] = useState("");
    const [readingImage, setReadingImage] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [showAvatars, setShowAvatars] = useState(false);

    // Upload profile picture
    const handleAvatarChange = (e) => {

        const file = e.target.files[0];

        if (!file) return;

        e.target.value = "";

        setAvatarError("");
        setError("");

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            setAvatarError(
                "Please select a JPG, PNG or WEBP image."
            );
            return;
        }

        if (file.size > 50 * 1024) {
            setAvatarError(
                "Image size must not exceed 50 KB."
            );
            return;
        }

        const reader = new FileReader();

        setReadingImage(true);

        reader.onload = () => {
            setAvatar(reader.result);
            setReadingImage(false);
            setShowAvatars(false);
        };

        reader.onerror = () => {
            setAvatarError("Could not read the image.");
            setReadingImage(false);
        };

        reader.readAsDataURL(file);
    };

    // Save updated profile
    const handleSubmit = async (e) => {

        e.preventDefault();

        if (avatarError || readingImage || saving) return;

        setError("");
        setSaving(true);

        try {

            const res = await updateProfile({
                username,
                displayName,
                bio,
                avatar
            });

            updateUser(res.data.user);

            navigate("/profile");

        } catch (err) {

            setError(errMsg(err));

        } finally {

            setSaving(false);

        }
    };

    // Retrieve current profile information
    useEffect(() => {

        getMyProfile()
            .then((res) => {

                const user = res.data.user;

                setUsername(user.username);
                setDisplayName(user.displayName || "");
                setBio(user.bio || "");
                setAvatar(user.avatar || "");

            })
            .catch((err) => {

                setError(errMsg(err));

            })
            .finally(() => {

                setLoading(false);

            });

    }, []);

    if (loading) {
        return <p className="muted">Loading profile...</p>;
    }

    return (

        <div className="edit-profile">

            <h1 className="profile-page-title">
                Edit Profile
            </h1>

            <div className="edit-profile-card">

                <h2>Profile Settings</h2>

                <p className="muted">
                    Manage your personal information,
                    profile picture and avatar.
                </p>

                {error && (
                    <div className="error">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>

                    {/* Username */}

                    <div className="profile-form-group">

                        <label>Username</label>

                        <input
                            type="text"
                            value={username}
                            onChange={(e) =>
                                setUsername(e.target.value)
                            }
                            required
                            minLength={3}
                            maxLength={20}
                            pattern="[A-Za-z0-9_]+"
                        />

                        <span className="muted small">
                            Letters, numbers and underscores only.
                        </span>

                    </div>

                    {/* Display Name */}

                    <div className="profile-form-group">

                        <label>Display Name</label>

                        <input
                            type="text"
                            value={displayName}
                            onChange={(e) =>
                                setDisplayName(e.target.value)
                            }
                            maxLength={30}
                        />

                    </div>

                    {/* Bio */}

                    <div className="profile-form-group">

                        <label>Bio</label>

                        <textarea
                            value={bio}
                            onChange={(e) =>
                                setBio(e.target.value)
                            }
                            maxLength={300}
                            rows={4}
                        />

                    </div>

                    {/* Profile Picture and Avatar */}

                    <div className="profile-appearance">

                        {/* LEFT SIDE: Profile Picture */}

                        <div className="avatar-section">

                            <label>Profile Picture</label>

                            <div className="avatar-preview">

                                {avatar ? (

                                    <img
                                        src={avatar}
                                        alt="Profile avatar"
                                    />

                                ) : (

                                    <div className="avatar-placeholder">
                                        {username
                                            .charAt(0)
                                            .toUpperCase()}
                                    </div>

                                )}

                            </div>

                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handleAvatarChange}
                                disabled={readingImage || saving}
                            />

                            {avatarError && (

                                <div className="error">
                                    {avatarError}
                                </div>

                            )}

                            {avatar && (

                                <button
                                    type="button"
                                    className="btn btn-ghost btn-small"
                                    disabled={readingImage || saving}
                                    onClick={() => {
                                        setAvatar("");
                                        setAvatarError("");
                                        setError("");
                                    }}
                                >
                                    Remove Picture
                                </button>

                            )}

                            <p className="muted small">
                                JPG, PNG or WEBP.
                                Maximum size: 50 KB.
                            </p>

                        </div>

                        {/* RIGHT SIDE: Avatar Selection */}

                        <div className="avatar-selection-section">

                            <h3>Avatar</h3>

                            <p className="muted small">
                                Choose a cartoon avatar instead
                                of a personal picture.
                            </p>

                            <button
                                type="button"
                                className="btn btn-ghost"
                                disabled={saving || readingImage}
                                onClick={() =>
                                    setShowAvatars(!showAvatars)
                                }
                            >
                                {showAvatars
                                    ? "Hide Avatars"
                                    : "Select Avatar"}
                            </button>

                            {showAvatars && (

                                <AvatarPicker
                                    selected={avatar}
                                    onSelect={(image) => {

                                        if (saving || readingImage)
                                            return;

                                        setAvatar(image);
                                        setAvatarError("");
                                        setError("");

                                    }}
                                />

                            )}

                        </div>

                    </div>

                    {/* Form Actions */}

                    <div className="profile-form-actions">

                        <Link
                            to="/profile"
                            className="btn btn-ghost"
                        >
                            Cancel
                        </Link>

                        <button
                            type="submit"
                            className="btn"
                            disabled={
                                saving ||
                                readingImage ||
                                !!avatarError
                            }
                        >
                            {readingImage
                                ? "Reading image..."
                                : saving
                                    ? "Saving..."
                                    : "Save Changes"}
                        </button>

                    </div>

                </form>

            </div>

        </div>

    );
}