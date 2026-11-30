import React, { useEffect, useState } from "react";
import { authorLabel, fullNameOf, getRoleLabel } from "./utils";

export default function JoinTeamModal({
  idea,
  role,
  profile,
  submitting,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    skill_stack: "",
    education: "",
    experience: "",
    why_do_want_to_join: "",
  });

  useEffect(() => {
    setForm({
      name: fullNameOf(profile, ""),
      email: profile?.email || "",
      skill_stack: profile?.skill_stack || profile?.skills || "",
      education: profile?.education || "",
      experience: profile?.experience || "",
      why_do_want_to_join: "",
    });
  }, [profile, idea]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  if (!idea) return null;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((curr) => ({ ...curr, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    onSubmit(idea, form);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Join ${idea.title}`}
      onClick={onClose}
    >
      <div
        className="modal-card join-modal-card"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <p className="eyebrow">Join Team Request</p>
            <h3 className="join-modal-title">{idea.title}</h3>
            <p className="join-modal-sub">
              Founder: {authorLabel(idea)} · Applying as{" "}
              {getRoleLabel({ role })}
            </p>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close join form"
          >
            ×
          </button>
        </div>

        <form className="join-modal-form" onSubmit={handleSubmit}>
          <div className="composer-grid">
            <label>
              Full name
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Your full name"
                required
              />
            </label>
            <label>
              Email address
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                required
              />
            </label>
          </div>

          <label>
            Skills / Tech stack
            <input
              name="skill_stack"
              value={form.skill_stack}
              onChange={handleChange}
              placeholder="e.g., React, Node.js, Python, UI/UX"
              required
            />
          </label>

          <div className="composer-grid">
            <label>
              Education
              <input
                name="education"
                value={form.education}
                onChange={handleChange}
                placeholder="e.g., B.Tech Computer Science"
                required
              />
            </label>
            <label>
              Experience
              <input
                name="experience"
                value={form.experience}
                onChange={handleChange}
                placeholder="e.g., 2 years, 1 shipped product"
                required
              />
            </label>
          </div>

          <label>
            Why do you want to join?
            <textarea
              name="why_do_want_to_join"
              value={form.why_do_want_to_join}
              onChange={handleChange}
              placeholder={`Share how you can help build ${idea.title}...`}
              required
            />
          </label>

          <div className="join-modal-actions">
            <button type="button" className="pill-button" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="dashboard-primary"
              style={{ marginTop: 0 }}
              disabled={submitting}
            >
              {submitting ? "Sending..." : "Send join request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
