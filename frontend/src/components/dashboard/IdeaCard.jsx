import React from "react";
import Avatar from "./Avatar";
import {
  authorIdOf,
  authorLabel,
  formatTime,
  ideaIdOf,
} from "./utils";

export default function IdeaCard({
  role,
  idea,
  index = 0,
  isLiked,
  isSaved,
  isFollowing,
  hasApplied,
  hasJoined,
  comments,
  commentDraft,
  commentOpen,
  commentsLoading,
  canApply,
  isOwnIdea,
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
}) {
  const id = ideaIdOf(idea);
  const authorId = authorIdOf(idea);
  const author = authorLabel(idea);
  const openToFreelancers = !idea.do_you_have_team;
  const commentCount =
    comments.length > 0 || idea.commentCount === undefined
      ? comments.length
      : idea.commentCount;

  return (
    <article
      className="idea-card"
      style={{ animationDelay: `${Math.min(index, 6) * 55}ms` }}
    >
      <div className="idea-card-header">
        <Avatar
          src={idea.authorAvatar}
          name={author}
          className={`story-avatar story-avatar--small ${isFollowing ? "story-avatar--active" : ""}`}
        />
        <div className="idea-card-author">
          <div className="idea-card-title-row">
            <strong>{author}</strong>
            <span className="idea-time">{formatTime(idea.createdAt)}</span>
          </div>
          <p>{idea.problem_statment || "Building something new"}</p>
        </div>
        {!isOwnIdea && authorId && (
          <button
            type="button"
            className={`pill-button ${isFollowing ? "pill-button--active" : ""}`}
            onClick={() => onToggleFollow(idea)}
          >
            {isFollowing ? "Following" : "Follow"}
          </button>
        )}
      </div>

      <div className="idea-hero" onClick={() => onOpenIdea(idea)} role="button" tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onOpenIdea(idea);
          }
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
          <span>{idea.do_you_have_mvp ? "MVP READY" : "EARLY STAGE"}</span>
          <strong>{openToFreelancers ? "Recruiting" : "Active team"}</strong>
          {(idea.video || idea.vedio) && (
            <a
              href={idea.video || idea.vedio}
              target="_blank"
              rel="noreferrer"
              onClick={(event) => event.stopPropagation()}
            >
              Watch demo
            </a>
          )}
        </div>
      </div>

      <div className="idea-actions">
        <button
          type="button"
          className={`action-button action-button--like ${isLiked ? "action-button--active" : ""}`}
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
        <button
          type="button"
          className={`action-button ${commentOpen ? "action-button--active" : ""}`}
          onClick={() => onToggleComment(id)}
        >
          <svg className="action-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6A8.4 8.4 0 0 1 12.5 3h.5a8.5 8.5 0 0 1 8 8v.5z" />
          </svg>
          <span>Comment</span>
        </button>
        {canApply && openToFreelancers && (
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
        <button
          type="button"
          className="action-button"
          onClick={() => onOpenIdea(idea)}
        >
          Open
        </button>
        {isOwnIdea && role === "inovator" && (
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
              className="action-button action-button--danger"
              onClick={() => onDelete(idea)}
            >
              Delete
            </button>
          </>
        )}
      </div>

      <div className="idea-meta-row">
        <span>
          {commentCount} {commentCount === 1 ? "comment" : "comments"}
        </span>
        <span>
          {idea.do_you_have_team ? "Team complete" : "Seeking collaborators"}
        </span>
      </div>

      {commentOpen && (
        <div className="comment-panel">
          <div className="comment-list">
            {commentsLoading ? (
              <p className="empty-state">Loading comments...</p>
            ) : comments.length ? (
              comments.map((comment) => (
                <div
                  className="comment-item"
                  key={comment._id || comment.id}
                >
                  <strong>{comment.author || "Member"}</strong>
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
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  onCommentSubmit(idea);
                }
              }}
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
