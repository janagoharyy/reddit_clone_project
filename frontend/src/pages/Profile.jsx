import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyProfile } from "../api/endpoints";
import { errMsg } from "../api/client";

export default function Profile() {

    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        getMyProfile()
            .then((res) => {
                setProfile(res.data.user);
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

    if (error) {
        return <div className="error">{error}</div>;
    }

    if (!profile) {
        return <p>Profile not found.</p>;
    }

    return (
        <div className="profile-page">

            <h1 className="profile-page-title">
                My Profile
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
                            to="/profile/edit"
                            className="btn profile-edit-btn"
                        >
                            Edit Profile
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
                            <span className="muted">Email</span>
                            <strong>{profile.email}</strong>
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