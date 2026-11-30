import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./auth-portal.css";

const ROLES = {
  inovator: {
    label: "Innovator",
    description: "Turn an early spark into a focused, fundable venture.",
    detail: "Share your idea, find the right team, and build with momentum.",
    promise: "Turn your idea into your next milestone.",
    highlights: ["Shape your venture", "Find your founding team", "Meet early backers"],
    endpoint: "inovator",
    dashboard: "/inovator/dashboard",
  },
  investor: {
    label: "Investor",
    description: "Find the ideas and people worth backing early.",
    detail: "Discover promising ventures and connect with founders before the crowd.",
    promise: "See the signal before the market does.",
    highlights: ["Curate your watchlist", "Meet ambitious founders", "Back meaningful work"],
    endpoint: "investor",
    dashboard: "/investor/dashboard",
  },
  freelancer: {
    label: "Freelancer",
    description: "Bring your craft to ambitious projects.",
    detail: "Find meaningful work, meet strong teams, and grow your portfolio.",
    promise: "Put your best work in the room.",
    highlights: ["Showcase your skills", "Join high-impact projects", "Grow your network"],
    endpoint: "freelancer",
    dashboard: "/freelancer/dashboard",
  },
};

const EMPTY_FORM = {
  firstname: "",
  lastname: "",
  email: "",
  password: "",
  skill_stack: "",
  education: "",
};

export default function AuthPortal() {
  const navigate = useNavigate();
  const [role, setRole] = useState("inovator");
  const [mode, setMode] = useState("signin");
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const currentRole = ROLES[role];

  const updateRole = (event) => {
    setRole(event.target.value);
    setError("");
  };

  const updateMode = (nextMode) => {
    setMode(nextMode);
    setError("");
  };

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const signIn = async (credentials) => {
    const response = await fetch(`http://localhost:3000/${currentRole.endpoint}/signin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });
    const data = await response.json();
    if (!response.ok || !data.token) {
      throw new Error(data.message || "Sign in failed. Please check your details.");
    }
    localStorage.setItem("authtoken", data.token);
    navigate(currentRole.dashboard);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (mode === "signin") {
        await signIn({ email: form.email, password: form.password });
      } else {
        const response = await fetch(`http://localhost:3000/${currentRole.endpoint}/signup`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        const data = await response.json();
        if (!response.ok && data.message !== "User already exists") {
          throw new Error(data.message || "Sign up failed. Please try again.");
        }
        await signIn({ email: form.email, password: form.password });
      }
    } catch (submitError) {
      setError(submitError.message || "Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-portal">
      <section className="auth-portal-info">
        <button className="portal-brand" type="button" onClick={() => navigate("/")}>
          <span>O</span>ST
        </button>
        <div className="portal-copy">
          <p className="portal-eyebrow">WELCOME TO OST</p>
          <h1>Build what<br /><em>matters.</em></h1>
          <p className="portal-description">{currentRole.description}</p>
          <div className="role-picker">
            <label htmlFor="role-select">Choose your path</label>
            <div className="role-select-wrap">
              <select id="role-select" value={role} onChange={updateRole}>
                {Object.entries(ROLES).map(([key, item]) => (
                  <option key={key} value={key}>{item.label}</option>
                ))}
              </select>
              <span aria-hidden="true">⌄</span>
            </div>
          </div>
          <div className="role-detail"><span>✦</span><p>{currentRole.detail}</p></div>
          <div className="role-highlights">
            <p>{currentRole.promise}</p>
            <ul>
              {currentRole.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
            </ul>
          </div>
        </div>
        <p className="portal-footer">Organize. Simplify. Track.</p>
      </section>

      <section className="auth-portal-form">
        <div className="portal-form-inner">
          <div className="form-heading">
            <p className="portal-eyebrow">{mode === "signin" ? "WELCOME BACK" : "GET STARTED"}</p>
            <h2>{mode === "signin" ? `Sign in as ${currentRole.label}` : `Create your ${currentRole.label} account`}</h2>
            <p>{mode === "signin" ? "Pick up where you left off." : "Your next chapter starts here."}</p>
          </div>

          <div className="mode-toggle" role="tablist" aria-label="Authentication mode">
            <button type="button" className={mode === "signin" ? "active" : ""} onClick={() => updateMode("signin")}>Sign in</button>
            <button type="button" className={mode === "signup" ? "active" : ""} onClick={() => updateMode("signup")}>Sign up</button>
          </div>

          <form onSubmit={handleSubmit} className="portal-form">
            {error && <div className="portal-error" role="alert">{error}</div>}
            {mode === "signup" && (
              <div className="portal-form-row">
                <label>First name<input name="firstname" value={form.firstname} onChange={handleChange} placeholder="Ava" required /></label>
                <label>Last name<input name="lastname" value={form.lastname} onChange={handleChange} placeholder="Shah" required /></label>
              </div>
            )}
            <label>Email address<input type="email" name="email" value={form.email} onChange={handleChange} placeholder="you@company.com" required /></label>
            <label>Password<input type="password" name="password" value={form.password} onChange={handleChange} placeholder="At least 6 characters" minLength="6" required /></label>
            {mode === "signup" && role === "freelancer" && (
              <div className="portal-form-row">
                <label>Skills<input name="skill_stack" value={form.skill_stack} onChange={handleChange} placeholder="React, Figma..." required /></label>
                <label>Education<input name="education" value={form.education} onChange={handleChange} placeholder="Your background" required /></label>
              </div>
            )}
            <button className="portal-submit" type="submit" disabled={loading}>
              {loading ? "Please wait..." : mode === "signin" ? "Continue to OST  ↗" : "Create account  ↗"}
            </button>
          </form>

          <p className="portal-switch">
            {mode === "signin" ? "New to OST?" : "Already have an account?"}{" "}
            <button type="button" onClick={() => updateMode(mode === "signin" ? "signup" : "signin")}>
              {mode === "signin" ? "Create an account" : "Sign in instead"}
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}
