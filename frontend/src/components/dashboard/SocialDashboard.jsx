import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  apiFetch,
  toggleFollow,
  unfollow,
  toggleLike,
  unlike,
  addComment,
  toggleSave,
  getStats,
} from "./api";
import "./social-dashboard.css";
import Chat from "./Chat";
import Navbar from "./Navbar";

const ROLE_CONFIG = {
  inovator: {
    label: "Innovator",
    feedEndpoint: "/inovator/ideas",
    signinPath: "/inovator/signin",
    searchEndpoint: "/inovator/search_user",
    createEndpoint: "/inovator/add_idea",
    updateEndpoint: "/inovator/add_update",
    deleteEndpoint: "/inovator/delete-idea",
    joinEndpoint: "/inovator/join_team",
    remoteInboxEndpoints: [
      "/inovator/mvp_applications",
      "/inovator/join_requests",
    ],
    tagline: "Build the next thing people will follow.",
  },
  investor: {
    label: "Investor",
    feedEndpoint: "/investor/ideas",
    signinPath: "/investor/signin",
    searchEndpoint: "/investor/search_user",
    joinEndpoint: "/investor/join_team",
    remoteInboxEndpoints: [],
    tagline: "Track promising ideas before everyone else.",
  },
  freelancer: {
    label: "Freelancer",
    feedEndpoint: "/freelancer/ideas",
    signinPath: "/freelancer/signin",
    searchEndpoint: "/freelancer/search_user",
    applyEndpoint: "/freelancer/mvp_application",
    joinEndpoint: "/freelancer/join_team",
    remoteInboxEndpoints: [],
    tagline: "Find open ideas and build with the right team.",
  },
};

const INITIAL_COMPOSER = {
  title: "",
  idea: "",
  problem_statment: "",
  description: "",
  do_you_have_mvp: "no",
  do_you_have_team: "no",
};

function stateKey(role) {
  return `ost-dashboard-${role}-social`;
}

function safeParse(value, fallback) {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function decodeJwtPayload(token) {
  if (!token || !token.includes(".")) return null;
  try {
    const payload = token.split(".")[1];
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
    return JSON.parse(window.atob(padded));
  } catch {
    return null;
  }
}

function createProfile(role) {
  return {
    displayName: `${ROLE_CONFIG[role].label} User`,
    email: "",
    education: "",
    skills: "",
    experience: "",
    bio: "",
  };
}

function loadState(role) {
  const stored = safeParse(localStorage.getItem(stateKey(role)), null);
  if (stored) {
    return {
      followingIds: stored.followingIds || [],
      likedIds: stored.likedIds || [],
      savedIds: stored.savedIds || [],
      commentsByIdea: stored.commentsByIdea || {},
      inbox: stored.inbox || [],
      profile: stored.profile || createProfile(role),
      activeIdeaId: stored.activeIdeaId || null,
    };
  }

  return {
    followingIds: [],
    likedIds: [],
    savedIds: [],
    commentsByIdea: {},
    inbox: [],
    profile: createProfile(role),
    activeIdeaId: null,
  };
}

function persistEvent(type, idea, body) {
  const labels = {
    follow: `Following ${idea.authorLabel}`,
    like: `Liked ${idea.title}`,
    save: `Saved ${idea.title}`,
    comment: `Commented on ${idea.title}`,
    apply: `Applied to ${idea.title}`,
    join: `Join request sent for ${idea.title}`,
    idea: `Posted ${idea.title}`,
    profile: "Updated profile",
  };

  return {
    id: `${type}-${Date.now()}`,
    icon: idea.icon || "•",
    title: labels[type] || "Update",
    body,
    at: new Date().toISOString(),
  };
}

function ideaIdOf(idea) {
  return String(idea._id || idea.id || "");
}

function authorIdOf(idea) {
  return String(
    idea.inovatorId || idea.inovator_id || idea._id || idea.id || "",
  );
}

function shortId(value) {
  return (
    String(value || "")
      .slice(-4)
      .toUpperCase() || "0000"
  );
}

function initials(value) {
  const parts = String(value || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "AR";
  return parts
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function authorLabel(idea) {
  return `Innovator ${shortId(authorIdOf(idea))}`;
}

function formatTime(value) {
  if (!value) return "recent";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "recent";
  const minutes = Math.max(
    1,
    Math.round((Date.now() - date.getTime()) / 60000),
  );
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function sortIdeas(ideas) {
  return [...ideas].sort(
    (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
  );
}

function buildComments(state, ideaId) {
  return state.commentsByIdea[ideaId] || [];
}

function getRoleFromUser(user) {
  if (user.skill_stack) return "Freelancer";
  return user.firstname || user.lastname ? "Platform user" : "User";
}

function SocialStories({ ideas, followingIds, onToggleFollow }) {
  const uniqueIdeas = useMemo(() => {
    const seen = new Map();
    ideas.forEach((idea) => {
      const key = authorIdOf(idea);
      if (!seen.has(key)) seen.set(key, idea);
    });
    return Array.from(seen.values());
  }, [ideas]);

  return (
    <section className="stories-shell">
      {uniqueIdeas.slice(0, 8).map((idea) => {
        const id = authorIdOf(idea);
        const active = followingIds.includes(id);
        const label = `#${shortId(id)}`;
        return (
          <button
            key={id}
            type="button"
            className={`story-chip ${active ? "story-chip--active" : ""}`}
            onClick={() => onToggleFollow(idea)}
          >
            <span
              className={`story-avatar ${active ? "story-avatar--active" : ""}`}
            >
              {initials(label)}
            </span>
            <span>{label}</span>
          </button>
        );
      })}
    </section>
  );
}

function ComposerCard({
  value,
  onChange,
  onSubmit,
  error,
  submitting,
  mode = "post",
}) {
  return (
    <section className="composer-card">
      <div className="composer-header">
        <div>
          <p className="eyebrow">Creator mode</p>
          <h3>{mode === "edit" ? "Edit idea" : "Share a new idea"}</h3>
          <p>Post something your followers can explore, save, and join.</p>
        </div>
        <span className="pill-badge">Live</span>
      </div>
      <div className="composer-grid">
        <label>
          Title
          <input
            name="title"
            value={value.title}
            onChange={onChange}
            placeholder="Idea title"
          />
        </label>
        <label>
          Problem statement
          <input
            name="problem_statment"
            value={value.problem_statment}
            onChange={onChange}
            placeholder="Problem you're solving"
          />
        </label>
      </div>
      <label>
        Idea
        <textarea
          name="idea"
          value={value.idea}
          onChange={onChange}
          placeholder="Describe the idea"
        />
      </label>
      <label>
        Description
        <textarea
          name="description"
          value={value.description}
          onChange={onChange}
          placeholder="Add context, audience, and impact"
        />
      </label>
      <div className="composer-grid">
        <label>
          MVP?
          <select
            name="do_you_have_mvp"
            value={value.do_you_have_mvp}
            onChange={onChange}
          >
            <option value="no">No</option>
            <option value="yes">Yes</option>
          </select>
        </label>
        <label>
          Team ready?
          <select
            name="do_you_have_team"
            value={value.do_you_have_team}
            onChange={onChange}
          >
            <option value="no">No</option>
            <option value="yes">Yes</option>
          </select>
        </label>
      </div>
      {error && <div className="dashboard-error">{error}</div>}
      <button
        type="button"
        className="dashboard-primary"
        disabled={submitting}
        onClick={onSubmit}
      >
        {submitting
          ? "Saving..."
          : mode === "edit"
            ? "Save changes"
            : "Post idea"}
      </button>
    </section>
  );
}

function IdeaCard({
  role,
  idea,
  state,
  commentDraft,
  commentOpen,
  canApply,
  onToggleFollow,
  onToggleLike,
  onToggleSave,
  onToggleComment,
  onCommentChange,
  onCommentSubmit,
  onApply,
  onJoin,
  onOpenIdea,
  onEdit,
  onDelete,
  isOwnIdea,
}) {
  const id = ideaIdOf(idea);
  const authorId = authorIdOf(idea);
  const author = authorLabel(idea);
  const isLiked = state.likedIds.includes(id);
  const isSaved = state.savedIds.includes(id);
  const isFollowing = state.followingIds.includes(authorId);
  const comments = buildComments(state, id);
  const openToFreelancers = !idea.do_you_have_team;
  const accent = openToFreelancers ? "#ff4f8b" : "#4f7cff";

  return (
    <article className="idea-card">
      <div className="idea-card-header">
        <button
          type="button"
          className={`story-avatar story-avatar--small ${isFollowing ? "story-avatar--active" : ""}`}
          onClick={() => onToggleFollow(idea)}
        >
          {initials(author)}
        </button>
        <div className="idea-card-author">
          <div className="idea-card-title-row">
            <strong>{author}</strong>
            <span className="idea-time">{formatTime(idea.createdAt)}</span>
          </div>
          <p>{idea.problem_statment}</p>
        </div>
        <button
          type="button"
          className={`pill-button ${isFollowing ? "pill-button--active" : ""}`}
          onClick={() => onToggleFollow(idea)}
        >
          {isFollowing ? "Following" : "Follow"}
        </button>
      </div>

      <div
        className="idea-hero"
        style={{
          background: `linear-gradient(160deg, ${accent}20, rgba(8, 12, 22, 0.92))`,
        }}
      >
        <div className="idea-hero-copy">
          <span className="hero-tag">
            {openToFreelancers ? "Open to freelancers" : "Team complete"}
          </span>
          <h3>{idea.title}</h3>
          <p>{idea.idea || idea.description}</p>
        </div>
        <div className="idea-hero-badge">
          <span>{role.toUpperCase()}</span>
          <strong>{openToFreelancers ? "Recruiting" : "Closed"}</strong>
          {idea.vedio && (
            <a href={idea.vedio} target="_blank" rel="noreferrer">
              Watch video
            </a>
          )}
        </div>
      </div>

      <div className="idea-actions">
        <button
          type="button"
          className={`action-button ${isLiked ? "action-button--active" : ""}`}
          onClick={() => onToggleLike(idea)}
        >
          {isLiked ? "♥" : "♡"} Like
        </button>
        <button
          type="button"
          className={`action-button ${isSaved ? "action-button--active" : ""}`}
          onClick={() => onToggleSave(idea)}
        >
          {isSaved ? "↗" : "⇪"} Save
        </button>
        <button
          type="button"
          className={`action-button ${commentOpen ? "action-button--active" : ""}`}
          onClick={() => onToggleComment(id)}
        >
          ✎ Comment
        </button>
        {canApply && openToFreelancers && (
          <button
            type="button"
            className="action-button action-button--highlight"
            onClick={() => onApply(idea)}
          >
            Apply
          </button>
        )}
        <button
          type="button"
          className="action-button action-button--highlight"
          onClick={() => onJoin(idea)}
        >
          Join Team
        </button>
        <button
          type="button"
          className="action-button"
          onClick={() => onOpenIdea(idea)}
        >
          Open
        </button>
        {isOwnIdea && role === "Innovator" && (
          <>
            <button
              type="button"
              className="action-button"
              onClick={() => onEdit(idea)}
            >
              Edit
            </button>
            <button
              type="button"
              className="action-button"
              onClick={() => onDelete(idea)}
            >
              Delete
            </button>
          </>
        )}
      </div>

      <div className="idea-meta-row">
        <span>{comments.length} comments</span>
        <span>
          {idea.do_you_have_team ? "Active team" : "Seeking collaborators"}
        </span>
      </div>

      {commentOpen && (
        <div className="comment-panel">
          <div className="comment-list">
            {comments.length ? (
              comments.map((comment) => (
                <div className="comment-item" key={comment.id}>
                  <strong>{comment.author}</strong>
                  <span>{comment.text}</span>
                </div>
              ))
            ) : (
              <p className="empty-state">
                No comments yet. Start the discussion.
              </p>
            )}
          </div>
          <div className="comment-compose">
            <input
              type="text"
              value={commentDraft}
              onChange={(event) => onCommentChange(id, event.target.value)}
              placeholder="Write a comment..."
            />
            <button
              type="button"
              className="pill-button pill-button--active"
              onClick={() => onCommentSubmit(idea)}
            >
              Send
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

function InboxView({ role, state, remoteInbox, tokenId }) {
  const items = [...(remoteInbox || []), ...(state.inbox || [])].sort(
    (a, b) => new Date(b.at || 0) - new Date(a.at || 0),
  );

  return (
    <section className="panel-stack">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Inbox</p>
          <h2>Activity and requests</h2>
          <p>
            Keep track of what you liked, saved, commented on, and submitted.
          </p>
        </div>
      </div>
      <div className="inbox-list">
        {items.length ? (
          items.map((item) => (
            <article className="inbox-item" key={item.id}>
              <div className="inbox-icon">{item.icon || "•"}</div>
              <div className="inbox-copy">
                <strong>{item.title}</strong>
                <p>{item.body}</p>
              </div>
              <span className="idea-time">{formatTime(item.at)}</span>
            </article>
          ))
        ) : (
          <p className="empty-state">
            No inbox activity yet. Actions you take will appear here.
          </p>
        )}
      </div>
      <div className="panel-note">
        Signed in as {ROLE_CONFIG[role].label}. Innovator inbox also shows live
        backend applications and join requests.
      </div>
      <div style={{ marginTop: 12 }}>
        <Chat tokenId={tokenId} />
      </div>
    </section>
  );
}

function ProfileView({
  role,
  state,
  onChangeProfile,
  onSaveProfile,
  savedIdeas,
  myIdeas,
  followingCount,
  likedCount,
  commentsCount,
  followerCount,
  tokenId,
}) {
  return (
    <section className="profile-grid">
      <div className="profile-card profile-card--hero">
        <div
          className="profile-banner"
          style={{ background: "linear-gradient(135deg, #ff4f8b, #7f53ff)" }}
        />
        <div className="profile-identity">
          <div className="profile-avatar">
            {initials(state.profile.displayName || ROLE_CONFIG[role].label)}
          </div>
          <div>
            <h2>{state.profile.displayName || ROLE_CONFIG[role].label}</h2>
            <p>{ROLE_CONFIG[role].tagline}</p>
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
        <div className="profile-token">
          Account id: {tokenId || "not available"}
        </div>
      </div>

      <div className="profile-card">
        <h3>Profile settings</h3>
        <div className="profile-form">
          <label>
            Display name
            <input
              value={state.profile.displayName}
              onChange={(event) =>
                onChangeProfile("displayName", event.target.value)
              }
              placeholder="Your name"
            />
          </label>
          <label>
            Email
            <input
              value={state.profile.email}
              onChange={(event) => onChangeProfile("email", event.target.value)}
              placeholder="you@example.com"
            />
          </label>
          <label>
            Education
            <input
              value={state.profile.education}
              onChange={(event) =>
                onChangeProfile("education", event.target.value)
              }
              placeholder="B.Tech in CSE"
            />
          </label>
          <label>
            Skills
            <input
              value={state.profile.skills}
              onChange={(event) =>
                onChangeProfile("skills", event.target.value)
              }
              placeholder="React, Node, Figma"
            />
          </label>
          <label>
            Experience
            <input
              value={state.profile.experience}
              onChange={(event) =>
                onChangeProfile("experience", event.target.value)
              }
              placeholder="2 years, 3 startups, etc."
            />
          </label>
          <label>
            Bio
            <textarea
              value={state.profile.bio}
              onChange={(event) => onChangeProfile("bio", event.target.value)}
              placeholder="Short intro about you"
            />
          </label>
          <button
            type="button"
            className="dashboard-primary"
            onClick={onSaveProfile}
          >
            Save profile
          </button>
        </div>
      </div>

      <div className="profile-card">
        <h3>{role === "Innovator" ? "My posts" : "Saved ideas"}</h3>
        <div className="saved-list">
          {(role === "Innovator" ? myIdeas : savedIdeas).length ? (
            (role === "Innovator" ? myIdeas : savedIdeas).map((idea) => (
              <article className="saved-item" key={idea._id}>
                <strong>{idea.title}</strong>
                <p>{idea.problem_statment}</p>
              </article>
            ))
          ) : (
            <p className="empty-state">No items yet.</p>
          )}
        </div>
      </div>
    </section>
  );
}

function OtherUserProfile({
  user,
  isFollowing,
  onToggleFollow,
  onMessage,
  onClose,
  tokenId,
}) {
  return (
    <section className="panel">
      <div
        style={{
          padding: "1rem",
          borderBottom: "1px solid rgba(0,209,178,0.2)",
        }}
      >
        <button
          onClick={onClose}
          style={{
            background: "none",
            border: "none",
            color: "#00d1b2",
            cursor: "pointer",
            fontSize: "1rem",
          }}
        >
          ← Back to search
        </button>
      </div>

      <div
        className="profile-banner"
        style={{
          background:
            "linear-gradient(135deg, #1e2a78 0%, #8a2be2 50%, #00aaff 100%)",
          height: "200px",
          marginBottom: "-50px",
        }}
      ></div>

      <div className="profile-card">
        <div
          style={{
            display: "flex",
            gap: "1rem",
            alignItems: "flex-start",
            marginTop: "2rem",
          }}
        >
          <div
            className="profile-avatar"
            style={{
              fontSize: "2rem",
              width: "100px",
              height: "100px",
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "linear-gradient(135deg, #00d1b2 0%, #00aaff 100%)",
              color: "white",
              fontWeight: "bold",
            }}
          >
            {initials(`${user.firstname || ""} ${user.lastname || ""}`)}
          </div>
          <div style={{ flex: 1 }}>
            <h2>
              {`${user.firstname || ""} ${user.lastname || ""}`.trim() ||
                "Unknown user"}
            </h2>
            <p style={{ color: "#d4dce9", marginBottom: "1rem" }}>
              {getRoleFromUser(user)}
            </p>
            <p style={{ color: "#9ca7d4", marginBottom: "1.5rem" }}>
              {user.skill_stack || user.education || "Platform member"}
            </p>

            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button
                onClick={onToggleFollow}
                style={{
                  padding: "0.75rem 1.5rem",
                  background: isFollowing
                    ? "transparent"
                    : "linear-gradient(135deg, #00d1b2 0%, #00aaff 100%)",
                  color: isFollowing ? "#00d1b2" : "white",
                  border: isFollowing ? "2px solid #00d1b2" : "none",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontWeight: "600",
                  transition: "all 0.3s",
                }}
              >
                {isFollowing ? "✓ Following" : "Follow"}
              </button>

              <button
                onClick={onMessage}
                style={{
                  padding: "0.75rem 1.5rem",
                  background: "rgba(0,209,178,0.1)",
                  color: "#00d1b2",
                  border: "1px solid #00d1b2",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontWeight: "600",
                  transition: "all 0.3s",
                }}
              >
                Message
              </button>
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: "2rem",
            paddingTop: "2rem",
            borderTop: "1px solid rgba(0,209,178,0.1)",
          }}
        >
          <h3 style={{ marginBottom: "1rem" }}>About</h3>
          <p style={{ color: "#d4dce9" }}>
            {user.bio || "This user hasn't added a bio yet."}
          </p>
        </div>
      </div>
    </section>
  );
}

function PeopleResults({ people, onSelectUser }) {
  if (!people.length) {
    return (
      <p className="empty-state">
        No user results yet. Try searching by name or email.
      </p>
    );
  }

  return (
    <div className="dashboard-list">
      {people.map((person) => (
        <article
          className="dashboard-item dashboard-item--clickable"
          key={person._id}
          onClick={() => onSelectUser(person)}
        >
          <h4>
            {`${person.firstname || ""} ${person.lastname || ""}`.trim() ||
              "Unknown user"}
          </h4>
          <div className="dashboard-item-meta">
            {person.email} · {getRoleFromUser(person)}
          </div>
          <p>{person.skill_stack || person.education || "Platform member"}</p>
        </article>
      ))}
    </div>
  );
}

export default function SocialDashboard({ role }) {
  const navigate = useNavigate();
  const config = ROLE_CONFIG[role];
  const [ideas, setIdeas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [tab, setTab] = useState("home");
  const [search, setSearch] = useState("");
  const [peopleResults, setPeopleResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchCategory, setSearchCategory] = useState("ideas");
  const [searchError, setSearchError] = useState("");
  const [state, setState] = useState(() => loadState(role));
  const [composer, setComposer] = useState(() => ({ ...INITIAL_COMPOSER }));
  const [composerError, setComposerError] = useState("");
  const [composerSubmitting, setComposerSubmitting] = useState(false);
  const [commentDrafts, setCommentDrafts] = useState({});
  const [remoteInbox, setRemoteInbox] = useState([]);
  const [tokenId, setTokenId] = useState("");
  const [editingIdea, setEditingIdea] = useState(null);
  const [editForm, setEditForm] = useState({ ...INITIAL_COMPOSER });
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [ideaDetails, setIdeaDetails] = useState(null);
  const [stats, setStats] = useState({
    followers: 0,
    following: 0,
    likes: 0,
    comments: 0,
  });
  const [viewingUserId, setViewingUserId] = useState(null);
  const [viewingUserData, setViewingUserData] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("authtoken");
    const payload = decodeJwtPayload(token);
    setTokenId(payload?.id || "");
    if (!token) {
      navigate(config.signinPath);
      return;
    }

    let mounted = true;
    const load = async () => {
      try {
        setLoadError("");
        const feed = await apiFetch(config.feedEndpoint);
        if (mounted) {
          setIdeas(sortIdeas(feed.results || []));
        }

        const inbox = [];
        if (role === "inovator") {
          const [apps, joins] = await Promise.all([
            apiFetch("/inovator/mvp_applications"),
            apiFetch("/inovator/join_requests"),
          ]);
          (apps.result || []).forEach((item) =>
            inbox.push({
              id: `app-${item._id}`,
              icon: "✦",
              title: `MVP application from ${item.name}`,
              body: `${item.email} applied for ${item.role}.`,
              at: item.createdAt || new Date().toISOString(),
            }),
          );
          (joins.requests || []).forEach((item) =>
            inbox.push({
              id: `join-${item._id}`,
              icon: "✉",
              title: `Join request from ${item.name}`,
              body: `${item.email} wants to join as ${item.role}.`,
              at: item.createdAt || new Date().toISOString(),
            }),
          );
        }

        if (mounted) {
          setRemoteInbox(inbox);
        }
      } catch (err) {
        if (mounted)
          setLoadError(err.message || "Failed to load dashboard data");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, [config.feedEndpoint, config.signinPath, navigate, role]);

  useEffect(() => {
    localStorage.setItem(stateKey(role), JSON.stringify(state));
  }, [role, state]);

  useEffect(() => {
    if (tokenId && role === "inovator") {
      getStats(tokenId)
        .then(setStats)
        .catch((err) => console.error("Could not fetch stats:", err.message));
    }
  }, [tokenId, role]);

  useEffect(() => {
    let mounted = true;
    const timeoutId = window.setTimeout(() => {
      const runSearch = async () => {
        const term = search.trim();
        if (!term) {
          setPeopleResults([]);
          setSearchError("");
          return;
        }
        try {
          setSearchLoading(true);
          setSearchError("");
          const result = await apiFetch(
            `${config.searchEndpoint}?name=${encodeURIComponent(term)}`,
          );
          if (mounted) {
            setPeopleResults(result.search_results || []);
          }
        } catch (err) {
          if (mounted) setSearchError(err.message || "Search failed");
        } finally {
          if (mounted) setSearchLoading(false);
        }
      };

      runSearch();
    }, 300);
    return () => {
      mounted = false;
      window.clearTimeout(timeoutId);
    };
  }, [search, config.searchEndpoint]);

  const filteredIdeas = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return ideas;
    return ideas.filter((idea) => {
      const haystack =
        `${idea.title} ${idea.idea} ${idea.problem_statment} ${idea.description}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [ideas, search]);

  const myIdeas = useMemo(
    () => ideas.filter((idea) => String(idea.inovatorId) === String(tokenId)),
    [ideas, tokenId],
  );
  const savedIdeas = useMemo(
    () =>
      filteredIdeas.filter((idea) => state.savedIds.includes(ideaIdOf(idea))),
    [filteredIdeas, state.savedIds],
  );
  const homeIdeas = useMemo(() => {
    const following = filteredIdeas.filter((idea) =>
      state.followingIds.includes(authorIdOf(idea)),
    );
    return following.length ? following : filteredIdeas;
  }, [filteredIdeas, state.followingIds]);
  const commentsCount = Object.values(state.commentsByIdea).reduce(
    (total, list) => total + list.length,
    0,
  );
  const activeIdeas =
    tab === "home" ? homeIdeas : tab === "explore" ? filteredIdeas : [];
  const suggestionIdeas = useMemo(() => {
    const map = new Map();
    filteredIdeas.forEach((idea) => {
      const key = authorIdOf(idea);
      if (!map.has(key)) map.set(key, idea);
    });
    return Array.from(map.values());
  }, [filteredIdeas]);

  const persistInbox = (entry) => {
    setState((current) => ({
      ...current,
      inbox: [entry, ...current.inbox].slice(0, 30),
    }));
  };

  const ensureProfile = () => {
    const profile = state.profile;
    if (!profile.displayName || !profile.email || !profile.education) {
      throw new Error(
        "Complete your display name, email, and education in Profile first.",
      );
    }
  };

  const handleToggleFollow = async (idea) => {
    const id = authorIdOf(idea);
    const exists = state.followingIds.includes(id);
    try {
      if (exists) {
        await unfollow(id);
      } else {
        await toggleFollow(id);
      }
      setState((current) => ({
        ...current,
        followingIds: exists
          ? current.followingIds.filter((item) => item !== id)
          : [id, ...current.followingIds],
        inbox: [
          persistEvent(
            "follow",
            { ...idea, authorLabel: authorLabel(idea), icon: "◔" },
            exists
              ? `Unfollowed ${authorLabel(idea)}`
              : `Now following ${authorLabel(idea)}`,
          ),
          ...current.inbox,
        ].slice(0, 30),
      }));
    } catch (err) {
      setLoadError(err.message || "Could not follow/unfollow");
    }
  };

  const handleToggleLike = async (idea) => {
    const id = ideaIdOf(idea);
    const exists = state.likedIds.includes(id);
    try {
      if (exists) {
        await unlike(id);
      } else {
        await toggleLike(id);
      }
      setState((current) => ({
        ...current,
        likedIds: exists
          ? current.likedIds.filter((item) => item !== id)
          : [id, ...current.likedIds],
        inbox: [
          persistEvent(
            "like",
            {
              ...idea,
              authorLabel: authorLabel(idea),
              icon: exists ? "♡" : "♥",
            },
            exists
              ? `Removed your like from ${idea.title}`
              : `You liked ${idea.title}`,
          ),
          ...current.inbox,
        ].slice(0, 30),
      }));
    } catch (err) {
      setLoadError(err.message || "Could not like/unlike");
    }
  };

  const handleToggleSave = async (idea) => {
    const id = ideaIdOf(idea);
    const exists = state.savedIds.includes(id);
    try {
      await toggleSave(id);
      setState((current) => ({
        ...current,
        savedIds: exists
          ? current.savedIds.filter((item) => item !== id)
          : [id, ...current.savedIds],
        inbox: [
          persistEvent(
            "save",
            {
              ...idea,
              authorLabel: authorLabel(idea),
              icon: exists ? "↙" : "↗",
            },
            exists
              ? `Removed ${idea.title} from saved ideas`
              : `Saved ${idea.title} for later`,
          ),
          ...current.inbox,
        ].slice(0, 30),
      }));
    } catch (err) {
      setLoadError(err.message || "Could not save/unsave");
    }
  };

  const handleToggleComment = (ideaId) => {
    setState((current) => ({
      ...current,
      activeIdeaId: current.activeIdeaId === ideaId ? null : ideaId,
    }));
  };

  const handleCommentChange = (ideaId, value) => {
    setCommentDrafts((current) => ({
      ...current,
      [ideaId]: value,
    }));
  };

  const handleCommentSubmit = async (idea) => {
    const id = ideaIdOf(idea);
    const text = String(commentDrafts[id] || "").trim();
    if (!text) return;

    try {
      await addComment(id, text);
      setState((current) => ({
        ...current,
        commentsByIdea: {
          ...current.commentsByIdea,
          [id]: [
            {
              id: `${id}-${Date.now()}`,
              author: state.profile.displayName || ROLE_CONFIG[role].label,
              text,
              at: new Date().toISOString(),
            },
            ...(current.commentsByIdea[id] || []),
          ],
        },
        inbox: [
          persistEvent(
            "comment",
            { ...idea, authorLabel: authorLabel(idea), icon: "✎" },
            `Commented on ${idea.title}: ${text}`,
          ),
          ...current.inbox,
        ].slice(0, 30),
      }));
      setCommentDrafts((current) => ({
        ...current,
        [id]: "",
      }));
    } catch (err) {
      setLoadError(err.message || "Could not add comment");
    }
  };

  const openIdea = (idea) => {
    setIdeaDetails(idea);
    setTab("explore");
  };

  const handleApply = async (idea) => {
    try {
      if (role !== "freelancer")
        throw new Error("Apply is available for freelancers only.");
      ensureProfile();
      await apiFetch(config.applyEndpoint, {
        method: "POST",
        body: JSON.stringify({
          name: state.profile.displayName,
          email: state.profile.email,
          education: state.profile.education,
          role: ROLE_CONFIG[role].label,
          skill_stack: state.profile.skills
            ? state.profile.skills
                .split(",")
                .map((item) => item.trim())
                .filter(Boolean)
            : [],
          about_you:
            state.profile.bio ||
            state.profile.experience ||
            "Interested in this idea.",
          idea_title: idea.title,
        }),
      });
      persistInbox(
        persistEvent("apply", idea, `Application sent for ${idea.title}`),
      );
    } catch (err) {
      setLoadError(err.message || "Could not submit application");
    }
  };

  const handleJoin = async (idea) => {
    try {
      ensureProfile();
      await apiFetch(config.joinEndpoint, {
        method: "POST",
        body: JSON.stringify({
          name: state.profile.displayName,
          email: state.profile.email,
          education: state.profile.education,
          role: ROLE_CONFIG[role].label,
          experience: state.profile.experience || "Open to opportunities",
          about_you: state.profile.bio || "I’d love to join this team.",
          why_do_want_to_join: `I want to contribute to ${idea.title}.`,
          what_can_you_do:
            state.profile.skills || "Product, design, development",
          anything_to_say: `Let's build ${idea.title} together.`,
          idea_title: idea.title,
        }),
      });
      persistInbox(
        persistEvent("join", idea, `Join request sent for ${idea.title}`),
      );
    } catch (err) {
      setLoadError(err.message || "Could not send join request");
    }
  };

  const handleCreateIdea = async () => {
    if (role !== "inovator") return;
    try {
      ensureProfile();
      setComposerSubmitting(true);
      setComposerError("");
      await apiFetch(config.createEndpoint, {
        method: "POST",
        body: JSON.stringify({
          ...composer,
          do_you_have_mvp: composer.do_you_have_mvp === "yes",
          do_you_have_team: composer.do_you_have_team === "yes",
        }),
      });
      setComposer({ ...INITIAL_COMPOSER });
      const feed = await apiFetch(config.feedEndpoint);
      setIdeas(sortIdeas(feed.results || []));
      persistInbox(
        persistEvent(
          "idea",
          { title: composer.title, icon: "◎" },
          `Posted ${composer.title}`,
        ),
      );
    } catch (err) {
      setComposerError(err.message || "Could not post idea");
    } finally {
      setComposerSubmitting(false);
    }
  };

  const handleEditIdea = (idea) => {
    setEditingIdea(idea);
    setEditForm({
      title: idea.title || "",
      idea: idea.idea || "",
      problem_statment: idea.problem_statment || "",
      description: idea.description || "",
      do_you_have_mvp: idea.do_you_have_mvp ? "yes" : "no",
      do_you_have_team: idea.do_you_have_team ? "yes" : "no",
    });
    setTab("home");
  };

  const handleSaveEdit = async () => {
    if (!editingIdea) return;
    try {
      setEditSubmitting(true);
      await apiFetch(config.updateEndpoint, {
        method: "PUT",
        body: JSON.stringify({
          id: editingIdea._id,
          ...editForm,
          do_you_have_mvp: editForm.do_you_have_mvp === "yes",
          do_you_have_team: editForm.do_you_have_team === "yes",
        }),
      });
      setEditingIdea(null);
      const feed = await apiFetch(config.feedEndpoint);
      setIdeas(sortIdeas(feed.results || []));
    } catch (err) {
      setComposerError(err.message || "Could not update idea");
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleDeleteIdea = async (idea) => {
    try {
      await apiFetch(config.deleteEndpoint, {
        method: "DELETE",
        body: JSON.stringify({ title: idea.title }),
      });
      const feed = await apiFetch(config.feedEndpoint);
      setIdeas(sortIdeas(feed.results || []));
      setEditingIdea(null);
    } catch (err) {
      setLoadError(err.message || "Could not delete idea");
    }
  };

  const handleSaveProfile = () => {
    persistInbox(
      persistEvent(
        "profile",
        { title: "Profile", icon: "◎" },
        "Updated your profile",
      ),
    );
  };

  const updateProfile = (field, value) => {
    setState((current) => ({
      ...current,
      profile: {
        ...current.profile,
        [field]: value,
      },
    }));
  };

  const handleLogout = () => {
    localStorage.removeItem("authtoken");
    navigate("/selection");
  };

  const renderFeed = (feedIdeas) => (
    <section className="feed-column">
      <div className="section-heading">
        <div>
          <p className="eyebrow">
            {tab === "home" ? "Following" : "Discovery"}
          </p>
          <h2>
            {tab === "home"
              ? "Ideas from innovators you follow"
              : "All ideas across the platform"}
          </h2>
          <p>
            {tab === "home"
              ? "Home shows posts from your followed innovators first."
              : "Explore surfaces every idea in the ecosystem."}
          </p>
        </div>
        <span className="pill-badge">{feedIdeas.length} posts</span>
      </div>

      {editingIdea &&
        role === "inovator" &&
        String(editingIdea.inovatorId) === String(tokenId) && (
          <ComposerCard
            value={editForm}
            mode="edit"
            onChange={(event) =>
              setEditForm((current) => ({
                ...current,
                [event.target.name]: event.target.value,
              }))
            }
            onSubmit={handleSaveEdit}
            submitting={editSubmitting}
            error={composerError}
          />
        )}

      <div className="feed-list">
        {loading ? (
          <div className="feed-placeholder">Loading ideas...</div>
        ) : feedIdeas.length ? (
          feedIdeas.map((idea) => (
            <IdeaCard
              key={idea._id}
              role={role}
              idea={idea}
              state={state}
              commentDraft={commentDrafts[ideaIdOf(idea)] || ""}
              commentOpen={state.activeIdeaId === ideaIdOf(idea)}
              canApply={role === "freelancer"}
              onToggleFollow={handleToggleFollow}
              onToggleLike={handleToggleLike}
              onToggleSave={handleToggleSave}
              onToggleComment={handleToggleComment}
              onCommentChange={handleCommentChange}
              onCommentSubmit={handleCommentSubmit}
              onApply={handleApply}
              onJoin={handleJoin}
              onOpenIdea={openIdea}
              onEdit={handleEditIdea}
              onDelete={handleDeleteIdea}
              isOwnIdea={String(idea.inovatorId) === String(tokenId)}
            />
          ))
        ) : (
          <div className="feed-placeholder">
            No ideas yet. Follow innovators to fill your home feed.
          </div>
        )}
      </div>
    </section>
  );

  return (
    <div className="social-dashboard">
      <Navbar
        profileName={state.profile.displayName || `${ROLE_CONFIG[role].label} User`}
        roleLabel={ROLE_CONFIG[role].label}
        activeTab={tab}
        onNavigate={setTab}
        onLogout={handleLogout}
        query={search}
        onQueryChange={setSearch}
        searchCategory={searchCategory}
        onCategoryChange={setSearchCategory}
        ideas={filteredIdeas}
        users={peopleResults}
        loading={searchLoading}
        error={searchError}
        onSelectUser={(person) => {
          setViewingUserData(person);
          setViewingUserId(person._id);
        }}
        onSelectIdea={openIdea}
      />
      <main className="social-main">

        <SocialStories
          ideas={filteredIdeas}
          followingIds={state.followingIds}
          onToggleFollow={handleToggleFollow}
        />

        {role === "inovator" && tab === "home" && !editingIdea && (
          <ComposerCard
            value={composer}
            onChange={(event) =>
              setComposer((current) => ({
                ...current,
                [event.target.name]: event.target.value,
              }))
            }
            onSubmit={handleCreateIdea}
            submitting={composerSubmitting}
            error={composerError}
          />
        )}

        {loadError && <div className="dashboard-error">{loadError}</div>}

        {(tab === "home" || tab === "explore") && renderFeed(activeIdeas)}

        {tab === "search" && (
          <section className="panel-stack">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Search</p>
                <h2>Search ideas and people</h2>
                <p>
                  Find collaborators, follow innovators, and discover ideas with
                  one query.
                </p>
              </div>
              <span className="pill-badge">
                {search.trim() ? search.trim() : "Type a name"}
              </span>
            </div>
            <div className="dashboard-grid">
              <div className="dashboard-card">
                <h3>Idea results</h3>
                {search.trim() ? (
                  <div className="dashboard-list">
                    {filteredIdeas.length ? (
                      filteredIdeas.map((idea) => (
                        <div className="dashboard-item" key={idea._id}>
                          <div className="dashboard-item-header">
                            <div>
                              <h4>{idea.title}</h4>
                              <div className="dashboard-item-meta">
                                {idea.problem_statment}
                              </div>
                            </div>
                            <span className="dashboard-pill">
                              {idea.do_you_have_team ? "Team complete" : "Open"}
                            </span>
                          </div>
                          <p>{idea.description}</p>
                        </div>
                      ))
                    ) : (
                      <p className="empty-state">No matching ideas.</p>
                    )}
                  </div>
                ) : (
                  <p className="empty-state">
                    Search ideas by title or problem statement.
                  </p>
                )}
              </div>

              <div className="dashboard-card">
                <h3>People results</h3>
                {searchLoading ? (
                  <p className="empty-state">Searching users...</p>
                ) : (
                  <PeopleResults
                    people={peopleResults}
                    onSelectUser={(person) => {
                      setViewingUserData(person);
                      setViewingUserId(person._id);
                    }}
                  />
                )}
              </div>
            </div>
          </section>
        )}

        {tab === "inbox" && (
          <InboxView
            role={role}
            state={state}
            remoteInbox={remoteInbox}
            tokenId={tokenId}
          />
        )}

        {tab === "profile" && (
          <ProfileView
            role={role}
            state={state}
            onChangeProfile={updateProfile}
            onSaveProfile={handleSaveProfile}
            savedIdeas={savedIdeas}
            myIdeas={myIdeas}
            followingCount={stats.following}
            likedCount={stats.likes}
            commentsCount={stats.comments}
            followerCount={stats.followers}
            tokenId={tokenId}
          />
        )}

        {viewingUserId && viewingUserData && (
          <OtherUserProfile
            user={viewingUserData}
            isFollowing={state.followingIds.includes(viewingUserId)}
            onToggleFollow={() =>
              handleToggleFollow({ inovatorId: viewingUserId })
            }
            onMessage={() => setTab("inbox")}
            onClose={() => {
              setViewingUserId(null);
              setViewingUserData(null);
            }}
            tokenId={tokenId}
          />
        )}
      </main>
    </div>
  );
}
