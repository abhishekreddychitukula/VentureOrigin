import React, { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import "./chat.css";

const SOCKET_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:3000";

export default function Chat({ tokenId }) {
  const [toId, setToId] = useState("");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const socketRef = useRef(null);

  useEffect(() => {
    const socket = io(SOCKET_URL, {
      transports: ["websocket"],
      autoConnect: true,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      if (tokenId) socket.emit("join", tokenId);
    });

    socket.on("private_message", (payload) => {
      setMessages((m) => [payload, ...m]);
    });

    return () => {
      socket.disconnect();
    };
  }, [tokenId]);

  const sendMessage = () => {
    if (!socketRef.current || !tokenId || !toId || !message) return;
    const payload = { from: tokenId, to: toId, message };
    socketRef.current.emit("private_message", payload);
    setMessages((m) => [
      { ...payload, createdAt: new Date().toISOString() },
      ...m,
    ]);
    setMessage("");
  };

  return (
    <section className="chat-shell">
      <h3>Direct messages</h3>
      <div className="chat-controls">
        <input
          value={toId}
          onChange={(e) => setToId(e.target.value)}
          placeholder="Recipient id"
        />
        <input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Write a message..."
        />
        <button type="button" onClick={sendMessage} className="chat-send">
          Send
        </button>
      </div>

      <div className="chat-list">
        {messages.length ? (
          messages.map((m, i) => (
            <div
              key={i}
              className={`chat-msg ${m.from === tokenId ? "chat-msg--self" : ""}`}
            >
              <div className="chat-meta">
                <strong>
                  {m.from === tokenId
                    ? "You"
                    : `User ${String(m.from).slice(-6)}`}
                </strong>
                <span className="chat-time">
                  {new Date(m.createdAt || Date.now()).toLocaleTimeString()}
                </span>
              </div>
              <div className="chat-body">{m.message}</div>
            </div>
          ))
        ) : (
          <p className="empty-state">No messages yet.</p>
        )}
      </div>
    </section>
  );
}
