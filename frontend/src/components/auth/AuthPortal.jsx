import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BASE_URL,
  getGoogleAuthConfig,
  googleSignIn,
  setAuthSession,
} from "../dashboard/api";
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
  const [googleClientId, setGoogleClientId] = useState(
    () => import.meta.env.VITE_GOOGLE_CLIENT_ID || "",
  );
  const googleBtnRef = useRef(null);
  const roleRef = useRef(role);
  roleRef.current = role;
  const currentRole = ROLES[role];

  useEffect(() => {
    if (googleClientId) return;
    getGoogleAuthConfig()
      .then((cfg) => {
        if (cfg?.clientId) setGoogleClientId(cfg.clientId);
      })
      .catch(() => {});
  }, [googleClientId]);

  useEffect(() => {
    if (!googleClientId || !googleBtnRef.current) return undefined;

    let cancelled = false;
    const renderButton = () => {
      if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) {
        return;
      }
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (res) => {
          if (!res?.credential) return;
          const activeRole = roleRef.current;
          setLoading(true);
          setError("");
          try {
            const data = await googleSignIn(res.credential, activeRole);
            setAuthSession(data.token, activeRole);
            navigate(ROLES[activeRole].dashboard);
          } catch (err) {
            setError(err.message || "Google sign-in failed.");
          } finally {
            setLoading(false);
          }
        },
      });
      googleBtnRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: "outline",
        size: "large",
        shape: "rectangular",
        width: googleBtnRef.current.offsetWidth || 360,
        text: "continue_with",
      });
    };

    if (window.google?.accounts?.id) {
      renderButton();
      return () => {
        cancelled = true;
      };
    }

    const existingScript = document.querySelector(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    const script = existingScript || document.createElement("script");
    if (!existingScript) {
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", renderButton);
    return () => {
      cancelled = true;
      script.removeEventListener("load", renderButton);
    };
  }, [googleClientId, mode, navigate]);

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
    const response = await fetch(`${BASE_URL}/${currentRole.endpoint}/signin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });
    const data = await response.json();
    if (!response.ok || !data.token) {
      throw new Error(data.message || "Sign in failed. Please check your details.");
    }
    setAuthSession(data.token, role);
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
        const response = await fetch(`${BASE_URL}/${currentRole.endpoint}/signup`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        const data = await response.json();
        if (!response.ok) {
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
        <div className="portal-copy" key={role}>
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
        <div className="portal-form-inner" key={mode}>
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
              {loading ? "Please wait..." : mode === "signin" ? "Continue to OST" : "Create account"}
            </button>
          </form>

          <div className="portal-divider">
            <span>or</span>
          </div>

          <div className="google-auth-wrap">
            {googleClientId ? (
              <div ref={googleBtnRef} className="google-gsi-slot" />
            ) : (
              <div className="google-fallback">
                <button
                  type="button"
                  className="google-fallback-btn"
                  onClick={() =>
                    setError(
                      "Google Sign-In needs GOOGLE_CLIENT_ID in backend/.env (or VITE_GOOGLE_CLIENT_ID in frontend/.env).",
                    )
                  }
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
                    <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
                    <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1z" />
                    <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
                  </svg>
                  <span>Continue with Google ({currentRole.label})</span>
                </button>
              </div>
            )}
          </div>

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
