import { useState } from "react";

export default function PasswordInput({ id = "password", ...props }) {

    const [showPassword, setShowPassword] = useState(false);

    return (
        <div className="password-wrapper">

            <input
                {...props}
                id={id}
                type={showPassword ? "text" : "password"}
            />

            <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword
                    ? "Hide password"
                    : "Show password"}
            >

                <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />

                    <circle cx="12" cy="12" r="3" />

                    {showPassword && (
                        <line x1="3" y1="3" x2="21" y2="21" />
                    )}
                </svg>

            </button>

        </div>
    );
}