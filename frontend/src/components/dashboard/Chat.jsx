import React, { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import {
  BASE_URL,
  apiFetch,
  getAuthToken,
  getConversations,
  getMessages,
} from "./api";
import Avatar from "./Avatar";
import {
  ROLE_CONFIG,
  formatTime,
  fullNameOf,
  getRoleLabel,
} from "./utils";
import "./chat.css";

export default function Chat({
  role,
  tokenId,
  profileName,
  initialPeer,
  onSelectProfile,
  onUnreadChange,
}) {
  const [conversations, setConversations] = useState([]);
  const [loadingConvos, setLoadingConvos] = useState(true);
  const [selectedPeer, setSelectedPeer] = useState(initialPeer || null);
  const [peerQuery, setPeerQuery] = useState("");
  const [peerResults, setPeerResults] = useState([]);
  const [searchingPeers, setSearchingPeers] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [socketError, setSocketError] = useState("");

  const socketRef = useRef(null);
  const selectedPeerRef = useRef(null);
  const searchInputRef = useRef(null);
  const listEndRef = useRef(null);

  useEffect(() => {
    selectedPeerRef.current = selectedPeer;
  }, [selectedPeer]);

  // Load persistent conversation list from backend
  useEffect(() => {
    let mounted = true;
    setLoadingConvos(true);
    getConversations()
      .then((res) => {
        if (!mounted) return;
        const list = res.conversations || [];
        setConversations(list);
        onUnreadChange?.(res.totalUnread || 0);
      })
      .catch(() => {
        if (mounted) setConversations([]);
      })
      .finally(() => {
        if (mounted) setLoadingConvos(false);
      });
    return () => {
      mounted = false;
    };
  }, [tokenId, onUnreadChange]);

  // When navigated via "Message" on a profile, open/add that peer in the list
  useEffect(() => {
    if (!initialPeer?._id) return;
    setSelectedPeer(initialPeer);
    setConversations((current) => {
      if (current.some((c) => String(c.user?._id) === String(initialPeer._id))) {
        return current;
      }
      return [
        {
          user: initialPeer,
          lastMessage: "",
          lastAt: new Date().toISOString(),
          unreadCount: 0,
        },
        ...current,
      ];
    });
  }, [initialPeer]);

  // WebSocket setup
  useEffect(() => {
    const token = getAuthToken();
    const socket = io(BASE_URL, {
      transports: ["websocket"],
      autoConnect: true,
      auth: token ? { token } : undefined,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setSocketError("");
      if (tokenId) socket.emit("join", tokenId);
    });

    socket.on("connect_error", (err) => {
      setSocketError(err.message || "Realtime chat disconnected");
    });

    socket.on("private_message_error", (err) => {
      setSocketError(err?.message || "Could not deliver message");
    });

    socket.on("private_message", async (payload) => {
      const activeId = String(selectedPeerRef.current?._id || "");
      const senderId = String(payload?.from || "");
      const recipientId = String(payload?.to || "");
      const peerId = senderId === String(tokenId) ? recipientId : senderId;

      if (activeId && peerId === activeId) {
        setMessages((prev) => [...prev, payload]);
        // Mark incoming message as read since this thread is open
        if (senderId === activeId) {
          getMessages(activeId).catch(() => {});
        }
      }

      try {
        const res = await getConversations();
        if (res?.conversations) {
          setConversations(res.conversations);
          onUnreadChange?.(res.totalUnread || 0);
        }
      } catch {
        // ignore
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [tokenId, onUnreadChange]);

  // Load selected thread history & mark incoming messages read
  useEffect(() => {
    const peerId = selectedPeer?._id;
    if (!peerId) {
      setMessages([]);
      return;
    }

    let mounted = true;
    setLoadingHistory(true);
    getMessages(peerId)
      .then((res) => {
        if (!mounted) return;
        setMessages(res.messages || []);
        setConversations((current) => {
          const updated = current.map((c) =>
            String(c.user?._id) === String(peerId)
              ? { ...c, unreadCount: 0 }
              : c,
          );
          const total = updated.reduce(
            (sum, c) => sum + (c.unreadCount || 0),
            0,
          );
          onUnreadChange?.(total);
          return updated;
        });
      })
      .catch(() => {
        if (mounted) setMessages([]);
      })
      .finally(() => {
        if (mounted) setLoadingHistory(false);
      });

    return () => {
      mounted = false;
    };
  }, [selectedPeer?._id, onUnreadChange]);

  // Auto-scroll to latest message
  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  // Search people in Messenger sidebar
  useEffect(() => {
    const term = peerQuery.trim();
    if (!term) {
      setPeerResults([]);
      setSearchingPeers(false);
      return;
    }

    let mounted = true;
    setSearchingPeers(true);
    const timeoutId = window.setTimeout(async () => {
      try {
        const res = await apiFetch(
          `${ROLE_CONFIG[role].searchEndpoint}?name=${encodeURIComponent(term)}`,
        );
        if (mounted) {
          setPeerResults(
            (res.search_results || []).filter(
              (u) => String(u._id) !== String(tokenId),
            ),
          );
        }
      } catch {
        if (mounted) setPeerResults([]);
      } finally {
        if (mounted) setSearchingPeers(false);
      }
    }, 220);

    return () => {
      mounted = false;
      window.clearTimeout(timeoutId);
    };
  }, [peerQuery, role, tokenId]);

  const openConversation = (person) => {
    setSelectedPeer(person);
    setPeerQuery("");
    setPeerResults([]);
    setConversations((current) => {
      if (current.some((c) => String(c.user?._id) === String(person._id))) {
        return current;
      }
      return [
        {
          user: person,
          lastMessage: "",
          lastAt: new Date().toISOString(),
          unreadCount: 0,
        },
        ...current,
      ];
    });
  };

  const sendMessage = () => {
    const text = message.trim();
    const toId = selectedPeer?._id;
    if (!socketRef.current || !tokenId || !toId || !text) return;

    const now = new Date().toISOString();
    const payload = { from: tokenId, to: toId, message: text };
    socketRef.current.emit("private_message", payload);
    setMessages((prev) => [...prev, { ...payload, createdAt: now }]);
    setMessage("");

    setConversations((current) => {
      const rest = current.filter(
        (c) => String(c.user?._id) !== String(toId),
      );
      return [
        {
          user: selectedPeer,
          lastMessage: text,
          lastFrom: String(tokenId),
          lastAt: now,
          unreadCount: 0,
        },
        ...rest,
      ];
    });
  };

  return (
    <section className="messenger-shell view-enter">
      <aside className="messenger-sidebar">
        <div className="messenger-sidebar-head">
          <h2>{profileName || "Messages"}</h2>
          <span className="pill-badge">Messages</span>
        </div>

        <div className="messenger-search-wrap">
          <input
            ref={searchInputRef}
            className="chat-search-input"
            value={peerQuery}
            onChange={(event) => setPeerQuery(event.target.value)}
            placeholder="Search people..."
            aria-label="Search people to message"
          />
        </div>

        <div className="chat-contacts">
          {peerQuery.trim() ? (
            searchingPeers ? (
              <p className="chat-empty">Searching people...</p>
            ) : peerResults.length ? (
              peerResults.map((person) => {
                const name = fullNameOf(person);
                return (
                  <button
                    type="button"
                    key={person._id}
                    className="chat-contact"
                    onClick={() => openConversation(person)}
                  >
                    <Avatar
                      src={person.avatar}
                      name={name}
                      className="chat-contact-avatar"
                    />
                    <span className="chat-contact-copy">
                      <strong>{name}</strong>
                      <small>{getRoleLabel(person)}</small>
                    </span>
                  </button>
                );
              })
            ) : (
              <p className="chat-empty">No matching people found.</p>
            )
          ) : loadingConvos ? (
            <p className="chat-empty">Loading chats...</p>
          ) : conversations.length ? (
            conversations.map((convo) => {
              const person = convo.user;
              const name = fullNameOf(person);
              const active =
                String(selectedPeer?._id) === String(person._id);
              const isSentByMe =
                convo.lastFrom && String(convo.lastFrom) === String(tokenId);
              const previewText = convo.lastMessage
                ? `${isSentByMe ? "You: " : ""}${convo.lastMessage}`
                : getRoleLabel(person);
              return (
                <button
                  type="button"
                  key={person._id}
                  className={`chat-contact ${active ? "chat-contact--active" : ""}`}
                  onClick={() => openConversation(person)}
                >
                  <Avatar
                    src={person.avatar}
                    name={name}
                    className="chat-contact-avatar"
                  />
                  <span className="chat-contact-copy">
                    <span className="chat-contact-top">
                      <strong>{name}</strong>
                      {convo.lastAt && (
                        <small>{formatTime(convo.lastAt)}</small>
                      )}
                    </span>
                    <span className="chat-contact-bottom">
                      <small
                        className={`chat-last-msg ${convo.unreadCount > 0 ? "chat-last-msg--unread" : ""}`}
                      >
                        {previewText}
                      </small>
                      {convo.unreadCount > 0 && (
                        <span className="chat-unread-dot">
                          {convo.unreadCount}
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              );
            })
          ) : (
            <div className="chat-empty-hint">
              <p>No conversations yet.</p>
              <span>Try searching people above to message someone.</span>
            </div>
          )}
        </div>
      </aside>

      <div className="messenger-thread">
        {socketError && (
          <div className="chat-status-bar">{socketError}</div>
        )}

        {selectedPeer ? (
          <>
            <div className="chat-thread-head">
              <button
                type="button"
                className="chat-thread-user"
                onClick={() => onSelectProfile?.(selectedPeer)}
              >
                <Avatar
                  src={selectedPeer.avatar}
                  name={fullNameOf(selectedPeer)}
                  className="chat-contact-avatar"
                />
                <div>
                  <strong>{fullNameOf(selectedPeer)}</strong>
                  <small>{getRoleLabel(selectedPeer)}</small>
                </div>
              </button>
            </div>

            <div className="chat-list">
              {loadingHistory ? (
                <p className="chat-empty">Loading messages...</p>
              ) : messages.length ? (
                messages.map((item, idx) => {
                  const isSelf = String(item.from) === String(tokenId);
                  return (
                    <div
                      key={item._id || `${item.createdAt}-${idx}`}
                      className={`chat-msg ${isSelf ? "chat-msg--self" : ""}`}
                    >
                      <div className="chat-body">{item.message}</div>
                      <span className="chat-time">
                        {formatTime(item.createdAt)}
                      </span>
                    </div>
                  );
                })
              ) : (
                <p className="chat-empty">
                  No messages yet. Say hello to {fullNameOf(selectedPeer)}.
                </p>
              )}
              <div ref={listEndRef} />
            </div>

            <div className="chat-compose">
              <input
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder={`Message ${fullNameOf(selectedPeer)}...`}
              />
              <button
                type="button"
                onClick={sendMessage}
                disabled={!message.trim()}
                className="chat-send"
              >
                Send ↗
              </button>
            </div>
          </>
        ) : (
          <div className="messenger-empty">
            <div className="messenger-empty-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </div>
            <h3>Your messages</h3>
            <p>Try searching people to start a private conversation.</p>
            <button
              type="button"
              className="dashboard-primary"
              onClick={() => searchInputRef.current?.focus()}
            >
              Search people
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
