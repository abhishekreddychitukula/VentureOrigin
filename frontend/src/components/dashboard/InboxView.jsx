import React, { useEffect, useRef, useState } from "react";
import Avatar from "./Avatar";
import { ROLE_CONFIG, formatTime, getRoleLabel } from "./utils";

export default function InboxView({
  role,
  tokenId,
  activity,
  joinRequests = [],
  remoteInbox,
  teams = [],
  teamsLoading = false,
  teamMessagesByGroup = {},
  onAcceptJoinRequest,
  onDeclineJoinRequest,
  onSelectTeam,
  onSendTeamMessage,
  onOpenMessages,
}) {
  const [subTab, setSubTab] = useState("requests");
  const [selectedTeamId, setSelectedTeamId] = useState(null);
  const [teamDraft, setTeamDraft] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);
  const [busyReqId, setBusyReqId] = useState(null);
  const threadEndRef = useRef(null);

  const items = [...(remoteInbox || []), ...(activity || [])].sort(
    (a, b) => new Date(b.at || 0) - new Date(a.at || 0),
  );

  const pendingJoinCount = joinRequests.filter(
    (r) => (r.status || "pending") === "pending",
  ).length;

  const activeTeam =
    teams.find((t) => String(t._id) === String(selectedTeamId)) || teams[0] || null;
  const activeMessages = activeTeam
    ? teamMessagesByGroup[String(activeTeam._id)] || []
    : [];

  useEffect(() => {
    if (subTab === "teams" && activeTeam?._id) {
      onSelectTeam?.(activeTeam._id);
    }
  }, [subTab, activeTeam?._id, onSelectTeam]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessages.length, activeTeam?._id]);

  const handleAccept = async (reqItem) => {
    setBusyReqId(reqItem._id);
    try {
      await onAcceptJoinRequest?.(reqItem);
    } finally {
      setBusyReqId(null);
    }
  };

  const handleDecline = async (reqItem) => {
    setBusyReqId(reqItem._id);
    try {
      await onDeclineJoinRequest?.(reqItem);
    } finally {
      setBusyReqId(null);
    }
  };

  const handleSendTeam = async (event) => {
    event.preventDefault();
    if (!activeTeam || !teamDraft.trim() || sendingMsg) return;
    setSendingMsg(true);
    try {
      await onSendTeamMessage?.(activeTeam._id, teamDraft.trim());
      setTeamDraft("");
    } finally {
      setSendingMsg(false);
    }
  };

  return (
    <section className="panel-stack view-enter">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Inbox</p>
          <h2>{subTab === "teams" ? "Teams" : "Notifications & requests"}</h2>
          <p>
            {subTab === "teams"
              ? "Dedicated group chats created for each idea when join requests are accepted."
              : role === "inovator"
                ? "Review join requests, accept builders into idea teams, and track applications."
                : "Track your activity and jump into team rooms once accepted."}
          </p>
        </div>

        <div className="inbox-head-actions">
          <div className="mini-tabs" role="tablist" aria-label="Inbox sections">
            <button
              type="button"
              role="tab"
              aria-selected={subTab === "requests"}
              className={
                subTab === "requests" ? "mini-tab mini-tab--active" : "mini-tab"
              }
              onClick={() => setSubTab("requests")}
            >
              Requests{pendingJoinCount > 0 ? ` (${pendingJoinCount})` : ""}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === "teams"}
              className={
                subTab === "teams" ? "mini-tab mini-tab--active" : "mini-tab"
              }
              onClick={() => setSubTab("teams")}
            >
              Teams ({teams.length})
            </button>
          </div>
          <span className="pill-badge">{ROLE_CONFIG[role].label}</span>
          <button
            type="button"
            className="pill-button pill-button--active"
            onClick={onOpenMessages}
          >
            Messages
          </button>
        </div>
      </div>

      {subTab === "requests" ? (
        <div className="inbox-list">
          {role === "inovator" &&
            joinRequests.map((reqItem) => {
              const status = reqItem.status || "pending";
              const isPending = status === "pending";
              const busy = String(busyReqId) === String(reqItem._id);
              const skills = reqItem.skill_stack || reqItem.what_can_you_do;

              return (
                <article className="join-request-card" key={reqItem._id}>
                  <div className="join-request-top">
                    <div className="join-request-user">
                      <Avatar
                        src={reqItem.applicantAvatar}
                        name={reqItem.name || "Member"}
                        className="story-avatar"
                      />
                      <div>
                        <div className="join-request-title-row">
                          <strong>{reqItem.name || "Applicant"}</strong>
                          <span className="pill-badge pill-badge--neutral">
                            {getRoleLabel({ role: reqItem.role })}
                          </span>
                          <span
                            className={`pill-badge ${
                              status === "accepted"
                                ? ""
                                : status === "declined"
                                  ? "pill-badge--danger"
                                  : "pill-badge--neutral"
                            }`}
                          >
                            {status}
                          </span>
                        </div>
                        <small className="join-request-meta">
                          Wants to join <strong>{reqItem.ideaTitle}</strong> ·{" "}
                          {reqItem.email} · {formatTime(reqItem.createdAt)}
                        </small>
                      </div>
                    </div>

                    {isPending && (
                      <div className="join-request-actions">
                        <button
                          type="button"
                          className="pill-button"
                          disabled={busy}
                          onClick={() => handleDecline(reqItem)}
                        >
                          Decline
                        </button>
                        <button
                          type="button"
                          className="pill-button pill-button--active"
                          disabled={busy}
                          onClick={() => handleAccept(reqItem)}
                        >
                          {busy ? "Working..." : "Accept"}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="join-request-details">
                    {skills && (
                      <div>
                        <span>Skills / Tech stack</span>
                        <p>{skills}</p>
                      </div>
                    )}
                    {reqItem.education && (
                      <div>
                        <span>Education</span>
                        <p>{reqItem.education}</p>
                      </div>
                    )}
                    {reqItem.experience && (
                      <div>
                        <span>Experience</span>
                        <p>{reqItem.experience}</p>
                      </div>
                    )}
                    {reqItem.why_do_want_to_join && (
                      <div className="join-request-reason">
                        <span>Why they want to join</span>
                        <p>{reqItem.why_do_want_to_join}</p>
                      </div>
                    )}
                  </div>

                  {status === "accepted" && reqItem.groupName && (
                    <div className="join-request-footer">
                      <span>Added to team: {reqItem.groupName}</span>
                      <button
                        type="button"
                        className="mini-profile-switch"
                        onClick={() => {
                          setSelectedTeamId(reqItem.groupId);
                          setSubTab("teams");
                        }}
                      >
                        Open team chat
                      </button>
                    </div>
                  )}
                </article>
              );
            })}

          {items.map((item) => (
            <article className="inbox-item" key={item.id}>
              <div className="inbox-icon">{item.icon || "i"}</div>
              <div className="inbox-copy">
                <strong>{item.title}</strong>
                <p>{item.body}</p>
              </div>
              <span className="idea-time">{formatTime(item.at)}</span>
            </article>
          ))}

          {joinRequests.length === 0 && items.length === 0 && (
            <div className="feed-empty-card">
              <h3>No activity yet</h3>
              <p>Applications, join requests, and team updates will appear here.</p>
            </div>
          )}
        </div>
      ) : (
        <div className="teams-workspace">
          {teamsLoading ? (
            <div className="feed-empty-card">
              <h3>Loading teams...</h3>
            </div>
          ) : teams.length === 0 ? (
            <div className="feed-empty-card">
              <h3>No team groups yet</h3>
              <p>
                {role === "inovator"
                  ? "When you accept a join request, you can create a dedicated team group for that idea here."
                  : "Send a Join Team request on an idea — once accepted by the founder, its team group will appear here."}
              </p>
            </div>
          ) : (
            <div className="teams-shell">
              <aside className="teams-sidebar">
                <div className="teams-sidebar-head">
                  <strong>Idea Groups</strong>
                  <span>{teams.length}</span>
                </div>
                <div className="teams-list">
                  {teams.map((group) => {
                    const active =
                      String(activeTeam?._id) === String(group._id);
                    return (
                      <button
                        type="button"
                        key={group._id}
                        className={`team-group-item ${active ? "team-group-item--active" : ""}`}
                        onClick={() => setSelectedTeamId(group._id)}
                      >
                        <div className="team-group-top">
                          <strong>{group.name}</strong>
                          <span className="team-member-count">
                            {group.members?.length || 1}
                          </span>
                        </div>
                        <small className="team-idea-label">
                          Idea: {group.ideaTitle}
                        </small>
                        <p className="team-last-msg">
                          {group.lastMessage
                            ? `${group.lastSenderName ? `${group.lastSenderName}: ` : ""}${group.lastMessage}`
                            : "No messages yet"}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </aside>

              {activeTeam && (
                <div className="teams-thread">
                  <div className="teams-thread-head">
                    <div>
                      <h3>{activeTeam.name}</h3>
                      <p>
                        Idea: {activeTeam.ideaTitle} ·{" "}
                        {activeTeam.members?.length || 1} members
                      </p>
                    </div>
                    <div className="team-members-strip">
                      {(activeTeam.members || []).map((member) => (
                        <div
                          className="team-member-chip"
                          key={member.userId}
                          title={`${member.name} (${getRoleLabel({ role: member.role })})`}
                        >
                          <Avatar
                            src={member.avatar}
                            name={member.name}
                            className="team-chip-avatar"
                          />
                          <span>{member.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="team-msg-list">
                    {activeMessages.length === 0 ? (
                      <p className="chat-empty">
                        Say hello to your {activeTeam.name} team.
                      </p>
                    ) : (
                      activeMessages.map((msg) => {
                        if (msg.isSystem) {
                          return (
                            <div
                              key={msg._id}
                              className="team-system-msg"
                            >
                              {msg.message}
                            </div>
                          );
                        }
                        const isSelf =
                          String(msg.senderId) === String(tokenId);
                        return (
                          <div
                            key={msg._id}
                            className={`team-msg-row ${isSelf ? "team-msg-row--self" : ""}`}
                          >
                            {!isSelf && (
                              <Avatar
                                src={msg.senderAvatar}
                                name={msg.senderName || "Member"}
                                className="team-msg-avatar"
                              />
                            )}
                            <div
                              className={`chat-msg ${isSelf ? "chat-msg--self" : ""}`}
                            >
                              {!isSelf && (
                                <span className="team-msg-sender">
                                  {msg.senderName || "Member"}
                                </span>
                              )}
                              <div className="chat-body">{msg.message}</div>
                              <span className="chat-time">
                                {formatTime(msg.createdAt)}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={threadEndRef} />
                  </div>

                  <form className="chat-compose" onSubmit={handleSendTeam}>
                    <input
                      value={teamDraft}
                      onChange={(event) => setTeamDraft(event.target.value)}
                      placeholder={`Message ${activeTeam.name}...`}
                      aria-label={`Message ${activeTeam.name}`}
                    />
                    <button
                      type="submit"
                      className="chat-send"
                      disabled={!teamDraft.trim() || sendingMsg}
                    >
                      {sendingMsg ? "Sending..." : "Send"}
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
