import React, { useEffect } from "react";
import Avatar from "./Avatar";
import {
  authorIdOf,
  authorLabel,
  formatTime,
} from "./utils";

export default function IdeaDetailModal({
  idea,
  role,
  currentUserId,
  isLiked,
  isSaved,
  isFollowing,
  hasApplied,
  hasJoined,
  onClose,
  onToggleFollow,
  onToggleLike,
  onToggleSave,
  onApply,
  onJoin,
}) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  if (!idea) return null;

  const authorId = authorIdOf(idea);
  const author = authorLabel(idea);
  const isOwnIdea = String(authorId) === String(currentUserId);
  const openToFreelancers = !idea.do_you_have_team;
  const videoLink = idea.video || idea.vedio;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={idea.title}
      onClick={onClose}
    >
      <div className="modal-card" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div className="idea-card-header" style={{ flex: 1 }}>
            <Avatar
              src={idea.authorAvatar}
              name={author}
              className="story-avatar story-avatar--small"
            />
            <div className="idea-card-author">
              <div className="idea-card-title-row">
                <strong>{author}</strong>
                <span className="idea-time">{formatTime(idea.createdAt)}</span>
              </div>
              <p>{idea.problem_statment || "Startup concept"}</p>
            </div>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close idea details"
          >
            ×
          </button>
        </div>

        <div className="modal-badges">
          <span className="pill-badge">
            {openToFreelancers ? "Open to freelancers" : "Team complete"}
          </span>
          <span className="pill-badge pill-badge--neutral">
            {idea.do_you_have_mvp ? "MVP Ready" : "Concept Stage"}
          </span>
        </div>

        <h2 className="modal-title">{idea.title}</h2>

        {idea.idea && (
          <div className="modal-section">
            <h4>Core idea</h4>
            <p>{idea.idea}</p>
          </div>
        )}

        {idea.description && (
          <div className="modal-section">
            <h4>Details</h4>
            <p>{idea.description}</p>
          </div>
        )}

        {videoLink && (
          <a
            className="modal-video-link"
            href={videoLink}
            target="_blank"
            rel="noreferrer"
          >
            Watch demo video
          </a>
        )}

        <div className="idea-actions">
          <button
            type="button"
            className={`action-button ${isLiked ? "action-button--active" : ""}`}
            onClick={() => onToggleLike(idea)}
          >
            <svg className="action-svg" viewBox="0 0 24 24" fill={isLiked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 20.5l-1.4-1.3C5.6 14.7 2.5 11.9 2.5 8.4A4.9 4.9 0 0 1 7.4 3.5c1.9 0 3.5 1 4.6 2.4a5.8 5.8 0 0 1 4.6-2.4 4.9 4.9 0 0 1 4.9 4.9c0 3.5-3.1 6.3-8.1 10.8L12 20.5z" />
            </svg>
            <span>Like</span>
          </button>
          <button
            type="button"
            className={`action-button ${isSaved ? "action-button--active" : ""}`}
            onClick={() => onToggleSave(idea)}
          >
            <svg className="action-svg" viewBox="0 0 24 24" fill={isSaved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 3.5h12a1 1 0 0 1 1 1V21l-7-4.5L5 21V4.5a1 1 0 0 1 1-1z" />
            </svg>
            <span>{isSaved ? "Saved" : "Save"}</span>
          </button>
          {!isOwnIdea && authorId && (
            <button
              type="button"
              className={`action-button ${isFollowing ? "action-button--active" : ""}`}
              onClick={() => onToggleFollow(idea)}
            >
              {isFollowing ? "Following" : "Follow"}
            </button>
          )}
          {role === "freelancer" && openToFreelancers && (
            <button
              type="button"
              className={`action-button ${hasApplied ? "action-button--done" : "action-button--highlight"}`}
              disabled={hasApplied}
              onClick={() => onApply(idea)}
            >
              {hasApplied ? "Applied" : "Apply"}
            </button>
          )}
          {!isOwnIdea && (
            <button
              type="button"
              className={`action-button ${hasJoined ? "action-button--done" : "action-button--highlight"}`}
              disabled={hasJoined}
              onClick={() => onJoin(idea)}
            >
              {hasJoined ? "Requested" : "Join Team"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
