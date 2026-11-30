import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BASE_URL, setAuthSession } from "../../dashboard/api";
import "./inovator_signin.css";

function InovatorSignin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleChange = (e) => {
    if (e.target.name === "email") setEmail(e.target.value);
    else if (e.target.name === "password") setPassword(e.target.value);
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please fill all the fields");
      return;
    }
    if (!email.includes("@") || !email.includes(".")) {
      setError("Please enter a valid email");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters long");
      return;
    }

    try {
      const response = await fetch(`${BASE_URL}/inovator/signin`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify({ email, password }),
      });
      if (response.ok) {
        const result = await response.json();
        setAuthSession(result.token, "inovator");
        navigate("/inovator/dashboard");
      } else {
        const errorResult = await response.json();
        setError(errorResult.message || "Sign in failed, please try again.");
      }
    } catch {
      setError("An error occurred, please try again later.");
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h2>Innovator Sign In</h2>
        </div>
        <div className="auth-form">
          <form onSubmit={handleSubmit}>
            {error && <div className="error-message">{error}</div>}
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                name="email"
                value={email}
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
                value={password}
                onChange={handleChange}
                required
                placeholder="Enter your password"
              />
            </div>
            <button type="submit" className="auth-button">
              Sign In
            </button>
          </form>
        </div>
        <div className="auth-footer">
          <p>
            Don't have an account?{" "}
            <button
              type="button"
              className="auth-link"
              onClick={() => navigate("/inovator/signup")}
            >
              Sign Up here
            </button>
          </p>
          <p>
            <button
              type="button"
              className="back-link"
              onClick={() => navigate("/continue_as")}
            >
              ← Back to selection
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export default InovatorSignin;
