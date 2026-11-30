import React from "react";
import "./landing.css";
import { useNavigate } from "react-router-dom";

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="landing-container">
      <header className="navbar">
        <h1 className="logo"><span>O</span>ST</h1>
        <nav>
          <a href="#features">Platform</a>
          <a href="#about">Why OST</a>
          <a href="#contact">Contact</a>
        </nav>
        <button className="btn-primary btn-small" onClick={() => navigate("/selection")}>Get started <span>↗</span></button>
      </header>

      <main className="hero">
        <div className="hero-copy">
          <p className="eyebrow">THE INNOVATION OPERATING SYSTEM</p>
          <h2>Good ideas deserve <span className="highlight">momentum.</span></h2>
          <p className="hero-description">OST brings innovators, investors, and exceptional builders into one focused space to turn ambitious ideas into real companies.</p>
          <div className="hero-actions">
            <button className="btn-primary" onClick={() => navigate("/selection")}>Build with OST <span>↗</span></button>
            <a className="text-link" href="#features">See how it works <span>↓</span></a>
          </div>
          <div className="proof-row"><span className="proof-avatars">AR&nbsp; SC&nbsp; MK&nbsp; +</span><span>Built for people who ship</span></div>
        </div>
        <div className="hero-visual" aria-label="OST product preview">
          <div className="visual-glow"></div>
          <div className="preview-window">
            <div className="preview-top"><span className="window-dots">● ● ●</span><span>OST / workspace</span><span>•••</span></div>
            <div className="preview-body">
              <p className="preview-label">WEEKLY SIGNAL</p>
              <h3>Ideas in motion</h3>
              <div className="signal-chart"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
              <div className="preview-stats"><div><strong>248</strong><span>active ideas</span></div><div><strong>68%</strong><span>match rate</span></div></div>
            </div>
          </div>
          <div className="floating-note"><span>✦</span><div><strong>New collaboration</strong><small>Product team matched</small></div></div>
        </div>
      </main>

      {/* Features Section */}
      <section id="features" className="features">
        <div className="section-intro"><p className="eyebrow">ONE SHARED WORKSPACE</p><h3>From first spark to<br /><em>forward motion.</em></h3></div>
        <div className="feature-list">
          <div className="feature-card">
            <span className="feature-number">01</span><h4>Make the idea clear</h4>
            <p>Shape the problem, the opportunity, and the next step in one place.</p>
          </div>
          <div className="feature-card">
            <span className="feature-number">02</span><h4>Find your people</h4>
            <p>Meet investors and builders who understand what you are trying to create.</p>
          </div>
          <div className="feature-card">
            <span className="feature-number">03</span><h4>Build in public</h4>
            <p>Keep conversations, feedback, and progress moving without losing the thread.</p>
          </div>
        </div>
      </section>
      {/* About Section */}
      <section className="about" id="about">
        <p className="eyebrow">WHY OST</p><h2>A calmer way to build<br />the <em>next big thing.</em></h2>
        <p>Less noise. Better signal. OST gives every ambitious project a home where the right conversations happen at the right time.</p>
      </section>
      {/* Contact Section */}
      <section className="contact" id="contact">
        <p className="eyebrow">LET'S TALK</p><h2>Have a big idea?</h2>
        <p>We’d love to hear what you are building.</p>
        <form className="contact-form">
          <input type="text" placeholder="Your Name" required />
          <input type="email" placeholder="Your Email" required />
          <textarea placeholder="Your Message" required></textarea>
          <button className="btn-primary" type="submit">Send message <span>↗</span></button>
        </form>
      </section>

      {/* Footer */}
      <footer className="footer">
        <p>© {new Date().getFullYear()} OST. All rights reserved.</p>
      </footer>
    </div>
  );
}
