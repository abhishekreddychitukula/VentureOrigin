import React, { useEffect, useRef, useState } from "react";
import Avatar from "./Avatar";
import {
  authorIdOf,
  authorLabel,
  formatTime,
  ideaIdOf,
} from "./utils";

export default function ExploreReels({
  ideas,
  role,
  currentUserId,
  followingIds,
  likedIds,
  savedIds,
  appliedIds,
  joinedIds,
  commentsByIdea,
  loading,
  onToggleFollow,
  onToggleLike,
  onToggleSave,
  onOpenIdea,
  onOpenComments,
  onApply,
  onJoin,
  onEdit,
  onDelete,
}) {
  const viewportRef = useRef(null);
  const cardRefs = useRef([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex((idx) =>
      ideas.length ? Math.min(idx, ideas.length - 1) : 0,
    );
  }, [ideas.length]);

  useEffect(() => {
    const root = viewportRef.current;
    if (!root || !ideas.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-index"));
            if (!Number.isNaN(idx)) setActiveIndex(idx);
          }
        });
      },
      { root, threshold: 0.65 },
    );

    cardRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [ideas]);

  const scrollToIndex = (nextIndex) => {
    const clamped = Math.max(0, Math.min(nextIndex, ideas.length - 1));
    const el = cardRefs.current[clamped];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      setActiveIndex(clamped);
    }
  };

  useEffect(() => {
    const onKeyDown = (event) => {
      const tag = event.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (event.key === "ArrowDown") {
        event.preventDefault();
        scrollToIndex(activeIndex + 1);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        scrollToIndex(activeIndex - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (loading) {
    return (
      <section className="reels-stage view-enter">
        <div className="reel-skeleton" aria-hidden="true" />
      </section>
    );
  }

  if (!ideas.length) {
    return (
      <section className="reels-stage view-enter">
        <div className="feed-empty-card">
          <h3>No ideas in Explore yet</h3>
          <p>Check back soon or create the first venture on OST.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="reels-stage view-enter" aria-label="Explore ideas reels">
      <div className="reels-viewport" ref={viewportRef}>
        {ideas.map((idea, index) => {
          const id = ideaIdOf(idea);
          const authorId = authorIdOf(idea);
          const author = authorLabel(idea);
          const isOwn = String(authorId) === String(currentUserId);
          const isFollowing = followingIds.includes(authorId);
          const isLiked = likedIds.includes(id);
          const isSaved = savedIds.includes(id);
          const hasApplied = appliedIds.includes(id);
          const hasJoined = joinedIds.includes(id);
          const commentCount =
            commentsByIdea[id] !== undefined
              ? commentsByIdea[id].length
              : idea.commentCount || 0;
          const likeCount = Math.max(
            0,
            (idea.likeCount || 0) +
              (isLiked ? 1 : 0) -
              (idea.initiallyLiked ? 1 : 0),
          );
          const openToFreelancers = !idea.do_you_have_team;
          const videoUrl = idea.video || idea.vedio;

          return (
            <div
              key={id}
              data-index={index}
              ref={(el) => {
                cardRefs.current[index] = el;
              }}
              className="reel-slide"
            >
              <article className="reel-card">
                <div className="reel-top">
                  <div className="reel-tags">
                    <span className="reel-pill">
                      {openToFreelancers ? "Recruiting" : "Team ready"}
                    </span>
                    <span className="reel-pill reel-pill--soft">
                      {idea.do_you_have_mvp ? "MVP Ready" : "Concept"}
                    </span>
                  </div>
                  <span className="reel-counter">
                    {index + 1} / {ideas.length}
                  </span>
                </div>

                <div className="reel-center" onClick={() => onOpenIdea(idea)}>
                  <p className="reel-problem">
                    {idea.problem_statment || "Solving a real problem"}
                  </p>
                  <h2 className="reel-title">{idea.title}</h2>
                  <p className="reel-body">
                    {idea.idea || idea.description || "Tap to view full pitch"}
                  </p>
                  {idea.description && idea.idea && (
                    <p className="reel-description">{idea.description}</p>
                  )}
                  {videoUrl && (
                    <a
                      href={videoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="reel-video-btn"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <svg className="reel-inline-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <polygon points="7 5 19 12 7 19 7 5" />
                      </svg>
                      Watch pitch video
                    </a>
                  )}
                </div>

                {/* Left-bottom innovator details (Instagram Reels style) */}
                <div className="reel-bottom-left">
                  <div className="reel-author-row">
                    <Avatar
                      src={idea.authorAvatar}
                      name={author}
                      className="reel-avatar"
                    />
                    <div className="reel-author-meta">
                      <strong>{author}</strong>
                      <span>{formatTime(idea.createdAt)}</span>
                    </div>
                    {!isOwn && authorId && (
                      <button
                        type="button"
                        className={`reel-follow-btn ${isFollowing ? "reel-follow-btn--active" : ""}`}
                        onClick={() => onToggleFollow(idea)}
                      >
                        {isFollowing ? "Following" : "Follow"}
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    className="reel-more-link"
                    onClick={() => onOpenIdea(idea)}
                  >
                    Read full details
                  </button>
                </div>
              </article>

              {/* Right-side vertical actions rail (Instagram Reels style) */}
              <div className="reel-actions-rail">
                <button
                  type="button"
                  className={`reel-action ${isLiked ? "reel-action--liked" : ""}`}
                  onClick={() => onToggleLike(idea)}
                  aria-label="Like idea"
                >
                  <span className="reel-action-circle">
                    <svg className="reel-svg" viewBox="0 0 24 24" fill={isLiked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 20.5l-1.4-1.3C5.6 14.7 2.5 11.9 2.5 8.4A4.9 4.9 0 0 1 7.4 3.5c1.9 0 3.5 1 4.6 2.4a5.8 5.8 0 0 1 4.6-2.4 4.9 4.9 0 0 1 4.9 4.9c0 3.5-3.1 6.3-8.1 10.8L12 20.5z" />
                    </svg>
                  </span>
                  <span>
                    {idea.likeCount !== undefined
                      ? likeCount
                      : isLiked
                        ? "Liked"
                        : "Like"}
                  </span>
                </button>

                <button
                  type="button"
                  className="reel-action"
                  onClick={() => onOpenComments(idea)}
                  aria-label="Comments"
                >
                  <span className="reel-action-circle">
                    <svg className="reel-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6A8.4 8.4 0 0 1 12.5 3h.5a8.5 8.5 0 0 1 8 8v.5z" />
                    </svg>
                  </span>
                  <span>{commentCount}</span>
                </button>

                <button
                  type="button"
                  className={`reel-action ${isSaved ? "reel-action--saved" : ""}`}
                  onClick={() => onToggleSave(idea)}
                  aria-label="Save idea"
                >
                  <span className="reel-action-circle">
                    <svg className="reel-svg" viewBox="0 0 24 24" fill={isSaved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M6 3.5h12a1 1 0 0 1 1 1V21l-7-4.5L5 21V4.5a1 1 0 0 1 1-1z" />
                    </svg>
                  </span>
                  <span>{isSaved ? "Saved" : "Save"}</span>
                </button>

                {role === "freelancer" && openToFreelancers && (
                  <button
                    type="button"
                    className={`reel-action ${hasApplied ? "reel-action--done" : ""}`}
                    disabled={hasApplied}
                    onClick={() => onApply(idea)}
                    aria-label="Apply to idea"
                  >
                    <span className="reel-action-circle">
                      <svg className="reel-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        {hasApplied ? (
                          <polyline points="5 12 10 17 19 7" />
                        ) : (
                          <>
                            <rect x="4" y="7" width="16" height="13" rx="2" />
                            <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                          </>
                        )}
                      </svg>
                    </span>
                    <span>{hasApplied ? "Applied" : "Apply"}</span>
                  </button>
                )}

                {!isOwn && (
                  <button
                    type="button"
                    className={`reel-action ${hasJoined ? "reel-action--done" : ""}`}
                    disabled={hasJoined}
                    onClick={() => onJoin(idea)}
                    aria-label="Join team"
                  >
                    <span className="reel-action-circle">
                      <svg className="reel-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        {hasJoined ? (
                          <polyline points="5 12 10 17 19 7" />
                        ) : (
                          <>
                            <path d="M12 5v14" />
                            <path d="M5 12h14" />
                          </>
                        )}
                      </svg>
                    </span>
                    <span>{hasJoined ? "Sent" : "Join"}</span>
                  </button>
                )}

                {isOwn && role === "inovator" && (
                  <>
                    <button
                      type="button"
                      className="reel-action"
                      onClick={() => onEdit(idea)}
                      aria-label="Edit idea"
                    >
                      <span className="reel-action-circle">
                        <svg className="reel-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M12 20h9" />
                          <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
                        </svg>
                      </span>
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      className="reel-action reel-action--danger"
                      onClick={() => onDelete(idea)}
                      aria-label="Delete idea"
                    >
                      <span className="reel-action-circle">
                        <svg className="reel-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M3 6h18" />
                          <path d="M8 6V4h8v2" />
                          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                        </svg>
                      </span>
                      <span>Delete</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  className="reel-action"
                  onClick={() => onOpenIdea(idea)}
                  aria-label="Open details"
                >
                  <span className="reel-action-circle">
                    <svg className="reel-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M7 17L17 7" />
                      <path d="M9 7h8v8" />
                    </svg>
                  </span>
                  <span>Open</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {ideas.length > 1 && (
        <div className="reels-nav-arrows">
          <button
            type="button"
            className="reel-nav-btn"
            disabled={activeIndex <= 0}
            onClick={() => scrollToIndex(activeIndex - 1)}
            aria-label="Previous idea"
          >
            <svg className="reel-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="18 15 12 9 6 15" />
            </svg>
          </button>
          <button
            type="button"
            className="reel-nav-btn"
            disabled={activeIndex >= ideas.length - 1}
            onClick={() => scrollToIndex(activeIndex + 1)}
            aria-label="Next idea"
          >
            <svg className="reel-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        </div>
      )}
    </section>
  );
}
