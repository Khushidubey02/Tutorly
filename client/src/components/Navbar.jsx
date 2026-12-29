import { useState, useEffect, useCallback } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { GraduationCap, Menu, X, Moon, Sun, MessageCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import api from "../services/api";
import DemoLogin from "./DemoLogin";

function getSectionLabel(pathname, search) {
  if (pathname === "/tutors") return "Find a tutor";
  if (pathname.startsWith("/tutors/")) return "Tutor profile";
  if (pathname === "/subjects") return "Explore subjects";
  if (pathname === "/how-it-works") return "How it works";
  if (pathname === "/plans") return "Plans & Concierge";
  if (pathname === "/dashboard") return "Dashboard";
  if (pathname.startsWith("/messages")) return "Messages";
  if (pathname === "/account") return "My account";
  if (pathname === "/profile") return "Teaching profile";
  if (pathname === "/admin") return "Admin";
  if (pathname === "/login")
    return search.includes("signup") ? "Create account" : "Sign in";
  return "";
}

export default function Navbar() {
  const { user, account, logout } = useAuth();
  const socket = useSocket();
  const [menuOpen, setMenuOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [dark, setDark] = useState(
    () => localStorage.getItem("tutorly-theme") === "dark",
  );
  const { pathname, search } = useLocation();
  const sectionLabel = getSectionLabel(pathname, search);
  const seenKey = user ? `tutorly-msg-seen-${user._id}` : "";

  useEffect(() => {
    document.documentElement.setAttribute(
      "data-theme",
      dark ? "dark" : "light",
    );
    localStorage.setItem("tutorly-theme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Real-time unread notification counter across every panel
  const refreshUnread = useCallback(() => {
    if (!user || !seenKey) {
      setUnread(0);
      return;
    }
    if (pathname.startsWith("/messages")) {
      localStorage.setItem(seenKey, String(Date.now()));
      setUnread(0);
      return;
    }
    const lastSeen = Number(localStorage.getItem(seenKey) || 0);
    api
      .get("/chat")
      .then((rooms) => {
        if (!Array.isArray(rooms)) return;
        const count = rooms.filter((r) => {
          const ts = Date.parse(r.updatedAt || r.lastMessageAt || 0);
          return ts > lastSeen && Boolean(r.lastMessage);
        }).length;
        setUnread(count);
      })
      .catch(() => {});
  }, [user, seenKey, pathname]);

  useEffect(() => {
    refreshUnread();
  }, [refreshUnread]);

  useEffect(() => {
    if (!socket || !user) return;
    const onLive = () => {
      if (pathname.startsWith("/messages")) {
        localStorage.setItem(seenKey, String(Date.now()));
        setUnread(0);
      } else {
        setUnread((n) => n + 1);
        refreshUnread();
      }
    };
    socket.on("refresh", refreshUnread);
    socket.on("message", onLive);
    socket.on("notice", refreshUnread);
    return () => {
      socket.off("refresh", refreshUnread);
      socket.off("message", onLive);
      socket.off("notice", refreshUnread);
    };
  }, [socket, user, pathname, seenKey, refreshUnread]);

  return (
    <header className="site-header">
      <nav aria-label="Primary navigation">
        <Link className="brand" to="/">
          <span className="brand-mark" aria-hidden="true">
            <GraduationCap size={22} />
          </span>
          <span className="brand-text">
            <span className="brand-name">Tutorly</span>
            {sectionLabel && (
              <span className="brand-section">{sectionLabel}</span>
            )}
          </span>
        </Link>

        <div className="nav-right-icons">
          {user && (
            <Link
              to="/messages"
              className="nav-msg-icon"
              aria-label={`Messages${unread > 0 ? `, ${unread} unread` : ""}`}
              title="Messages"
            >
              <MessageCircle size={20} />
              {unread > 0 && (
                <span className="nav-badge" aria-hidden="true">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </Link>
          )}
          <button
            type="button"
            className="theme-toggle"
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            title={dark ? "Light mode" : "Dark mode"}
            onClick={() => setDark((d) => !d)}
          >
            {dark ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          <button
            type="button"
            className="nav-toggle"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>

        <div className={"nav-links" + (menuOpen ? " open" : "")}>
          {user && <NavLink to="/dashboard">Dashboard</NavLink>}
          <NavLink to="/tutors">Find tutors</NavLink>
          <NavLink to="/subjects">Subjects</NavLink>
          <NavLink to="/how-it-works">How it works</NavLink>
          <NavLink to="/plans">Plans</NavLink>
          {user && (
            <>
              <NavLink to="/account">Account</NavLink>
              {user.admin && <NavLink to="/admin">Admin</NavLink>}
              {user.role === "tutor" && (
                <NavLink to="/profile">My profile</NavLink>
              )}
            </>
          )}
          <div className="nav-actions">
            {account ? (
              <button className="light" onClick={logout}>
                Sign out
              </button>
            ) : (
              <>
                <DemoLogin />
                <Link className="nav-login-link" to="/login">
                  Log in
                </Link>
                <Link className="btn" to="/login?signup=1">
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}
