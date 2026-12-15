import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getUserProfile } from "../api/endpoints";
import { errMsg } from "../api/client";

export default function UserProfile() {

    const { id } = useParams();

    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;

        setLoading(true);
        setError("");
        setProfile(null);

        getUserProfile(id)
            .then((res) => {
                if (!cancelled) {
                    setProfile(res.data.user);
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(errMsg(err));
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };

    }, [id]);

    if (loading) {
        return <p className="muted">Loading profile...</p>;
    }

    if (error) {
        return <div className="error">{error}</div>;
    }

    if (!profile) {
        return <p>User not found.</p>;
    }

    return (
        <div className="profile-page">

            <h1 className="profile-page-title">
                User Profile
            </h1>

            <div className="profile-card">

                <div className="profile-banner"></div>

                <div className="profile-body">

                    <div className="profile-header">

                        {profile.avatar ? (
                            <img
                                src={profile.avatar}
                                alt="Profile avatar"
                                className="profile-avatar"
                            />
                        ) : (
                            <div className="profile-avatar profile-avatar-default">
                                {profile.username.charAt(0).toUpperCase()}
                            </div>
                        )}

                        <Link
                            to="/"
                            className="btn btn-ghost profile-edit-btn"
                        >
                            Back to Home
                        </Link>

                    </div>

                    <div className="profile-identity">

                        <h2>
                            {profile.displayName || profile.username}
                        </h2>

                        <p className="muted">
                            u/{profile.username}
                        </p>

                    </div>

                    <div className="profile-section">

                        <h3>About Me</h3>

                        <p className="profile-bio">
                            {profile.bio || "No bio yet"}
                        </p>

                    </div>

                    <div className="profile-section">

                        <h3>Account Information</h3>

                        <div className="profile-info-row">
                            <span className="muted">Username</span>
                            <strong>{profile.username}</strong>
                        </div>

                        <div className="profile-info-row">
                            <span className="muted">Joined</span>

                            <strong>
                                {new Date(profile.createdAt)
                                    .toLocaleDateString()}
                            </strong>
                        </div>

                    </div>

                </div>

            </div>

        </div>
    );
}