import React, { useEffect, useState } from "react";

export default function CreateTeamModal({
  promptData,
  submitting,
  onClose,
  onConfirm,
}) {
  const [groupName, setGroupName] = useState("");

  useEffect(() => {
    if (promptData) {
      setGroupName(promptData.suggestedGroupName || promptData.ideaTitle || "");
    }
  }, [promptData]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  if (!promptData) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!groupName.trim()) return;
    onConfirm(promptData, groupName.trim());
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Create idea team group"
      onClick={onClose}
    >
      <div
        className="modal-card join-modal-card"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <p className="eyebrow">Create Idea Team</p>
            <h3 className="join-modal-title">
              No group exists yet for "{promptData.ideaTitle}"
            </h3>
            <p className="join-modal-sub">
              Create a dedicated team group for this idea so{" "}
              <strong>{promptData.applicantName}</strong> and future accepted
              members are added automatically.
            </p>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <form className="join-modal-form" onSubmit={handleSubmit}>
          <label>
            Team group name
            <input
              value={groupName}
              onChange={(event) => setGroupName(event.target.value)}
              placeholder="e.g., TensorTrace Core Team"
              required
              autoFocus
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
              disabled={submitting || !groupName.trim()}
            >
              {submitting ? "Creating..." : "Create group & accept"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
