import React from "react";
import { useNavigate } from "react-router-dom";
import "./dashboard.css";

export default function DashboardShell({ role, title, subtitle, actions, children }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("authtoken");
    navigate("/selection");
  };

  return (
    <div className="dashboard-shell">
      <header className="dashboard-topbar">
        <div className="dashboard-brand">
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        <div className="dashboard-actions">
          {actions}
          <button type="button" className="dashboard-secondary" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <main className="dashboard-content">
        <section className="dashboard-card">
          <div className="dashboard-note">
            Signed in as {role}. These dashboards are the first working slice: live data, basic actions, and clear error states.
          </div>
        </section>
        {children}
      </main>
    </div>
  );
}