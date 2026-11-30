import React, { useRef, useState } from "react";
import Avatar from "./Avatar";
import { ROLE_CONFIG, fullNameOf } from "./utils";

function resizeImageToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.84));
      };
      img.onerror = () => reject(new Error("Invalid image file"));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export default function ProfileView({
  role,
  profile,
  onChangeProfile,
  onSaveProfile,
  savingProfile,
  savedIdeas,
  myIdeas,
  followingCount,
  likedCount,
  commentsCount,
  followerCount,
  onOpenIdea,
}) {
  const [listTab, setListTab] = useState(
    role === "inovator" ? "my" : "saved",
  );
  const [photoError, setPhotoError] = useState("");
  const fileInputRef = useRef(null);
  const displayName = fullNameOf(profile, `${ROLE_CONFIG[role].label} User`);
  const activeList = listTab === "my" && role === "inovator" ? myIdeas : savedIdeas;

  const handlePhotoPick = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPhotoError("");
    if (!file.type.startsWith("image/")) {
      setPhotoError("Please select a PNG, JPG, or WebP image.");
      return;
    }
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      onChangeProfile("avatar", dataUrl);
    } catch (err) {
      setPhotoError(err.message || "Could not process image.");
    }
  };

  return (
    <section className="profile-grid view-enter">
      <div className="profile-card profile-card--hero">
        <div className="profile-banner" />
        <div className="profile-identity">
          <div className="profile-avatar-wrap">
            <Avatar
              src={profile.avatar}
              name={displayName}
              className="profile-avatar"
            />
          </div>
          <div className="profile-identity-copy">
            <div className="profile-name-row">
              <h2>{displayName}</h2>
              <span className="pill-badge">{ROLE_CONFIG[role].label}</span>
            </div>
            <p>{profile.bio || ROLE_CONFIG[role].tagline}</p>
            <div className="profile-photo-actions">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={handlePhotoPick}
              />
              <button
                type="button"
                className="pill-button"
                onClick={() => fileInputRef.current?.click()}
              >
                {profile.avatar ? "Change photo" : "Upload photo"}
              </button>
              {profile.avatar && (
                <button
                  type="button"
                  className="pill-button"
                  onClick={() => onChangeProfile("avatar", "")}
                >
                  Remove
                </button>
              )}
              {photoError && <small className="photo-error">{photoError}</small>}
            </div>
          </div>
        </div>
        <div className="stats-row">
          <div>
            <strong>{followerCount}</strong>
            <span>Followers</span>
          </div>
          <div>
            <strong>{followingCount}</strong>
            <span>Following</span>
          </div>
          <div>
            <strong>{savedIdeas.length}</strong>
            <span>Saved</span>
          </div>
          <div>
            <strong>{likedCount}</strong>
            <span>Likes</span>
          </div>
          <div>
            <strong>{commentsCount}</strong>
            <span>Comments</span>
          </div>
        </div>
      </div>

      <div className="profile-card">
        <h3>Profile settings</h3>
        <div className="profile-form">
          <div className="composer-grid">
            <label>
              First name
              <input
                value={profile.firstname || ""}
                onChange={(event) =>
                  onChangeProfile("firstname", event.target.value)
                }
                placeholder="First name"
              />
            </label>
            <label>
              Last name
              <input
                value={profile.lastname || ""}
                onChange={(event) =>
                  onChangeProfile("lastname", event.target.value)
                }
                placeholder="Last name"
              />
            </label>
          </div>
          <label>
            Email
            <input
              value={profile.email || ""}
              disabled
              placeholder="you@example.com"
            />
          </label>
          <label>
            Education
            <input
              value={profile.education || ""}
              onChange={(event) =>
                onChangeProfile("education", event.target.value)
              }
              placeholder="e.g., B.Tech in Computer Science"
            />
          </label>
          <label>
            Skills
            <input
              value={
                role === "freelancer"
                  ? profile.skill_stack || ""
                  : profile.skills || ""
              }
              onChange={(event) =>
                onChangeProfile(
                  role === "freelancer" ? "skill_stack" : "skills",
                  event.target.value,
                )
              }
              placeholder="React, Node, Figma"
            />
          </label>
          <label>
            Experience
            <input
              value={profile.experience || ""}
              onChange={(event) =>
                onChangeProfile("experience", event.target.value)
              }
              placeholder="e.g., 2 years, 1 startup"
            />
          </label>
          <label>
            Bio
            <textarea
              value={profile.bio || ""}
              onChange={(event) => onChangeProfile("bio", event.target.value)}
              placeholder="Short intro about what you're building or looking for"
            />
          </label>
          <button
            type="button"
            className="dashboard-primary"
            disabled={savingProfile}
            onClick={onSaveProfile}
          >
            {savingProfile ? "Saving..." : "Save profile"}
          </button>
        </div>
      </div>

      <div className="profile-card">
        <div className="profile-list-header">
          <h3>{listTab === "my" ? "My ideas" : "Saved ideas"}</h3>
          {role === "inovator" && (
            <div className="mini-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={listTab === "my"}
                className={listTab === "my" ? "mini-tab mini-tab--active" : "mini-tab"}
                onClick={() => setListTab("my")}
              >
                My ideas ({myIdeas.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={listTab === "saved"}
                className={listTab === "saved" ? "mini-tab mini-tab--active" : "mini-tab"}
                onClick={() => setListTab("saved")}
              >
                Saved ({savedIdeas.length})
              </button>
            </div>
          )}
        </div>
        <div className="saved-list">
          {activeList.length ? (
            activeList.map((idea) => (
              <button
                type="button"
                className="saved-item saved-item--clickable"
                key={idea._id}
                onClick={() => onOpenIdea(idea)}
              >
                <strong>{idea.title}</strong>
                <p>{idea.problem_statment || idea.description}</p>
              </button>
            ))
          ) : (
            <p className="empty-state">
              {listTab === "my"
                ? "You haven't posted any ideas yet."
                : "No saved ideas yet."}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
