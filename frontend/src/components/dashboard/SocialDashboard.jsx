import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import {
  BASE_URL,
  acceptJoinRequest,
  addComment,
  apiFetch,
  clearAuthSession,
  declineJoinRequest,
  getAuthRole,
  getAuthToken,
  getComments,
  getConversations,
  getMyProfile,
  getSocialState,
  getStats,
  getTeamMessages,
  getTeams,
  sendTeamMessage,
  toggleFollow,
  toggleLike,
  toggleSave,
  unfollow,
  unlike,
  updateMyProfile,
} from "./api";
import Avatar from "./Avatar";
import Chat from "./Chat";
import CommentsModal from "./CommentsModal";
import ComposerCard from "./ComposerCard";
import CreateTeamModal from "./CreateTeamModal";
import ExploreReels from "./ExploreReels";
import IdeaCard from "./IdeaCard";
import IdeaDetailModal from "./IdeaDetailModal";
import InboxView from "./InboxView";
import JoinTeamModal from "./JoinTeamModal";
import OtherUserProfile from "./OtherUserProfile";
import ProfileView from "./ProfileView";
import Sidebar from "./Sidebar";
import {
  INITIAL_COMPOSER,
  ROLE_CONFIG,
  authorIdOf,
  decodeJwtPayload,
  fullNameOf,
  getRoleLabel,
  ideaIdOf,
  sortIdeas,
} from "./utils";
import "./social-dashboard.css";

function createActivity(type, title, body, icon = "•") {
  return {
    id: `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    icon,
    title,
    body,
    at: new Date().toISOString(),
  };
}

function FeedSkeleton() {
  return (
    <div className="feed-list" aria-hidden="true">
      {[1, 2].map((key) => (
        <div className="idea-card idea-card--skeleton" key={key}>
          <div className="skeleton-row">
            <span className="skeleton-circle" />
            <div className="skeleton-lines">
              <span className="skeleton-line skeleton-line--short" />
              <span className="skeleton-line skeleton-line--mid" />
            </div>
          </div>
          <div className="skeleton-box" />
        </div>
      ))}
    </div>
  );
}

export default function SocialDashboard({ role }) {
  const navigate = useNavigate();
  const config = ROLE_CONFIG[role];

  const [theme, setTheme] = useState(
    () => localStorage.getItem("ost-theme") || "light",
  );
  const [tokenId, setTokenId] = useState("");
  const [ideas, setIdeas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState("");
  const [toast, setToast] = useState(null);

  const [tab, setTab] = useState("home");
  const [search, setSearch] = useState("");
  const [peopleResults, setPeopleResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const [profile, setProfile] = useState({
    firstname: "",
    lastname: "",
    email: "",
    education: "",
    skills: "",
    skill_stack: "",
    experience: "",
    bio: "",
    avatar: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [followingIds, setFollowingIds] = useState([]);
  const [likedIds, setLikedIds] = useState([]);
  const [savedIds, setSavedIds] = useState([]);
  const [appliedIds, setAppliedIds] = useState([]);
  const [joinedIds, setJoinedIds] = useState([]);
  const [commentsByIdea, setCommentsByIdea] = useState({});
  const [commentsLoadingIds, setCommentsLoadingIds] = useState({});
  const [openCommentId, setOpenCommentId] = useState(null);
  const [commentDrafts, setCommentDrafts] = useState({});

  const [activity, setActivity] = useState([]);
  const [joinRequests, setJoinRequests] = useState([]);
  const [remoteInbox, setRemoteInbox] = useState([]);
  const [teams, setTeams] = useState([]);
  const [teamsLoading, setTeamsLoading] = useState(false);
  const [teamMessagesByGroup, setTeamMessagesByGroup] = useState({});
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [stats, setStats] = useState({
    followers: 0,
    following: 0,
    likes: 0,
    comments: 0,
  });

  const [joinTargetIdea, setJoinTargetIdea] = useState(null);
  const [joinSubmitting, setJoinSubmitting] = useState(false);
  const [createGroupPrompt, setCreateGroupPrompt] = useState(null);
  const [creatingGroup, setCreatingGroup] = useState(false);

  const [composerExpanded, setComposerExpanded] = useState(false);
  const [composer, setComposer] = useState({ ...INITIAL_COMPOSER });
  const [composerError, setComposerError] = useState("");
  const [composerSubmitting, setComposerSubmitting] = useState(false);

  const [editingIdea, setEditingIdea] = useState(null);
  const [editForm, setEditForm] = useState({ ...INITIAL_COMPOSER });
  const [editSubmitting, setEditSubmitting] = useState(false);

  const [detailIdea, setDetailIdea] = useState(null);
  const [commentModalIdea, setCommentModalIdea] = useState(null);
  const [viewingUser, setViewingUser] = useState(null);
  const [chatPeer, setChatPeer] = useState(null);

  useEffect(() => {
    localStorage.setItem("ost-theme", theme);
    document.documentElement.setAttribute("data-theme", theme);
    return () => {
      document.documentElement.removeAttribute("data-theme");
    };
  }, [theme]);

  const showToast = useCallback((message, tone = "success") => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleApiError = useCallback(
    (err, fallback) => {
      if (err?.status === 401 || err?.status === 403) {
        clearAuthSession();
        navigate(config.signinPath);
        return;
      }
      setErrorBanner(err?.message || fallback);
    },
    [config.signinPath, navigate],
  );

  const refreshStats = useCallback((userId) => {
    if (!userId) return;
    getStats(userId)
      .then(setStats)
      .catch(() => {});
  }, []);

  const refreshTeams = useCallback(async () => {
    try {
      setTeamsLoading(true);
      const res = await getTeams();
      setTeams(res?.teams || []);
    } catch {
      // ignore team fetch errors during initial boot
    } finally {
      setTeamsLoading(false);
    }
  }, []);

  const refreshJoinRequests = useCallback(async () => {
    if (role !== "inovator") return;
    try {
      const joins = await apiFetch("/inovator/join_requests");
      setJoinRequests(joins?.requests || []);
    } catch {
      // ignore
    }
  }, [role]);

  useEffect(() => {
    const token = getAuthToken();
    const storedRole = getAuthRole();
    const payload = decodeJwtPayload(token);

    if (!token || !payload?.id || (storedRole && storedRole !== role)) {
      clearAuthSession();
      navigate(config.signinPath);
      return;
    }

    setTokenId(payload.id);

    let mounted = true;
    const loadDashboard = async () => {
      try {
        setErrorBanner("");
        const [feedRes, profileRes, socialRes, convosRes, teamsRes] =
          await Promise.all([
            apiFetch(config.feedEndpoint),
            getMyProfile(role).catch(() => null),
            getSocialState().catch(() => null),
            getConversations().catch(() => null),
            getTeams().catch(() => null),
          ]);

        if (!mounted) return;

        const initialLikedSet = new Set(socialRes?.likedIds || []);
        setIdeas(
          sortIdeas(feedRes.results || []).map((item) => ({
            ...item,
            initiallyLiked: initialLikedSet.has(ideaIdOf(item)),
          })),
        );

        if (profileRes?.user) {
          setProfile((prev) => ({ ...prev, ...profileRes.user }));
        }
        if (socialRes) {
          setFollowingIds(socialRes.followingIds || []);
          setLikedIds(socialRes.likedIds || []);
          setSavedIds(socialRes.savedIds || []);
          setJoinedIds(socialRes.joinedIds || []);
        }
        if (convosRes) {
          setUnreadMessages(convosRes.totalUnread || 0);
        }
        if (teamsRes?.teams) {
          setTeams(teamsRes.teams);
        }

        if (role === "inovator") {
          const [apps, joins] = await Promise.all([
            apiFetch("/inovator/mvp_applications"),
            apiFetch("/inovator/join_requests"),
          ]);
          if (!mounted) return;
          const inboxItems = [];
          (apps.result || []).forEach((item) =>
            inboxItems.push({
              id: `app-${item._id}`,
              icon: "A",
              title: `MVP application from ${item.name}`,
              body: `Applied for ${item.role || "Collaborator"}`,
              at: item.createdAt,
            }),
          );
          setRemoteInbox(inboxItems);
          setJoinRequests(joins?.requests || []);
        }

        refreshStats(payload.id);
      } catch (err) {
        if (mounted) handleApiError(err, "Failed to load dashboard data");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadDashboard();
    return () => {
      mounted = false;
    };
  }, [
    config.feedEndpoint,
    config.signinPath,
    handleApiError,
    navigate,
    refreshStats,
    role,
  ]);

  // Listen for incoming DMs, join requests, and team group updates
  useEffect(() => {
    if (!tokenId) return undefined;
    const token = getAuthToken();
    const socket = io(BASE_URL, {
      transports: ["websocket"],
      autoConnect: true,
      auth: token ? { token } : undefined,
    });

    socket.on("connect", () => {
      socket.emit("join", tokenId);
    });

    socket.on("private_message", (payload) => {
      if (tab !== "messages" && String(payload?.from) !== String(tokenId)) {
        setUnreadMessages((count) => count + 1);
      }
    });

    socket.on("join_request_received", ({ request } = {}) => {
      if (request) {
        setJoinRequests((curr) => [request, ...curr.filter((r) => String(r._id) !== String(request._id))]);
        showToast(`New join request from ${request.name}`);
      }
    });

    socket.on("team_updated", () => {
      refreshTeams();
      refreshJoinRequests();
    });

    socket.on("team_message", (msg) => {
      const gid = String(msg?.groupId || "");
      if (!gid) return;
      setTeamMessagesByGroup((curr) => {
        const list = curr[gid] || [];
        if (list.some((m) => String(m._id) === String(msg._id))) return curr;
        return { ...curr, [gid]: [...list, msg] };
      });
      setTeams((curr) =>
        curr.map((t) =>
          String(t._id) === gid
            ? {
                ...t,
                lastMessage: msg.message,
                lastSenderName: msg.senderName,
                lastAt: msg.createdAt,
              }
            : t,
        ),
      );
    });

    return () => {
      socket.disconnect();
    };
  }, [tokenId, tab, refreshTeams, refreshJoinRequests, showToast]);

  useEffect(() => {
    let mounted = true;
    const term = search.trim();
    if (!term) {
      setPeopleResults([]);
      return;
    }

    const timeoutId = window.setTimeout(async () => {
      try {
        setSearchLoading(true);
        const result = await apiFetch(
          `${config.searchEndpoint}?name=${encodeURIComponent(term)}`,
        );
        if (mounted) {
          setPeopleResults(result.search_results || []);
        }
      } catch {
        if (mounted) setPeopleResults([]);
      } finally {
        if (mounted) setSearchLoading(false);
      }
    }, 250);

    return () => {
      mounted = false;
      window.clearTimeout(timeoutId);
    };
  }, [search, config.searchEndpoint]);

  const navigateTab = (nextTab) => {
    setTab(nextTab);
    setViewingUser(null);
    setErrorBanner("");
    if (nextTab !== "messages") {
      getConversations()
        .then((res) => setUnreadMessages(res?.totalUnread || 0))
        .catch(() => {});
    }
  };

  const loadIdeaComments = useCallback(async (ideaId) => {
    setCommentsLoadingIds((curr) => ({ ...curr, [ideaId]: true }));
    try {
      const res = await getComments(ideaId);
      setCommentsByIdea((curr) => ({
        ...curr,
        [ideaId]: res.comments || [],
      }));
    } catch {
      // keep existing comments
    } finally {
      setCommentsLoadingIds((curr) => ({ ...curr, [ideaId]: false }));
    }
  }, []);

  const filteredIdeas = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return ideas;
    return ideas.filter((idea) => {
      const haystack =
        `${idea.title} ${idea.idea} ${idea.problem_statment} ${idea.description} ${idea.authorName || ""}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [ideas, search]);

  const visiblePeopleResults = useMemo(
    () =>
      peopleResults.filter(
        (person) => String(person._id) !== String(tokenId),
      ),
    [peopleResults, tokenId],
  );

  const myIdeas = useMemo(
    () => ideas.filter((idea) => String(idea.inovatorId) === String(tokenId)),
    [ideas, tokenId],
  );

  const savedIdeas = useMemo(
    () => ideas.filter((idea) => savedIds.includes(ideaIdOf(idea))),
    [ideas, savedIds],
  );

  const homeIdeas = useMemo(() => {
    if (role === "inovator") {
      return ideas.filter(
        (idea) =>
          String(authorIdOf(idea)) === String(tokenId) ||
          followingIds.includes(authorIdOf(idea)),
      );
    }
    return ideas.filter((idea) => followingIds.includes(authorIdOf(idea)));
  }, [ideas, followingIds, role, tokenId]);

  const displayName = fullNameOf(profile, `${config.label} User`);

  const handleToggleFollow = async (ideaOrTarget) => {
    const targetId =
      typeof ideaOrTarget === "string"
        ? ideaOrTarget
        : authorIdOf(ideaOrTarget);
    if (!targetId || String(targetId) === String(tokenId)) return;

    const exists = followingIds.includes(targetId);
    try {
      if (exists) {
        await unfollow(targetId);
      } else {
        await toggleFollow(targetId);
      }
      setFollowingIds((curr) =>
        exists ? curr.filter((id) => id !== targetId) : [targetId, ...curr],
      );
      refreshStats(tokenId);
      showToast(exists ? "Unfollowed creator" : "Following creator");
    } catch (err) {
      handleApiError(err, "Could not update follow status");
    }
  };

  const handleToggleLike = async (idea) => {
    const id = ideaIdOf(idea);
    const exists = likedIds.includes(id);
    try {
      if (exists) {
        await unlike(id);
      } else {
        await toggleLike(id);
      }
      setLikedIds((curr) =>
        exists ? curr.filter((item) => item !== id) : [id, ...curr],
      );
      refreshStats(tokenId);
    } catch (err) {
      handleApiError(err, "Could not update like");
    }
  };

  const handleToggleSave = async (idea) => {
    const id = ideaIdOf(idea);
    const exists = savedIds.includes(id);
    try {
      const res = await toggleSave(id);
      const isNowSaved =
        typeof res?.saved === "boolean" ? res.saved : !exists;
      setSavedIds((curr) =>
        isNowSaved
          ? [id, ...curr.filter((item) => item !== id)]
          : curr.filter((item) => item !== id),
      );
      showToast(isNowSaved ? "Idea saved" : "Removed from saved");
    } catch (err) {
      handleApiError(err, "Could not update saved state");
    }
  };

  const handleToggleComment = (ideaId) => {
    const next = openCommentId === ideaId ? null : ideaId;
    setOpenCommentId(next);
    if (next && !commentsByIdea[next]) {
      loadIdeaComments(next);
    }
  };

  const handleOpenCommentsModal = (idea) => {
    setCommentModalIdea(idea);
    const id = ideaIdOf(idea);
    if (id) loadIdeaComments(id);
  };

  const handleCommentChange = (ideaId, value) => {
    setCommentDrafts((curr) => ({ ...curr, [ideaId]: value }));
  };

  const handleCommentSubmit = async (idea) => {
    const id = ideaIdOf(idea);
    const text = String(commentDrafts[id] || "").trim();
    if (!text) return;
    try {
      const res = await addComment(id, text);
      const created = res.comment || {
        id: `${id}-${Date.now()}`,
        text,
        createdAt: new Date().toISOString(),
      };
      setCommentsByIdea((curr) => ({
        ...curr,
        [id]: [{ ...created, author: displayName }, ...(curr[id] || [])],
      }));
      setCommentDrafts((curr) => ({ ...curr, [id]: "" }));
      refreshStats(tokenId);
      showToast("Comment posted");
    } catch (err) {
      handleApiError(err, "Could not add comment");
    }
  };

  const handleOpenIdea = (idea) => {
    setDetailIdea(idea);
  };

  const handleApply = async (idea) => {
    const id = ideaIdOf(idea);
    if (appliedIds.includes(id)) return;
    try {
      await apiFetch(config.applyEndpoint, {
        method: "POST",
        body: JSON.stringify({
          name: displayName,
          email: profile.email || `${role}@ost.app`,
          education: profile.education || "",
          role: config.label,
          skill_stack: (profile.skill_stack || profile.skills || "")
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
          about_you:
            profile.bio || profile.experience || "Interested in collaborating.",
          idea_id: id,
          idea_title: idea.title,
        }),
      });
      setAppliedIds((curr) => [...curr, id]);
      setActivity((curr) => [
        createActivity("apply", `Applied to ${idea.title}`, "MVP application sent", "A"),
        ...curr,
      ]);
      showToast(`Applied to ${idea.title}`);
    } catch (err) {
      handleApiError(err, "Could not submit application");
    }
  };

  const handleJoin = (idea) => {
    const id = ideaIdOf(idea);
    if (joinedIds.includes(id)) return;
    setJoinTargetIdea(idea);
  };

  const handleSubmitJoin = async (idea, formValues) => {
    const id = ideaIdOf(idea);
    try {
      setJoinSubmitting(true);
      await apiFetch(config.joinEndpoint, {
        method: "POST",
        body: JSON.stringify({
          name: formValues.name.trim(),
          email: formValues.email.trim(),
          education: formValues.education.trim(),
          role,
          skill_stack: formValues.skill_stack.trim(),
          experience: formValues.experience.trim(),
          why_do_want_to_join: formValues.why_do_want_to_join.trim(),
          what_can_you_do: formValues.skill_stack.trim(),
          idea_id: id,
          idea_title: idea.title,
        }),
      });
      setJoinedIds((curr) => (curr.includes(id) ? curr : [...curr, id]));
      setJoinTargetIdea(null);
      setActivity((curr) => [
        createActivity(
          "join",
          `Join request sent for ${idea.title}`,
          "Awaiting founder review",
          "J",
        ),
        ...curr,
      ]);
      showToast(`Join request sent for ${idea.title}`);
    } catch (err) {
      handleApiError(err, "Could not send join request");
    } finally {
      setJoinSubmitting(false);
    }
  };

  const handleAcceptJoinRequest = async (reqItem) => {
    try {
      const res = await acceptJoinRequest(reqItem._id);
      if (res?.needsGroupCreation) {
        setCreateGroupPrompt(res);
        return;
      }
      await Promise.all([refreshJoinRequests(), refreshTeams()]);
      showToast(res?.message || "Join request accepted");
    } catch (err) {
      handleApiError(err, "Could not accept join request");
    }
  };

  const handleConfirmCreateGroup = async (promptData, groupName) => {
    try {
      setCreatingGroup(true);
      const res = await acceptJoinRequest(promptData.requestId, {
        createGroup: true,
        groupName,
      });
      setCreateGroupPrompt(null);
      await Promise.all([refreshJoinRequests(), refreshTeams()]);
      showToast(res?.message || `Created team "${groupName}"`);
    } catch (err) {
      handleApiError(err, "Could not create team group");
    } finally {
      setCreatingGroup(false);
    }
  };

  const handleDeclineJoinRequest = async (reqItem) => {
    try {
      await declineJoinRequest(reqItem._id);
      setJoinRequests((curr) =>
        curr.map((item) =>
          String(item._id) === String(reqItem._id)
            ? { ...item, status: "declined" }
            : item,
        ),
      );
      showToast("Join request declined");
    } catch (err) {
      handleApiError(err, "Could not decline join request");
    }
  };

  const handleSelectTeam = useCallback(
    async (groupId) => {
      if (!groupId) return;
      try {
        const res = await getTeamMessages(groupId);
        setTeamMessagesByGroup((curr) => ({
          ...curr,
          [String(groupId)]: res?.messages || [],
        }));
      } catch (err) {
        handleApiError(err, "Could not load team messages");
      }
    },
    [handleApiError],
  );

  const handleSendTeamMessage = async (groupId, text) => {
    try {
      const res = await sendTeamMessage(groupId, text);
      const created = res?.message;
      if (created) {
        const gid = String(groupId);
        setTeamMessagesByGroup((curr) => {
          const list = curr[gid] || [];
          if (list.some((m) => String(m._id) === String(created._id))) {
            return curr;
          }
          return { ...curr, [gid]: [...list, created] };
        });
        setTeams((curr) =>
          curr.map((t) =>
            String(t._id) === gid
              ? {
                  ...t,
                  lastMessage: created.message,
                  lastSenderName: created.senderName,
                  lastAt: created.createdAt,
                }
              : t,
          ),
        );
      }
    } catch (err) {
      handleApiError(err, "Could not send team message");
    }
  };

  const handleCreateIdea = async () => {
    if (role !== "inovator") return;
    if (!composer.title.trim()) {
      setComposerError("Please enter an idea title.");
      return;
    }
    try {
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
      const createdTitle = composer.title.trim();
      setComposer({ ...INITIAL_COMPOSER });
      setComposerExpanded(false);
      const feed = await apiFetch(config.feedEndpoint);
      setIdeas(sortIdeas(feed.results || []));
      setActivity((curr) => [
        createActivity("idea", `Published ${createdTitle}`, "Live on Explore", "I"),
        ...curr,
      ]);
      showToast("Idea published!");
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
      vedio: idea.video || idea.vedio || "",
      do_you_have_mvp: idea.do_you_have_mvp ? "yes" : "no",
      do_you_have_team: idea.do_you_have_team ? "yes" : "no",
    });
    setComposerError("");
    navigateTab("home");
  };

  const handleSaveEdit = async () => {
    if (!editingIdea) return;
    try {
      setEditSubmitting(true);
      setComposerError("");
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
      showToast("Idea updated");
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
        body: JSON.stringify({ id: idea._id, title: idea.title }),
      });
      setIdeas((curr) =>
        curr.filter((item) => ideaIdOf(item) !== ideaIdOf(idea)),
      );
      if (detailIdea && ideaIdOf(detailIdea) === ideaIdOf(idea)) {
        setDetailIdea(null);
      }
      if (commentModalIdea && ideaIdOf(commentModalIdea) === ideaIdOf(idea)) {
        setCommentModalIdea(null);
      }
      setEditingIdea(null);
      showToast("Idea deleted");
    } catch (err) {
      handleApiError(err, "Could not delete idea");
    }
  };

  const handleProfileChange = async (field, value) => {
    setProfile((curr) => ({ ...curr, [field]: value }));
    if (field === "avatar") {
      try {
        const res = await updateMyProfile(role, { avatar: value });
        if (res?.user) {
          setProfile((curr) => ({ ...curr, ...res.user }));
        }
        showToast(value ? "Profile picture updated" : "Profile picture removed");
      } catch (err) {
        handleApiError(err, "Could not update profile picture");
      }
    }
  };

  const handleSaveProfile = async () => {
    try {
      setSavingProfile(true);
      const res = await updateMyProfile(role, {
        firstname: profile.firstname,
        lastname: profile.lastname,
        education: profile.education,
        ...(role === "freelancer"
          ? { skill_stack: profile.skill_stack }
          : { skills: profile.skills }),
        experience: profile.experience,
        bio: profile.bio,
        avatar: profile.avatar || "",
      });
      if (res?.user) {
        setProfile((curr) => ({ ...curr, ...res.user }));
      }
      setErrorBanner("");
      showToast("Profile saved");
    } catch (err) {
      handleApiError(err, "Could not save profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = () => {
    clearAuthSession();
    navigate("/selection");
  };

  const pendingJoinCount = joinRequests.filter(
    (item) => (item.status || "pending") === "pending",
  ).length;

  return (
    <div className="social-dashboard" data-theme={theme}>
      <Sidebar
        role={role}
        profileName={displayName}
        profileAvatar={profile.avatar}
        activeTab={tab}
        theme={theme}
        inboxCount={pendingJoinCount + remoteInbox.length}
        unreadMessages={unreadMessages}
        onNavigate={navigateTab}
        onCreateIdea={() => {
          navigateTab("home");
          setEditingIdea(null);
          setComposerExpanded(true);
        }}
        onToggleTheme={() =>
          setTheme((curr) => (curr === "light" ? "dark" : "light"))
        }
        onLogout={handleLogout}
      />

      <main
        className={`social-main ${tab === "explore" ? "social-main--reels" : ""} ${tab === "messages" && !viewingUser ? "social-main--messages" : ""}`}
      >
        {errorBanner && (
          <div className="dashboard-error" role="alert">
            <span>{errorBanner}</span>
            <button
              type="button"
              className="error-dismiss"
              onClick={() => setErrorBanner("")}
              aria-label="Dismiss error"
            >
              ×
            </button>
          </div>
        )}

        {viewingUser ? (
          <OtherUserProfile
            user={viewingUser}
            isFollowing={followingIds.includes(String(viewingUser._id))}
            onToggleFollow={() => handleToggleFollow(String(viewingUser._id))}
            onMessage={(person) => {
              setChatPeer(person);
              setViewingUser(null);
              setTab("messages");
            }}
            onClose={() => setViewingUser(null)}
          />
        ) : (
          <>
            {tab === "home" && (
              <div className="home-layout view-enter">
                <section className="home-feed-col">
                  {editingIdea && role === "inovator" && (
                    <ComposerCard
                      value={editForm}
                      mode="edit"
                      expanded
                      onChange={(event) =>
                        setEditForm((curr) => ({
                          ...curr,
                          [event.target.name]: event.target.value,
                        }))
                      }
                      onSubmit={handleSaveEdit}
                      onCancel={() => {
                        setEditingIdea(null);
                        setComposerError("");
                      }}
                      submitting={editSubmitting}
                      error={composerError}
                    />
                  )}

                  {role === "inovator" && !editingIdea && (
                    <ComposerCard
                      value={composer}
                      expanded={composerExpanded}
                      onExpand={() => setComposerExpanded(true)}
                      onCancel={() => {
                        setComposerExpanded(false);
                        setComposerError("");
                      }}
                      onChange={(event) =>
                        setComposer((curr) => ({
                          ...curr,
                          [event.target.name]: event.target.value,
                        }))
                      }
                      onSubmit={handleCreateIdea}
                      submitting={composerSubmitting}
                      error={composerError}
                    />
                  )}

                  {loading ? (
                    <FeedSkeleton />
                  ) : homeIdeas.length ? (
                    <div className="feed-list">
                      {homeIdeas.map((idea, index) => {
                        const id = ideaIdOf(idea);
                        const authorId = authorIdOf(idea);
                        return (
                          <IdeaCard
                            key={id}
                            role={role}
                            idea={idea}
                            index={index}
                            isLiked={likedIds.includes(id)}
                            isSaved={savedIds.includes(id)}
                            isFollowing={followingIds.includes(authorId)}
                            hasApplied={appliedIds.includes(id)}
                            hasJoined={joinedIds.includes(id)}
                            comments={commentsByIdea[id] || []}
                            commentDraft={commentDrafts[id] || ""}
                            commentOpen={openCommentId === id}
                            commentsLoading={Boolean(commentsLoadingIds[id])}
                            canApply={role === "freelancer"}
                            isOwnIdea={String(authorId) === String(tokenId)}
                            onToggleFollow={handleToggleFollow}
                            onToggleLike={handleToggleLike}
                            onToggleSave={handleToggleSave}
                            onToggleComment={handleToggleComment}
                            onCommentChange={handleCommentChange}
                            onCommentSubmit={handleCommentSubmit}
                            onApply={handleApply}
                            onJoin={handleJoin}
                            onOpenIdea={handleOpenIdea}
                            onEdit={handleEditIdea}
                            onDelete={handleDeleteIdea}
                          />
                        );
                      })}
                    </div>
                  ) : (
                    <div className="empty-feed-hero">
                      <span className="empty-feed-badge" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="9" />
                          <polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5" />
                        </svg>
                      </span>
                      <h3>Your feed is empty</h3>
                      <p>
                        Follow innovators in Explore to populate your personal venture feed.
                      </p>
                      <button
                        type="button"
                        className="dashboard-primary"
                        onClick={() => navigateTab("explore")}
                      >
                        Explore ideas
                      </button>
                    </div>
                  )}
                </section>

                <aside className="home-right-rail">
                  <div className="mini-profile-card">
                    <div className="mini-profile-top">
                      <Avatar
                        src={profile.avatar}
                        name={displayName}
                        className="mini-profile-avatar"
                      />
                      <div className="mini-profile-info">
                        <strong>{displayName}</strong>
                        <span>{config.label}</span>
                      </div>
                      <button
                        type="button"
                        className="mini-profile-switch"
                        onClick={() => navigateTab("profile")}
                      >
                        Profile
                      </button>
                    </div>
                    {profile.bio && (
                      <p className="mini-profile-bio">{profile.bio}</p>
                    )}
                    <div className="mini-profile-stats">
                      <div>
                        <strong>{stats.following}</strong>
                        <span>Following</span>
                      </div>
                      <div>
                        <strong>{savedIds.length}</strong>
                        <span>Saved</span>
                      </div>
                      <div>
                        <strong>
                          {role === "inovator" ? myIdeas.length : stats.followers}
                        </strong>
                        <span>
                          {role === "inovator" ? "Ideas" : "Followers"}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="rail-footnote">
                    Organize. Simplify. Track. · © {new Date().getFullYear()} OST
                  </p>
                </aside>
              </div>
            )}

            {tab === "explore" && (
              <ExploreReels
                ideas={ideas}
                role={role}
                currentUserId={tokenId}
                followingIds={followingIds}
                likedIds={likedIds}
                savedIds={savedIds}
                appliedIds={appliedIds}
                joinedIds={joinedIds}
                commentsByIdea={commentsByIdea}
                loading={loading}
                onToggleFollow={handleToggleFollow}
                onToggleLike={handleToggleLike}
                onToggleSave={handleToggleSave}
                onOpenIdea={handleOpenIdea}
                onOpenComments={handleOpenCommentsModal}
                onApply={handleApply}
                onJoin={handleJoin}
                onEdit={handleEditIdea}
                onDelete={handleDeleteIdea}
              />
            )}

            {tab === "messages" && (
              <Chat
                role={role}
                tokenId={tokenId}
                profileName={displayName}
                initialPeer={chatPeer}
                onSelectProfile={(person) => setViewingUser(person)}
                onUnreadChange={setUnreadMessages}
              />
            )}

            {tab === "search" && (
              <section className="panel-stack view-enter">
                <div className="section-heading">
                  <div>
                    <p className="eyebrow">Search</p>
                    <h2>Search ideas and people</h2>
                    <p>
                      Find collaborators, follow creators, and explore ventures.
                    </p>
                  </div>
                </div>

                <div className="search-page-bar">
                  <svg className="search-page-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="11" cy="11" r="7" />
                    <path d="M20 20l-3.5-3.5" />
                  </svg>
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search ideas, skills, or people..."
                    aria-label="Search ideas and people"
                    autoFocus
                  />
                  {search && (
                    <button
                      type="button"
                      className="search-clear"
                      onClick={() => setSearch("")}
                      aria-label="Clear search"
                    >
                      ×
                    </button>
                  )}
                </div>

                <div className="dashboard-grid">
                  <div className="dashboard-card">
                    <h3>Ideas</h3>
                    {search.trim() ? (
                      filteredIdeas.length ? (
                        <div className="dashboard-list">
                          {filteredIdeas.map((idea) => (
                            <button
                              type="button"
                              className="dashboard-item dashboard-item--button"
                              key={idea._id}
                              onClick={() => handleOpenIdea(idea)}
                            >
                              <div className="dashboard-item-header">
                                <div>
                                  <h4>{idea.title}</h4>
                                  <div className="dashboard-item-meta">
                                    {idea.problem_statment}
                                  </div>
                                </div>
                                <span className="dashboard-pill">
                                  {idea.do_you_have_team
                                    ? "Team complete"
                                    : "Open"}
                                </span>
                              </div>
                              <p>{idea.description}</p>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="empty-state">No matching ideas.</p>
                      )
                    ) : (
                      <p className="empty-state">
                        Start typing above to search ideas.
                      </p>
                    )}
                  </div>

                  <div className="dashboard-card">
                    <h3>People</h3>
                    {searchLoading ? (
                      <p className="empty-state">Searching people...</p>
                    ) : search.trim() ? (
                      visiblePeopleResults.length ? (
                        <div className="dashboard-list">
                          {visiblePeopleResults.map((person) => {
                            const name = fullNameOf(person);
                            return (
                              <button
                                type="button"
                                className="dashboard-item dashboard-item--button"
                                key={person._id}
                                onClick={() => setViewingUser(person)}
                              >
                                <div className="dashboard-item-header">
                                  <div className="search-person-lead">
                                    <Avatar
                                      src={person.avatar}
                                      name={name}
                                      className="story-avatar"
                                    />
                                    <h4>{name}</h4>
                                  </div>
                                  <span className="dashboard-pill">
                                    {getRoleLabel(person)}
                                  </span>
                                </div>
                                <p>
                                  {person.skill_stack ||
                                    person.skills ||
                                    person.education ||
                                    "OST member"}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="empty-state">No matching people.</p>
                      )
                    ) : (
                      <p className="empty-state">
                        Type a name to find founders, investors, or builders.
                      </p>
                    )}
                  </div>
                </div>
              </section>
            )}

            {tab === "inbox" && (
              <InboxView
                role={role}
                tokenId={tokenId}
                activity={activity}
                joinRequests={joinRequests}
                remoteInbox={remoteInbox}
                teams={teams}
                teamsLoading={teamsLoading}
                teamMessagesByGroup={teamMessagesByGroup}
                onAcceptJoinRequest={handleAcceptJoinRequest}
                onDeclineJoinRequest={handleDeclineJoinRequest}
                onSelectTeam={handleSelectTeam}
                onSendTeamMessage={handleSendTeamMessage}
                onOpenMessages={() => navigateTab("messages")}
              />
            )}

            {tab === "profile" && (
              <ProfileView
                role={role}
                profile={profile}
                onChangeProfile={handleProfileChange}
                onSaveProfile={handleSaveProfile}
                savingProfile={savingProfile}
                savedIdeas={savedIdeas}
                myIdeas={myIdeas}
                followingCount={stats.following}
                likedCount={stats.likes}
                commentsCount={stats.comments}
                followerCount={stats.followers}
                onOpenIdea={handleOpenIdea}
              />
            )}
          </>
        )}
      </main>

      {tab !== "messages" && (
        <button
          type="button"
          className="floating-messages-pill"
          onClick={() => navigateTab("messages")}
          aria-label="Open messages"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </svg>
          <span>Messages</span>
          {unreadMessages > 0 && (
            <span className="floating-pill-count">{unreadMessages}</span>
          )}
        </button>
      )}

      {detailIdea && (
        <IdeaDetailModal
          idea={detailIdea}
          role={role}
          currentUserId={tokenId}
          isLiked={likedIds.includes(ideaIdOf(detailIdea))}
          isSaved={savedIds.includes(ideaIdOf(detailIdea))}
          isFollowing={followingIds.includes(authorIdOf(detailIdea))}
          hasApplied={appliedIds.includes(ideaIdOf(detailIdea))}
          hasJoined={joinedIds.includes(ideaIdOf(detailIdea))}
          onClose={() => setDetailIdea(null)}
          onToggleFollow={handleToggleFollow}
          onToggleLike={handleToggleLike}
          onToggleSave={handleToggleSave}
          onApply={handleApply}
          onJoin={handleJoin}
        />
      )}

      {commentModalIdea && (
        <CommentsModal
          idea={commentModalIdea}
          comments={commentsByIdea[ideaIdOf(commentModalIdea)] || []}
          commentsLoading={Boolean(
            commentsLoadingIds[ideaIdOf(commentModalIdea)],
          )}
          commentDraft={commentDrafts[ideaIdOf(commentModalIdea)] || ""}
          onClose={() => setCommentModalIdea(null)}
          onCommentChange={handleCommentChange}
          onCommentSubmit={handleCommentSubmit}
        />
      )}

      {joinTargetIdea && (
        <JoinTeamModal
          idea={joinTargetIdea}
          role={role}
          profile={profile}
          submitting={joinSubmitting}
          onClose={() => setJoinTargetIdea(null)}
          onSubmit={handleSubmitJoin}
        />
      )}

      {createGroupPrompt && (
        <CreateTeamModal
          promptData={createGroupPrompt}
          submitting={creatingGroup}
          onClose={() => setCreateGroupPrompt(null)}
          onConfirm={handleConfirmCreateGroup}
        />
      )}

      {toast && (
        <div
          key={toast.id}
          className={`ost-toast ${toast.tone === "error" ? "ost-toast--error" : ""}`}
          role="status"
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
