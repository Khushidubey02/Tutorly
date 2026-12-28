import React from "react";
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
import Navbar from "./components/Navbar";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
const TutorSearch = React.lazy(() => import("./pages/TutorSearch"));
const TutorProfile = React.lazy(() => import("./pages/TutorProfile"));
const Dashboard = React.lazy(() => import("./pages/Dashboard"));
const Account = React.lazy(() => import("./pages/Account"));
const Admin = React.lazy(() => import("./pages/Admin"));
const Messages = React.lazy(() => import("./pages/Messages"));
import "leaflet/dist/leaflet.css";
import "./style.css";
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
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/tutors" element={<TutorSearch />} />
          <Route path="/tutors/:id" element={<TutorProfile />} />
          <Route path="/profile" element={protect(<TutorProfile edit />)} />
          <Route path="/account" element={protect(<Account />)} />
          <Route path="/admin" element={protect(<Admin />)} />
          <Route path="/dashboard" element={protect(<Dashboard />)} />
          <Route path="/messages/:room?" element={protect(<Messages />)} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <AuthProvider>
      <SocketProvider>
        <React.Suspense fallback={<main>Loading…</main>}>
          <App />
        </React.Suspense>
      </SocketProvider>
    </AuthProvider>
  </BrowserRouter>,
);
