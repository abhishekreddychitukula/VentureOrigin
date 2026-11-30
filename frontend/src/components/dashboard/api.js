export const BASE_URL =
  import.meta.env.VITE_BACKEND_URL || "http://localhost:3000";

export function getAuthToken() {
  return localStorage.getItem("authtoken") || "";
}

export function getAuthRole() {
  return localStorage.getItem("authrole") || "";
}

export function setAuthSession(token, role) {
  if (token) localStorage.setItem("authtoken", token);
  if (role) localStorage.setItem("authrole", role);
}

export function clearAuthSession() {
  localStorage.removeItem("authtoken");
  localStorage.removeItem("authrole");
}

export async function apiFetch(path, options = {}) {
  const token = getAuthToken();
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { authtoken: token } : {}),
      ...(options.headers || {}),
    },
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof data === "string" ? data : data.message || "Request failed";
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return data;
}

// Profile endpoints
export function getMyProfile(role) {
  return apiFetch(`/${role}/me`);
}

export function updateMyProfile(role, updates) {
  return apiFetch(`/${role}/me`, {
    method: "PUT",
    body: JSON.stringify(updates),
  });
}

// Social actions & hydration
export function getSocialState() {
  return apiFetch("/social/me");
}

export function toggleFollow(targetId) {
  return apiFetch("/social/follow", {
    method: "POST",
    body: JSON.stringify({ targetId }),
  });
}

export function unfollow(targetId) {
  return apiFetch("/social/follow", {
    method: "DELETE",
    body: JSON.stringify({ targetId }),
  });
}

export function toggleLike(ideaId) {
  return apiFetch(`/social/ideas/${ideaId}/like`, {
    method: "POST",
  });
}

export function unlike(ideaId) {
  return apiFetch(`/social/ideas/${ideaId}/like`, {
    method: "DELETE",
  });
}

export function getComments(ideaId) {
  return apiFetch(`/social/ideas/${ideaId}/comments`);
}

export function addComment(ideaId, text) {
  return apiFetch(`/social/ideas/${ideaId}/comment`, {
    method: "POST",
    body: JSON.stringify({ text }),
  });
}

export function toggleSave(ideaId) {
  return apiFetch(`/social/ideas/${ideaId}/save`, {
    method: "POST",
  });
}

export function getConversations() {
  return apiFetch("/social/conversations");
}

export function getMessages(peerId) {
  return apiFetch(`/social/messages/${peerId}`);
}

export function getStats(userId) {
  return apiFetch(`/social/users/${userId}/stats`);
}

export function getGoogleAuthConfig() {
  return apiFetch("/social/auth/google-config");
}

export function googleSignIn(credential, role) {
  return apiFetch("/social/auth/google", {
    method: "POST",
    body: JSON.stringify({ credential, role }),
  });
}

export function acceptJoinRequest(requestId, options = {}) {
  return apiFetch(`/inovator/join_requests/${requestId}/accept`, {
    method: "POST",
    body: JSON.stringify(options),
  });
}

export function declineJoinRequest(requestId) {
  return apiFetch(`/inovator/join_requests/${requestId}/decline`, {
    method: "POST",
  });
}

export function getTeams() {
  return apiFetch("/social/teams");
}

export function getTeamMessages(groupId) {
  return apiFetch(`/social/teams/${groupId}/messages`);
}

export function sendTeamMessage(groupId, message) {
  return apiFetch(`/social/teams/${groupId}/messages`, {
    method: "POST",
    body: JSON.stringify({ message }),
  });
}
