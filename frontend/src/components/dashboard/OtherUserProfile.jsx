import React from "react";
import Avatar from "./Avatar";
import { fullNameOf, getRoleLabel } from "./utils";

export default function OtherUserProfile({
  user,
  isFollowing,
  onToggleFollow,
  onMessage,
  onClose,
}) {
  const name = fullNameOf(user, "Member");
  const roleLabel = getRoleLabel(user);
  const details =
    user.skill_stack || user.skills || user.education || user.experience;

  return (
    <section className="panel-stack view-enter">
      <div>
        <button type="button" className="pill-button" onClick={onClose}>
          ← Back
        </button>
      </div>

      <div className="profile-card profile-card--hero">
        <div className="profile-banner" />
        <div className="other-profile-header">
          <Avatar
            src={user.avatar}
            name={name}
            className="profile-avatar"
          />
          <div className="other-profile-copy">
            <div className="profile-name-row">
              <h2>{name}</h2>
              <span className="pill-badge">{roleLabel}</span>
            </div>
            {details && <p className="other-profile-meta">{details}</p>}
            <p className="other-profile-bio">
              {user.bio || "This member hasn't added a bio yet."}
            </p>
          </div>
          <div className="other-profile-actions">
            <button
              type="button"
              className={`pill-button ${isFollowing ? "pill-button--active" : ""}`}
              onClick={onToggleFollow}
            >
              {isFollowing ? "Following ✓" : "Follow"}
            </button>
            <button
              type="button"
              className="dashboard-primary other-message-btn"
              onClick={() => onMessage(user)}
            >
              Message ✉
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
