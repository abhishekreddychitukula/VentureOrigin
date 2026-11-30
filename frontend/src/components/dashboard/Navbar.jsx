import React, { useEffect, useRef, useState } from "react";

function initials(value) {
  const parts = String(value || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return parts.length
    ? parts
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join("")
    : "IG";
}

export default function Navbar({
  profileName,
  roleLabel,
  activeTab,
  onNavigate,
  onLogout,
  query,
  onQueryChange,
  searchCategory,
  onCategoryChange,
  ideas,
  users,
  loading,
  error,
  onSelectUser,
  onSelectIdea,
}) {
  const [isFloating, setIsFloating] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const searchRef = useRef(null);
  const profileRef = useRef(null);
  const showResults = isFocused;

  useEffect(() => {
    const handleScroll = () => setIsFloating(window.scrollY > 100);
    const handleOutsideClick = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsFocused(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("mousedown", handleOutsideClick);
    handleScroll();
    return () => {
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  const handleKeyDown = (event) => {
    if (event.key === "Escape") {
      setIsFocused(false);
      event.currentTarget.blur();
    }
    if (event.key === "Enter" && query.trim()) {
      onNavigate("search");
      setIsFocused(false);
    }
  };

  return (
    <header className={`top-navbar ${isFloating ? "top-navbar--floating" : ""}`}>
      <button
        type="button"
        className="navbar-brand"
        onClick={() => onNavigate("home")}
        aria-label="Go to IdeaGram home"
      >
        <span className="navbar-brand-mark">I</span>
        <span className="navbar-brand-name">IdeaGram</span>
      </button>

      <div className="navbar-search" ref={searchRef}>
        <label className="navbar-search-field">
          <span aria-hidden="true">⌕</span>
          <input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            onFocus={() => setIsFocused(true)}
            onKeyDown={handleKeyDown}
            placeholder="Search ideas, users, or topics..."
            aria-label="Search ideas, users, or topics"
            aria-expanded={showResults}
            aria-controls="navbar-search-results"
          />
        </label>

        {showResults && (
          <div className="navbar-search-dropdown" id="navbar-search-results">
            <div className="search-tabs" role="tablist" aria-label="Search category">
              {[
                { key: "ideas", label: "Ideas" },
                { key: "users", label: "Users" },
              ].map((category) => (
                <button
                  type="button"
                  role="tab"
                  aria-selected={searchCategory === category.key}
                  className={searchCategory === category.key ? "search-tab search-tab--active" : "search-tab"}
                  onClick={() => onCategoryChange(category.key)}
                  key={category.key}
                >
                  {category.label}
                </button>
              ))}
            </div>

            {loading && <p className="search-state">Searching...</p>}
            {!loading && error && <p className="search-state search-state--error">{error}</p>}
            {!loading && !error && searchCategory === "ideas" && (
              !query.trim() ? <p className="search-state">Start typing to search ideas.</p> : ideas.length ? (
                <div className="search-results">
                  {ideas.slice(0, 5).map((idea) => (
                    <button type="button" className="search-result" key={idea._id} onClick={() => onSelectIdea(idea)}>
                      <span className="search-result-icon" aria-hidden="true">✦</span>
                      <span>
                        <strong>{idea.title || "Untitled idea"}</strong>
                        <small>{idea.description || idea.problem_statment || "Idea project"}</small>
                      </span>
                    </button>
                  ))}
                </div>
              ) : <p className="search-state">No matching ideas.</p>
            )}
            {!loading && !error && searchCategory === "users" && (
              !query.trim() ? <p className="search-state">Start typing to search users.</p> : users.length ? (
                <div className="search-results">
                  {users.slice(0, 5).map((person) => {
                    const name = `${person.firstname || ""} ${person.lastname || ""}`.trim() || "Unknown user";
                    return (
                      <button type="button" className="search-result" key={person._id} onClick={() => onSelectUser(person)}>
                        <span className="search-result-avatar">{initials(name)}</span>
                        <span>
                          <strong>{name}</strong>
                          <small>@{(person.email || "member").split("@")[0]}</small>
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : <p className="search-state">No matching users.</p>
            )}
            <button type="button" className="search-see-all" onClick={() => { onNavigate("search"); setIsFocused(false); }}>
              See all results
            </button>
          </div>
        )}
      </div>

      <nav className="navbar-actions" aria-label="Main navigation">
        <button type="button" className={activeTab === "explore" ? "navbar-action navbar-action--active" : "navbar-action"} onClick={() => onNavigate("explore")}>
          <span aria-hidden="true">⌕</span><span>Explore</span>
        </button>
        <button type="button" className={activeTab === "inbox" ? "navbar-action navbar-action--active" : "navbar-action"} onClick={() => onNavigate("inbox")}>
          <span aria-hidden="true">✉</span><span>Inbox</span>
        </button>
        <div className="navbar-profile" ref={profileRef}>
          <button type="button" className="navbar-avatar" onClick={() => setProfileOpen((open) => !open)} aria-label="Open profile menu" aria-expanded={profileOpen}>
            {initials(profileName)}
          </button>
          {profileOpen && (
            <div className="profile-menu">
              <strong>{profileName || `${roleLabel} User`}</strong>
              <button type="button" onClick={() => { onNavigate("profile"); setProfileOpen(false); }}>View profile</button>
              <button type="button" onClick={onLogout}>Log out</button>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
