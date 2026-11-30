import React, { useEffect } from "react";
import { authorLabel, ideaIdOf } from "./utils";

export default function CommentsModal({
  idea,
  comments,
  commentsLoading,
  commentDraft,
  onClose,
  onCommentChange,
  onCommentSubmit,
}) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  if (!idea) return null;

  const id = ideaIdOf(idea);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Comments on ${idea.title}`}
      onClick={onClose}
    >
      <div
        className="modal-card comments-modal-card"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="comments-modal-head">
          <div>
            <h3>Comments ({comments.length})</h3>
            <p>
              {idea.title} · {authorLabel(idea)}
            </p>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close comments"
          >
            ×
          </button>
        </div>

        <div className="comments-modal-body">
          {commentsLoading ? (
            <p className="empty-state">Loading comments...</p>
          ) : comments.length ? (
            <div className="comment-list">
              {comments.map((comment) => (
                <div
                  className="comment-item"
                  key={comment._id || comment.id}
                >
                  <strong>{comment.author || "Member"}</strong>
                  <span>{comment.text}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-state">
              No comments yet. Be the first to share feedback.
            </p>
          )}
        </div>

        <div className="comments-modal-foot">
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
              autoFocus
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
      </div>
    </div>
  );
}
