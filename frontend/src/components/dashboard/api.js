const BASE_URL = "http://localhost:3000";

export function getAuthToken() {
  return localStorage.getItem("authtoken") || "";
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
    throw new Error(message);
  }

  return data;
}

// Social actions
export async function toggleFollow(targetId) {
  return apiFetch("/social/follow", {
    method: "POST",
    body: JSON.stringify({ targetId }),
  });
}

export async function unfollow(targetId) {
  return apiFetch("/social/follow", {
    method: "DELETE",
    body: JSON.stringify({ targetId }),
  });
}

export async function toggleLike(ideaId) {
  return apiFetch(`/social/ideas/${ideaId}/like`, {
    method: "POST",
  });
}

export async function unlike(ideaId) {
  return apiFetch(`/social/ideas/${ideaId}/like`, {
    method: "DELETE",
  });
}

export async function addComment(ideaId, text) {
  return apiFetch(`/social/ideas/${ideaId}/comment`, {
    method: "POST",
    body: JSON.stringify({ text }),
  });
}

export async function toggleSave(ideaId) {
  return apiFetch(`/social/ideas/${ideaId}/save`, {
    method: "POST",
  });
}

export async function getStats(userId) {
  return apiFetch(`/social/users/${userId}/stats`);
}
