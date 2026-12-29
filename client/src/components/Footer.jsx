import { Link } from "react-router-dom";
import { GraduationCap } from "lucide-react";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Link className="brand" to="/">
            <span className="brand-mark" aria-hidden="true">
              <GraduationCap size={20} />
            </span>
            <span className="brand-name">Tutorly</span>
          </Link>
          <p>
            One-to-one tutoring online or nearby. Agree on a price and time
            directly in chat.
          </p>
        </div>
        <div className="footer-links">
          <div>
            <h3>Explore</h3>
            <Link to="/tutors">Find tutors</Link>
            <Link to="/subjects">Subjects</Link>
            <Link to="/how-it-works">How it works</Link>
          </div>
          <div>
            <h3>Account</h3>
            <Link to="/login">Log in</Link>
            <Link to="/login?signup=1">Get started</Link>
            <Link to="/dashboard">Dashboard</Link>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} Tutorly</span>
        <span>Built for calm, transparent 1-on-1 learning</span>
      </div>
    </footer>
  );
}
