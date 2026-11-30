import "./App.css";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import LandingPage from "./components/landing_page/landing";
import FreelancerSignup from "./components/signup/freelancer/freelancer_signup";
import FreelancerSignin from "./components/signin/freelancer/freelancer_signin";
import InvestorSignup from "./components/signup/investor/investor_signup";
import InvestorSignin from "./components/signin/investor/investor_signin";
import InovatorSignup from "./components/signup/inovator/inovator_signup";
import InovatorSignin from "./components/signin/inovator/inovator_signin";
import FreelancerDashboard from "./components/dashboard/FreelancerSocialDashboard";
import InvestorDashboard from "./components/dashboard/InvestorSocialDashboard";
import InnovatorDashboard from "./components/dashboard/InnovatorSocialDashboard";
import AuthPortal from "./components/auth/AuthPortal";

function App() {
  return (
    <>
      <Router>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/selection" element={<AuthPortal />} />
          <Route path="/continue_as" element={<AuthPortal />} />
          <Route path="/freelancer/signup" element={<FreelancerSignup />} />
          <Route path="/freelancer_signin" element={<FreelancerSignin />} />
          <Route path="/freelancer/signin" element={<FreelancerSignin />} />
          <Route path="/investor/signup" element={<InvestorSignup />} />
          <Route path="/investor_signin" element={<InvestorSignin />} />
          <Route path="/investor/signin" element={<InvestorSignin />} />
          <Route path="/inovator/signup" element={<InovatorSignup />} />
          <Route path="/inovator_signup" element={<InovatorSignup />} />
          <Route path="/inovator_signin" element={<InovatorSignin />} />
          <Route path="/inovator/signin" element={<InovatorSignin />} />
          <Route path="/freelancer/dashboard" element={<FreelancerDashboard />} />
          <Route path="/investor/dashboard" element={<InvestorDashboard />} />
          <Route path="/inovator/dashboard" element={<InnovatorDashboard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </>
  );
}

export default App;
