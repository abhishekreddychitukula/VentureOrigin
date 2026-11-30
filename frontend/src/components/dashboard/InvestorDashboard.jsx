import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardShell from "./DashboardShell";
import { apiFetch } from "./api";

export default function InvestorDashboard() {
  const navigate = useNavigate();
  const [ideas, setIdeas] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const stats = useMemo(() => ([
    { label: "Ideas to review", value: ideas.length },
    { label: "Saved opportunities", value: Math.min(ideas.length, 3) },
    { label: "Active alerts", value: 0 },
  ]), [ideas.length]);

  useEffect(() => {
    if (!localStorage.getItem("authtoken")) {
      navigate("/investor/signin");
      return;
    }

    const load = async () => {
      try {
        setError("");
        const result = await apiFetch("/investor/ideas");
        setIdeas(result.results || []);
      } catch (err) {
        setError(err.message || "Failed to load ideas");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [navigate]);

  return (
    <DashboardShell
      role="Investor"
      title="Investor Dashboard"
      subtitle="Browse innovation opportunities and keep track of promising ideas."
    >
      <section className="dashboard-grid">
        {stats.map((item) => (
          <div className="dashboard-card" key={item.label}>
            <h2>{item.label}</h2>
            <p style={{ fontSize: "2rem", fontWeight: 800, color: "#3d4eb0" }}>{item.value}</p>
          </div>
        ))}
      </section>

      <section className="dashboard-card">
        <h3>Idea feed</h3>
        {error && <div className="dashboard-error">{error}</div>}
        {loading ? (
          <p className="dashboard-empty">Loading ideas...</p>
        ) : ideas.length ? (
          <div className="dashboard-list">
            {ideas.map((idea) => (
              <div className="dashboard-item" key={idea._id}>
                <div className="dashboard-item-header">
                  <div>
                    <h4>{idea.title}</h4>
                    <div className="dashboard-item-meta">{idea.problem_statment}</div>
                  </div>
                  <span className="dashboard-pill">{idea.do_you_have_team ? "Team ready" : "Hiring"}</span>
                </div>
                <p style={{ marginTop: "0.75rem" }}>{idea.description}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="dashboard-empty">No ideas available yet.</p>
        )}
      </section>
    </DashboardShell>
  );
}