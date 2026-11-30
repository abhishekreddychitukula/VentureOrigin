import React from "react";

export default function ComposerCard({
  value,
  onChange,
  onSubmit,
  onCancel,
  error,
  submitting,
  mode = "post",
  expanded,
  onExpand,
}) {
  if (mode === "post" && !expanded) {
    return (
      <section className="composer-bar">
        <div className="composer-bar-copy">
          <h3>Share a new idea</h3>
          <p>Pitch the problem, outline your solution, and recruit collaborators or backers.</p>
        </div>
        <button
          type="button"
          className="dashboard-primary composer-open-btn"
          onClick={onExpand}
        >
          New idea
        </button>
      </section>
    );
  }

  return (
    <section className="composer-card">
      <div className="composer-header">
        <div>
          <p className="eyebrow">Creator mode</p>
          <h3>{mode === "edit" ? "Edit idea" : "Share a new idea"}</h3>
          <p>Post something your followers can explore, save, and join.</p>
        </div>
        <button type="button" className="pill-button" onClick={onCancel}>
          Cancel
        </button>
      </div>

      <div className="composer-grid">
        <label>
          Title
          <input
            name="title"
            value={value.title}
            onChange={onChange}
            placeholder="e.g., AI Study Buddy"
          />
        </label>
        <label>
          Problem statement
          <input
            name="problem_statment"
            value={value.problem_statment}
            onChange={onChange}
            placeholder="What problem are you solving?"
          />
        </label>
      </div>

      <label>
        Core idea
        <textarea
          name="idea"
          value={value.idea}
          onChange={onChange}
          placeholder="Summarize your solution in a sentence or two"
        />
      </label>

      <label>
        Full description
        <textarea
          name="description"
          value={value.description}
          onChange={onChange}
          placeholder="Add context, target users, traction, or roles you need"
        />
      </label>

      <div className="composer-grid composer-grid--three">
        <label>
          Demo video URL (optional)
          <input
            name="vedio"
            value={value.vedio || ""}
            onChange={onChange}
            placeholder="https://..."
          />
        </label>
        <label>
          Have MVP?
          <select
            name="do_you_have_mvp"
            value={value.do_you_have_mvp}
            onChange={onChange}
          >
            <option value="no">No</option>
            <option value="yes">Yes</option>
          </select>
        </label>
        <label>
          Team ready?
          <select
            name="do_you_have_team"
            value={value.do_you_have_team}
            onChange={onChange}
          >
            <option value="no">No, recruiting</option>
            <option value="yes">Yes, complete</option>
          </select>
        </label>
      </div>

      {error && <div className="dashboard-error">{error}</div>}

      <div className="composer-footer">
        <button
          type="button"
          className="dashboard-primary"
          disabled={submitting}
          onClick={onSubmit}
        >
          {submitting
            ? "Saving..."
            : mode === "edit"
              ? "Save changes"
              : "Publish idea ↗"}
        </button>
      </div>
    </section>
  );
}
