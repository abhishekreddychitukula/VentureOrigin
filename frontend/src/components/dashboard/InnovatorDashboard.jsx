import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardShell from "./DashboardShell";
import { apiFetch } from "./api";

const emptyIdea = {
  title: "",
  idea: "",
  problem_statment: "",
  description: "",
  do_you_have_mvp: "no",
  do_you_have_team: "no",
};

export default function InnovatorDashboard() {
  const navigate = useNavigate();
  const [ideas, setIdeas] = useState([]);
  const [applications, setApplications] = useState([]);
  const [requests, setRequests] = useState([]);
  const [form, setForm] = useState(emptyIdea);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const stats = useMemo(() => ([
    { label: "Ideas", value: ideas.length },
    { label: "Applications", value: applications.length },
    { label: "Join requests", value: requests.length },
  ]), [ideas.length, applications.length, requests.length]);

  useEffect(() => {
    const token = localStorage.getItem("authtoken");
    if (!token) {
      navigate("/inovator/signin");
      return;
    }

    const load = async () => {
      try {
        setError("");
        const [ideasRes, appRes, reqRes] = await Promise.all([
          apiFetch("/inovator/ideas"),
          apiFetch("/inovator/mvp_applications"),
          apiFetch("/inovator/join_requests"),
        ]);
        setIdeas(ideasRes.results || []);
        setApplications(appRes.result || []);
        setRequests(reqRes.requests || []);
      } catch (err) {
        setError(err.message || "Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [navigate]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      await apiFetch("/inovator/add_idea", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          do_you_have_mvp: form.do_you_have_mvp === "yes",
          do_you_have_team: form.do_you_have_team === "yes",
        }),
      });
      setForm(emptyIdea);
      const ideasRes = await apiFetch("/inovator/ideas");
      setIdeas(ideasRes.results || []);
    } catch (err) {
      setError(err.message || "Failed to add idea");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardShell
      role="Innovator"
      title="Innovator Dashboard"
      subtitle="Create ideas, review applications, and track join requests."
    >
      <section className="dashboard-grid">
        {stats.map((item) => (
          <div className="dashboard-card" key={item.label}>
            <h2>{item.label}</h2>
            <p style={{ fontSize: "2rem", fontWeight: 800, color: "#3d4eb0" }}>{item.value}</p>
          </div>
        ))}
      </section>

      <section className="dashboard-grid">
        <div className="dashboard-card">
          <h3>Add a new idea</h3>
          <form className="dashboard-form" onSubmit={handleSubmit}>
            <div className="dashboard-field">
              <label htmlFor="title">Title</label>
              <input id="title" name="title" value={form.title} onChange={handleChange} required />
            </div>
            <div className="dashboard-field">
              <label htmlFor="idea">Idea</label>
              <textarea id="idea" name="idea" value={form.idea} onChange={handleChange} required />
            </div>
            <div className="dashboard-field">
              <label htmlFor="problem_statment">Problem statement</label>
              <input id="problem_statment" name="problem_statment" value={form.problem_statment} onChange={handleChange} required />
            </div>
            <div className="dashboard-field">
              <label htmlFor="description">Description</label>
              <textarea id="description" name="description" value={form.description} onChange={handleChange} required />
            </div>
            <div className="dashboard-grid" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
              <div className="dashboard-field">
                <label htmlFor="do_you_have_mvp">Have MVP?</label>
                <select id="do_you_have_mvp" name="do_you_have_mvp" value={form.do_you_have_mvp} onChange={handleChange}>
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                </select>
              </div>
              <div className="dashboard-field">
                <label htmlFor="do_you_have_team">Have team?</label>
                <select id="do_you_have_team" name="do_you_have_team" value={form.do_you_have_team} onChange={handleChange}>
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                </select>
              </div>
            </div>
            {error && <div className="dashboard-error">{error}</div>}
            <button className="dashboard-button" disabled={submitting} type="submit">
              {submitting ? "Publishing..." : "Publish Idea"}
            </button>
          </form>
        </div>

        <div className="dashboard-card">
          <h3>Your ideas</h3>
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
                    <span className="dashboard-pill">{idea.do_you_have_mvp ? "MVP" : "No MVP"}</span>
                  </div>
                  <p style={{ marginTop: "0.75rem" }}>{idea.description}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="dashboard-empty">No ideas yet.</p>
          )}
        </div>
      </section>

      <section className="dashboard-grid">
        <div className="dashboard-card">
          <h3>MVP applications</h3>
          {applications.length ? (
            <div className="dashboard-list">
              {applications.map((item) => (
                <div className="dashboard-item" key={item._id}>
                  <h4>{item.name}</h4>
                  <div className="dashboard-item-meta">{item.email} · {item.role}</div>
                  <p>{item.about_you}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="dashboard-empty">No MVP applications yet.</p>
          )}
        </div>

        <div className="dashboard-card">
          <h3>Join requests</h3>
          {requests.length ? (
            <div className="dashboard-list">
              {requests.map((item) => (
                <div className="dashboard-item" key={item._id}>
                  <h4>{item.name}</h4>
                  <div className="dashboard-item-meta">{item.email} · {item.role}</div>
                  <p>{item.why_do_want_to_join}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="dashboard-empty">No join requests yet.</p>
          )}
        </div>
      </section>
    </DashboardShell>
  );
}