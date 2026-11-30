import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardShell from "./DashboardShell";
import { apiFetch } from "./api";

export default function FreelancerDashboard() {
  const navigate = useNavigate();
  const [ideas, setIdeas] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const stats = useMemo(() => ([
    { label: "Projects to explore", value: ideas.length },
    { label: "Open opportunities", value: ideas.filter((idea) => !idea.do_you_have_team).length },
    { label: "Profile strength", value: "Ready" },
  ]), [ideas]);

  useEffect(() => {
    if (!localStorage.getItem("authtoken")) {
      navigate("/freelancer/signin");
      return;
    }

    const load = async () => {
      try {
        setError("");
        const result = await apiFetch("/freelancer/ideas");
        setIdeas(result.results || []);
      } catch (err) {
        setError(err.message || "Failed to load projects");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [navigate]);

  return (
    <DashboardShell
      role="Freelancer"
      title="Freelancer Dashboard"
      subtitle="Discover ideas, identify open teams, and prepare to join the right project."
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
        <h3>Project feed</h3>
        {error && <div className="dashboard-error">{error}</div>}
        {loading ? (
          <p className="dashboard-empty">Loading projects...</p>
        ) : ideas.length ? (
          <div className="dashboard-list">
            {ideas.map((idea) => (
              <div className="dashboard-item" key={idea._id}>
                <div className="dashboard-item-header">
                  <div>
                    <h4>{idea.title}</h4>
                    <div className="dashboard-item-meta">{idea.problem_statment}</div>
                  </div>
                  <span className="dashboard-pill">{idea.do_you_have_team ? "Team complete" : "Joinable"}</span>
                </div>
                <p style={{ marginTop: "0.75rem" }}>{idea.description}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="dashboard-empty">No projects available yet.</p>
        )}
      </section>
    </DashboardShell>
  );
}