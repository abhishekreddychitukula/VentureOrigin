import React from "react";
import { useNavigate } from "react-router-dom";
import "./selection.css";

const Selection = () => {
  const navigate = useNavigate();

  return (
    <div className="selection-container">
      <div className="selection-header">
        <h1>Choose Your Role</h1>
        <p>Select how you want to participate in the innovation ecosystem</p>
      </div>

      <div className="selection-cards">
        <div className="selection-card innovator-card">
          <div className="card-icon">💡</div>
          <h2>Innovator</h2>
          <p>
            Share your groundbreaking ideas and find the perfect team to bring
            them to life.
          </p>
          <div className="card-features">
            <span>• Post Ideas</span>
            <span>• Find Team Members</span>
            <span>• Get Funding</span>
            <span>• Track Progress</span>
          </div>
          <button
            className="card-button"
            onClick={() => {
              navigate("/inovator/signup");
            }}
          >
            Join as Innovator
          </button>
        </div>

        <div className="selection-card investor-card">
          <div className="card-icon">💰</div>
          <h2>Investor</h2>
          <p>
            Discover promising startups and innovative projects to invest in and
            grow your portfolio.
          </p>
          <div className="card-features">
            <span>• Browse Ideas</span>
            <span>• Connect with Teams</span>
            <span>• Make Investments</span>
            <span>• Monitor Growth</span>
          </div>
          <button
            className="card-button"
            onClick={() => {
              navigate("/investor/signup");
            }}
          >
            Join as Investor
          </button>
        </div>

        <div className="selection-card freelancer-card">
          <div className="card-icon">👨‍💻</div>
          <h2>Freelancer</h2>
          <p>
            Join exciting projects, showcase your skills, and work on
            cutting-edge technologies.
          </p>
          <div className="card-features">
            <span>• Find Projects</span>
            <span>• Apply for Teams</span>
            <span>• Showcase Skills</span>
            <span>• Build Portfolio</span>
          </div>
          <button
            className="card-button"
            onClick={() => {
              navigate("/freelancer/signup");
            }}
          >
            Join as Freelancer
          </button>
        </div>
      </div>
    </div>
  );
};

export default Selection;
