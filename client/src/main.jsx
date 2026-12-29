import React, { useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { SocketProvider } from "./context/SocketContext";
import { SubscriptionProvider } from "./context/SubscriptionContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
const TutorSearch = React.lazy(() => import("./pages/TutorSearch"));
const TutorProfile = React.lazy(() => import("./pages/TutorProfile"));
const Subjects = React.lazy(() => import("./pages/Subjects"));
const HowItWorks = React.lazy(() => import("./pages/HowItWorks"));
const Dashboard = React.lazy(() => import("./pages/Dashboard"));
const Account = React.lazy(() => import("./pages/Account"));
const Plans = React.lazy(() => import("./pages/Plans"));
const Admin = React.lazy(() => import("./pages/Admin"));
const Messages = React.lazy(() => import("./pages/Messages"));
import "leaflet/dist/leaflet.css";
import "./style.css";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

function App() {
  const { user, account } = useAuth();
  const location = useLocation();
  if (account && !user && location.pathname !== "/login")
    return <Navigate to="/login" replace />;
  const protect = (page) =>
    user ? (
      page
    ) : (
      <Navigate to="/login" state={{ from: location.pathname }} replace />
    );
  const isHome = location.pathname === "/";
  const isDashboard = location.pathname === "/dashboard";
  const isMessages = location.pathname.startsWith("/messages");
  return (
    <div className="app-shell">
      <ScrollToTop />
      <Navbar />
      <main
        className={
          isHome
            ? "main-home"
            : isDashboard
              ? "main-page main-dashboard"
              : isMessages
                ? "main-page main-messages"
                : "main-page"
        }
        key={location.pathname}
      >
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/tutors" element={<TutorSearch />} />
          <Route path="/tutors/:id" element={<TutorProfile />} />
          <Route path="/subjects" element={<Subjects />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/plans" element={<Plans />} />
          <Route path="/profile" element={protect(<TutorProfile edit />)} />
          <Route path="/account" element={protect(<Account />)} />
          <Route path="/admin" element={protect(<Admin />)} />
          <Route path="/dashboard" element={protect(<Dashboard />)} />
          <Route path="/messages/:room?" element={protect(<Messages />)} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
      {isHome && <Footer />}
    </div>
  );
}
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <AuthProvider>
      <SubscriptionProvider>
        <SocketProvider>
          <React.Suspense
            fallback={
              <main className="page-loading">
                <div className="spinner" aria-hidden="true" />
                <span>Loading…</span>
              </main>
            }
          >
            <App />
          </React.Suspense>
        </SocketProvider>
      </SubscriptionProvider>
    </AuthProvider>
  </BrowserRouter>,
);
