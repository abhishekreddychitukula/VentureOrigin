import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import "./freelancer_sigup.css";

const FreelancerSignup = ({ onLogin = () => {} }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    firstname: "",
    lastname: "",
    password: "",
    email: "",
    skill_stack: "",
    education: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch("http://localhost:3000/freelancer/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      const trySignin = async () => {
        const signinResponse = await fetch(
          "http://localhost:3000/freelancer/signin",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              email: formData.email,
              password: formData.password,
            }),
          },
        );

        const signinData = await signinResponse.json();

        if (signinResponse.ok && signinData.token) {
          onLogin(signinData.token, "freelancer");
          localStorage.setItem("authtoken", signinData.token);
          navigate("/freelancer/dashboard");
          return true;
        }

        return false;
      };

      if (response.ok || data.message === "User already exists") {
        const signedIn = await trySignin();
        if (!signedIn) {
          setError(
            "Account exists, but sign in failed. Please verify your password.",
          );
        }
      } else {
        setError(
          (data.error ? `${data.message}: ${data.error}` : data.message) ||
            "Sign up failed",
        );
      }
    } catch (err) {
      setError(`Network error. Please try again. ${err}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h2>Join as a Freelancer</h2>
          <p>Create your account and start finding exciting projects</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {error && <div className="error-message">{error}</div>}

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="firstname">First Name</label>
              <input
                type="text"
                id="firstname"
                name="firstname"
                value={formData.firstname}
                onChange={handleChange}
                required
                placeholder="Enter your first name"
              />
            </div>

            <div className="form-group">
              <label htmlFor="lastname">Last Name</label>
              <input
                type="text"
                id="lastname"
                name="lastname"
                value={formData.lastname}
                onChange={handleChange}
                required
                placeholder="Enter your last name"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              placeholder="Enter your email"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              placeholder="Create a password"
              minLength="6"
            />
          </div>

          <div className="form-group">
            <label htmlFor="skill_stack">Skills</label>
            <input
              type="text"
              id="skill_stack"
              name="skill_stack"
              value={formData.skill_stack}
              onChange={handleChange}
              required
              placeholder="e.g., React, Node.js, Python, Figma"
            />
          </div>

          <div className="form-group">
            <label htmlFor="education">Education</label>
            <input
              type="text"
              id="education"
              name="education"
              value={formData.education}
              onChange={handleChange}
              required
              placeholder="e.g., Bachelor's in Computer Science"
            />
          </div>

          <button type="submit" className="auth-button" disabled={loading}>
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            Already have an account?{" "}
            <Link to="/freelancer_signin" className="auth-link">
              Sign in here
            </Link>
          </p>
          <Link to="/continue_as" className="back-link">
            ← Back to selection
          </Link>
        </div>
      </div>
    </div>
  );
};

export default FreelancerSignup;
