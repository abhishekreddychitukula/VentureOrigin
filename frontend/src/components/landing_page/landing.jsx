import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./landing.css";

const ROLE_TABS = {
  inovator: {
    label: "Innovators",
    title: "Pitch ideas, vet applicants, and spin up dedicated team rooms.",
    summary:
      "Publish structured problem-solution pitches to Explore Reels, review incoming join applications with full tech stacks, and create an isolated group chat per startup idea.",
    points: [
      "Focused Reels feed built for startup pitches",
      "Structured join applications with skills, education & intent",
      "One-click team group creation per idea inside Inbox",
    ],
  },
  investor: {
    label: "Investors",
    title: "Spot high-signal builders before the crowd arrives.",
    summary:
      "Browse MVP-ready concepts in distraction-free Reels, follow promising founders, save ventures to your shortlist, and message teams directly.",
    points: [
      "Direct 1:1 Socket.io messaging with founders",
      "Track MVP status, team readiness, and live discussions",
      "Curated home feed of founders you follow",
    ],
  },
  freelancer: {
    label: "Freelancers",
    title: "Join early teams with your exact skills and ship together.",
    summary:
      "Pitch yourself to open startup ideas with your tech stack and experience. Once accepted, land directly inside that idea's real-time team group.",
    points: [
      "Instant visibility on ideas marked Open to Freelancers",
      "Profile-prefilled Join Team & MVP application forms",
      "Real-time team group rooms automatically unlocked on approval",
    ],
  },
};

export default function LandingPage() {
  const navigate = useNavigate();
  const [activeRole, setActiveRole] = useState("inovator");
  const [contact, setContact] = useState({ name: "", email: "", message: "" });
  const [submitted, setSubmitted] = useState(false);

  const currentRole = ROLE_TABS[activeRole];

  const handleContactChange = (event) => {
    const { name, value } = event.target;
    setContact((current) => ({ ...current, [name]: value }));
    if (submitted) setSubmitted(false);
  };

  const handleContactSubmit = (event) => {
    event.preventDefault();
    if (!contact.name.trim() || !contact.email.trim() || !contact.message.trim()) {
      return;
    }
    setSubmitted(true);
    setContact({ name: "", email: "", message: "" });
  };

  return (
    <div className="landing-container">
      <header className="navbar">
        <button type="button" className="logo" onClick={() => navigate("/")}>
          <span>O</span>ST
        </button>
        <nav aria-label="Landing navigation">
          <a href="#workflow">Workflow</a>
          <a href="#roles">For Teams</a>
          <a href="#contact">Contact</a>
        </nav>
        <div className="nav-actions">
          <button
            type="button"
            className="btn-ghost"
            onClick={() => navigate("/selection")}
          >
            Sign in
          </button>
          <button
            type="button"
            className="btn-primary btn-small"
            onClick={() => navigate("/selection")}
          >
            Get started
          </button>
        </div>
      </header>

      <main className="hero">
        <div className="hero-copy">
          <span className="hero-pill">
            <span className="hero-pill-dot" aria-hidden="true" />
            Venture &amp; Team Formation Workspace
          </span>
          <h1>
            Turn raw startup ideas into <span className="highlight">aligned teams.</span>
          </h1>
          <p className="hero-description">
            OST connects founders, early backers, and builders in one structured workspace—from pitching concepts in Reels to turning accepted join requests into dedicated team group rooms.
          </p>
          <div className="hero-actions">
            <button
              type="button"
              className="btn-primary"
              onClick={() => navigate("/selection")}
            >
              Launch workspace
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14" />
                <path d="M13 6l6 6-6 6" />
              </svg>
            </button>
            <a className="btn-secondary" href="#workflow">
              See how it works
            </a>
          </div>
          <div className="proof-row">
            <div className="proof-avatars" aria-hidden="true">
              <span>AM</span>
              <span>SI</span>
              <span>VN</span>
            </div>
            <span>Built for founders, investors, and product builders</span>
          </div>
        </div>

        <div className="hero-visual" aria-label="OST workspace preview">
          <div className="preview-window">
            <div className="preview-top">
              <div className="window-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </div>
              <span>ost.workspace / inbox / teams</span>
              <span className="preview-live">Live</span>
            </div>

            <div className="preview-body">
              <div className="preview-pitch">
                <div className="preview-pitch-top">
                  <span className="preview-badge">MVP Ready</span>
                  <span className="preview-badge preview-badge--muted">Recruiting</span>
                </div>
                <h3>TensorTrace AI</h3>
                <p>Drop-in LLM observability SDK tracing latency, prompt drift, and token spend.</p>
              </div>

              <div className="preview-team-card">
                <div className="preview-team-head">
                  <div>
                    <small>TEAM GROUP</small>
                    <strong>TensorTrace Core Team</strong>
                  </div>
                  <span>3 members</span>
                </div>
                <div className="preview-chat-rows">
                  <div className="preview-chat-bubble">
                    <strong>Vikram Nair</strong>
                    <span>Accepted via Join Request · Full-Stack</span>
                  </div>
                  <div className="preview-chat-bubble preview-chat-bubble--self">
                    <strong>Aarav Mehta</strong>
                    <span>Welcome aboard! Let&apos;s ship v1 telemetry this week.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <section id="workflow" className="features">
        <div className="section-intro">
          <p className="eyebrow">HOW IT WORKS</p>
          <h2>From first pitch to active team chat.</h2>
          <p className="section-sub">
            Every interaction moves a project forward—no scattered DMs or noisy social feeds.
          </p>
        </div>

        <div className="feature-list">
          <article className="feature-card">
            <span className="feature-number">01</span>
            <h3>Pitch in Explore Reels</h3>
            <p>
              Share your problem statement, MVP status, and demo video in a full-focus card feed designed for clear evaluation.
            </p>
          </article>
          <article className="feature-card">
            <span className="feature-number">02</span>
            <h3>Structured Join Requests</h3>
            <p>
              Builders and innovators apply with their skills, education, experience, and motivation—never vague one-line intros.
            </p>
          </article>
          <article className="feature-card">
            <span className="feature-number">03</span>
            <h3>Per-Idea Team Groups</h3>
            <p>
              Accepting a request prompts you to spin up a dedicated group for that idea under Inbox → Teams, keeping every venture separate.
            </p>
          </article>
        </div>
      </section>

      <section id="roles" className="roles-showcase">
        <div className="roles-showcase-inner">
          <div className="roles-head">
            <div>
              <p className="eyebrow">BUILT FOR THREE ROLES</p>
              <h2>One platform, tailored workflows.</h2>
            </div>
            <div className="role-tabs" role="tablist" aria-label="Workspace roles">
              {Object.entries(ROLE_TABS).map(([key, item]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={activeRole === key}
                  className={activeRole === key ? "role-tab role-tab--active" : "role-tab"}
                  onClick={() => setActiveRole(key)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="role-panel" key={activeRole}>
            <div className="role-panel-copy">
              <h3>{currentRole.title}</h3>
              <p>{currentRole.summary}</p>
              <button
                type="button"
                className="btn-primary btn-small"
                onClick={() => navigate("/selection")}
              >
                Continue as {currentRole.label.slice(0, -1)}
              </button>
            </div>
            <ul className="role-panel-list">
              {currentRole.points.map((point) => (
                <li key={point}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="contact" id="contact">
        <div className="contact-box">
          <div className="contact-copy">
            <p className="eyebrow">GET IN TOUCH</p>
            <h2>Have a question or early venture?</h2>
            <p>
              Reach out to collaborate, request custom onboarding, or share feedback on OST.
            </p>
          </div>
          <form className="contact-form" onSubmit={handleContactSubmit}>
            <div className="contact-row">
              <input
                type="text"
                name="name"
                value={contact.name}
                onChange={handleContactChange}
                placeholder="Your name"
                required
              />
              <input
                type="email"
                name="email"
                value={contact.email}
                onChange={handleContactChange}
                placeholder="you@company.com"
                required
              />
            </div>
            <textarea
              name="message"
              value={contact.message}
              onChange={handleContactChange}
              placeholder="Tell us what you are building..."
              required
            />
            <button className="btn-primary" type="submit">
              Send message
            </button>
            {submitted && (
              <p className="contact-success" role="status">
                Thanks! Your message has been received.
              </p>
            )}
          </form>
        </div>
      </section>

      <footer className="footer">
        <p>© {new Date().getFullYear()} OST. Built for founders and builders.</p>
        <div className="footer-links">
          <a href="#workflow">Workflow</a>
          <a href="#roles">Roles</a>
          <button type="button" onClick={() => navigate("/selection")}>
            Sign in
          </button>
        </div>
      </footer>
    </div>
  );
}
