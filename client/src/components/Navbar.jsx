import { Link, NavLink } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import DemoLogin from "./DemoLogin";
export default function Navbar() {
  const { user, account, logout } = useAuth();
  return (
    <header>
      <nav>
        <Link className="brand" to="/">
          <GraduationCap size={34} />
          Tutorly
        </Link>
        <NavLink to="/tutors">Find tutors</NavLink>
        {user && (
          <>
            <NavLink to="/dashboard">Dashboard</NavLink>
            <NavLink to="/messages">Messages</NavLink>
            <NavLink to="/account">Account</NavLink>
            {user.admin && <NavLink to="/admin">Admin</NavLink>}
            {user.role === "tutor" && (
              <NavLink to="/profile">My profile</NavLink>
            )}
          </>
        )}
        {account ? (
          <button className="light" onClick={logout}>
            Sign out
          </button>
        ) : (
          <>
            <DemoLogin />
            <Link to="/login">Log in</Link>
            <Link className="btn" to="/login?signup=1">
              Get started
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
