import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function DemoLogin({ tutor = false }) {
  const { demoEnabled, demoLogin, account } = useAuth();
  const [busy, wait] = useState(false);
  const [error, warn] = useState("");
  const go = useNavigate();
  const { state } = useLocation();
  if (!demoEnabled || account) return null;
  async function enter() {
    wait(true);
    try {
      await demoLogin(tutor ? "tutor" : "student");
      go(state?.from || "/dashboard", { replace: true });
    } catch (e) {
      warn(e.message);
      wait(false);
    }
  }
  return (
    <>
      <button type="button" className="light" disabled={busy} onClick={enter}>
        {busy ? "Signing in…" : tutor ? "Try tutor account" : "Demo login"}
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
