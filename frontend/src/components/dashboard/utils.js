export const ROLE_CONFIG = {
  inovator: {
    label: "Innovator",
    feedEndpoint: "/inovator/ideas",
    signinPath: "/inovator/signin",
    searchEndpoint: "/inovator/search_user",
    createEndpoint: "/inovator/add_idea",
    updateEndpoint: "/inovator/add_update",
    deleteEndpoint: "/inovator/delete-idea",
    joinEndpoint: "/inovator/join_team",
    tagline: "Build the next thing people will follow.",
  },
  investor: {
    label: "Investor",
    feedEndpoint: "/investor/ideas",
    signinPath: "/investor/signin",
    searchEndpoint: "/investor/search_user",
    joinEndpoint: "/investor/join_team",
    tagline: "Track promising ideas before everyone else.",
  },
  freelancer: {
    label: "Freelancer",
    feedEndpoint: "/freelancer/ideas",
    signinPath: "/freelancer/signin",
    searchEndpoint: "/freelancer/search_user",
    applyEndpoint: "/freelancer/mvp_application",
    joinEndpoint: "/freelancer/join_team",
    tagline: "Find open ideas and build with the right team.",
  },
};

export const INITIAL_COMPOSER = {
  title: "",
  idea: "",
  problem_statment: "",
  description: "",
  vedio: "",
  do_you_have_mvp: "no",
  do_you_have_team: "no",
};

export function decodeJwtPayload(token) {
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

export function ideaIdOf(idea) {
  return String(idea?._id || idea?.id || "");
}

export function authorIdOf(idea) {
  return String(idea?.inovatorId || idea?.inovator_id || "");
}

export function shortId(value) {
  return (
    String(value || "")
      .slice(-4)
      .toUpperCase() || "0000"
  );
}

export function initials(value) {
  const parts = String(value || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "OS";
  return parts
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

export function authorLabel(idea) {
  if (idea?.authorName && String(idea.authorName).trim()) {
    return String(idea.authorName).trim();
  }
  const id = authorIdOf(idea);
  return id ? `Innovator ${shortId(id)}` : "Innovator";
}

export function formatTime(value) {
  if (!value) return "just now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "recent";
  const diffSec = Math.max(0, Math.round((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return "just now";
  const minutes = Math.round(diffSec / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export function sortIdeas(ideas) {
  return [...ideas].sort(
    (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
  );
}

export function getRoleLabel(user) {
  if (user?.role === "inovator") return "Innovator";
  if (user?.role === "investor") return "Investor";
  if (user?.role === "freelancer" || user?.skill_stack) return "Freelancer";
  return "Member";
}

export function fullNameOf(user, fallback = "Member") {
  const name = `${user?.firstname || ""} ${user?.lastname || ""}`.trim();
  return name || fallback;
}
