import React from "react";
import Avatar from "./Avatar";

function NavIcon({ name }) {
  switch (name) {
    case "home":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1z" />
        </svg>
      );
    case "explore":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="4" />
          <polygon points="10 8.5 16 12 10 15.5 10 8.5" fill="currentColor" stroke="none" />
        </svg>
      );
    case "messages":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
      );
    case "search":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="7" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      );
    case "inbox":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      );
    case "create":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <line x1="12" y1="8" x2="12" y2="16" />
          <line x1="8" y1="12" x2="16" y2="12" />
        </svg>
      );
    case "sun":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      );
    case "moon":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
      );
  }
}

export default function Sidebar({
  role,
  profileName,
  profileAvatar,
  activeTab,
  theme,
  inboxCount,
  unreadMessages,
  onNavigate,
  onCreateIdea,
  onToggleTheme,
  onLogout,
}) {
  const items = [
    { key: "home", label: "Home", icon: "home" },
    { key: "explore", label: "Explore", icon: "explore" },
    {
      key: "messages",
      label: "Messages",
      icon: "messages",
      badge: unreadMessages,
    },
    { key: "search", label: "Search", icon: "search" },
    { key: "inbox", label: "Activity", icon: "inbox", badge: inboxCount },
  ];

  const handleAction = (fn) => (event) => {
    event.currentTarget.blur();
    fn();
  };

  return (
    <aside className="ost-sidebar" aria-label="Primary navigation">
      <button
        type="button"
        className="sidebar-brand"
        onClick={handleAction(() => onNavigate("home"))}
        aria-label="Go to OST Home"
      >
        <span className="sidebar-brand-mark">O</span>
        <span className="sidebar-brand-text">OST</span>
      </button>

      <nav className="sidebar-nav">
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`sidebar-link ${activeTab === item.key ? "sidebar-link--active" : ""}`}
            onClick={handleAction(() => onNavigate(item.key))}
            aria-current={activeTab === item.key ? "page" : undefined}
          >
            <span className="sidebar-icon">
              <NavIcon name={item.icon} />
              {item.badge > 0 && (
                <span className="sidebar-badge">
                  {item.badge > 9 ? "9+" : item.badge}
                </span>
              )}
            </span>
            <span className="sidebar-label">{item.label}</span>
          </button>
        ))}

        {role === "inovator" && (
          <button
            type="button"
            className="sidebar-link"
            onClick={handleAction(onCreateIdea)}
          >
            <span className="sidebar-icon">
              <NavIcon name="create" />
            </span>
            <span className="sidebar-label">Create</span>
          </button>
        )}

        <button
          type="button"
          className={`sidebar-link ${activeTab === "profile" ? "sidebar-link--active" : ""}`}
          onClick={handleAction(() => onNavigate("profile"))}
          aria-current={activeTab === "profile" ? "page" : undefined}
        >
          <Avatar
            src={profileAvatar}
            name={profileName}
            className="sidebar-avatar"
          />
          <span className="sidebar-label">Profile</span>
        </button>
      </nav>

      <div className="sidebar-footer">
        <button
          type="button"
          className="sidebar-link"
          onClick={handleAction(onToggleTheme)}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
        >
          <span className="sidebar-icon">
            <NavIcon name={theme === "dark" ? "sun" : "moon"} />
          </span>
          <span className="sidebar-label">
            {theme === "dark" ? "Light mode" : "Dark mode"}
          </span>
        </button>

        <button
          type="button"
          className="sidebar-link sidebar-link--logout"
          onClick={handleAction(onLogout)}
        >
          <span className="sidebar-icon">
            <NavIcon name="logout" />
          </span>
          <span className="sidebar-label">Log out</span>
        </button>
      </div>
    </aside>
  );
}
