import { sendPasswordResetEmail } from "firebase/auth";
import { useEffect, useState } from "react";
import { Navigate, useLocation, Link } from "react-router-dom";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
} from "firebase/auth";
import { Mail, Lock, Eye, EyeOff, AlertTriangle, X } from "lucide-react";
import { auth } from "../services/api";
import { useAuth } from "../context/AuthContext";
import DemoLogin from "../components/DemoLogin";
import LoginScene3D from "../components/LoginScene3D";

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function getMissingPasswordRules(pw) {
  const missing = [];
  if (pw.length < 8) missing.push("At least 8 characters");
  if (!/[A-Z]/.test(pw)) missing.push("1 uppercase letter (A-Z)");
  if (!/[a-z]/.test(pw)) missing.push("1 lowercase letter (a-z)");
  if (!/[0-9]/.test(pw)) missing.push("1 number (0-9)");
  if (!/[^A-Za-z0-9]/.test(pw)) missing.push("1 special character (!@#$%^&*)");
  return missing;
}

export default function Login() {
  const { user, account, register, demoEnabled } = useAuth();
  const { search, state } = useLocation();
  const signup = search.includes("signup");
  const [error, set] = useState("");
  const [busy, wait] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [hasInput, setHasInput] = useState(false);
  const [buzzKey, setBuzzKey] = useState(0);
  const [isBuzzing, setIsBuzzing] = useState(false);
  const [pwToast, setPwToast] = useState(null);
  const [chosenRole, setChosenRole] = useState(
    () => sessionStorage.getItem("pendingRole") || "student",
  );

  useEffect(() => {
    if (!pwToast) return;
    const t = setTimeout(() => setPwToast(null), 4800);
    return () => clearTimeout(t);
  }, [pwToast]);

  if (user)
    return (
      <Navigate
        replace
        to={
          user.role === "tutor" && sessionStorage.getItem("newTutor")
            ? "/profile"
            : state?.from || "/dashboard"
        }
      />
    );

  function triggerPasswordBuzz(missing) {
    setBuzzKey((k) => k + 1);
    setIsBuzzing(true);
    setPwToast(missing);
    setTimeout(() => setIsBuzzing(false), 520);
  }

  async function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const isGoogle = e.nativeEvent.submitter?.value === "google";

    if (!account && !isGoogle) {
      const missing = getMissingPasswordRules(data.password || "");
      if (missing.length > 0) {
        triggerPasswordBuzz(missing);
        return;
      }
    }

    wait(true);
    set("");
    setPwToast(null);
    try {
      if (account) {
        const finalRole = data.role || chosenRole;
        sessionStorage.removeItem("pendingRole");
        if (finalRole === "tutor") sessionStorage.setItem("newTutor", "1");
        await register({ ...data, role: finalRole });
      } else if (isGoogle) {
        if (signup) sessionStorage.setItem("pendingRole", chosenRole);
        await signInWithPopup(auth, new GoogleAuthProvider());
      } else {
        if (signup) sessionStorage.setItem("pendingRole", chosenRole);
        await (
          signup ? createUserWithEmailAndPassword : signInWithEmailAndPassword
        )(auth, data.email, data.password);
      }
    } catch (err) {
      set(err.message);
    } finally {
      wait(false);
    }
  }

  return (
    <>
      {pwToast && (
        <div className="pw-toast" role="alert" aria-live="assertive">
          <div className="pw-toast-head">
            <span className="pw-toast-title">
              <AlertTriangle size={15} /> Password missing:
            </span>
            <button
              type="button"
              className="pw-toast-close"
              aria-label="Dismiss password message"
              onClick={() => setPwToast(null)}
            >
              <X size={14} />
            </button>
          </div>
          <ul>
            {pwToast.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="auth-shell">
        <section className="auth-showcase" aria-label="Tutorly preview">
          <div className="auth-3d-wrap">
            <LoginScene3D lampOn={hasInput} />
          </div>
          <div className="auth-showcase-caption">
            <h2>Better learning starts with one conversation.</h2>
          </div>
        </section>

        <form
          className="auth-form-panel stack"
          onSubmit={submit}
          onInput={(e) => {
            const fd = new FormData(e.currentTarget);
            const em = String(fd.get("email") || "").trim();
            const pw = String(fd.get("password") || "");
            setHasInput(Boolean(em || pw));
          }}
          noValidate
        >
          <div className="auth-heading">
            <span className="eyebrow">
              {account ? "FINISH SETUP" : signup ? "JOIN TUTORLY" : "SIGN IN"}
            </span>
            <h1>
              {account
                ? "Choose your role"
                : signup
                  ? "Create an account"
                  : "Welcome back"}
            </h1>
          </div>

          <div className="demo-row">
            <DemoLogin />
            <DemoLogin tutor />
          </div>

          <div className="auth-divider">
            <span>or continue with email</span>
          </div>

          {!auth && !import.meta.env.DEV && !demoEnabled && (
            <p role="alert">
              Account sign-in is unavailable. Contact the site administrator.
            </p>
          )}
          {account ? (
            <>
              <label>
                Your name
                <input
                  required
                  minLength="2"
                  name="name"
                  defaultValue={account.displayName}
                />
              </label>
              <label>
                I want to
                <select
                  name="role"
                  value={chosenRole}
                  onChange={(e) => setChosenRole(e.target.value)}
                >
                  <option value="student">Student · Find a tutor</option>
                  <option value="tutor">Tutor · Teach students</option>
                </select>
              </label>
            </>
          ) : (
            <>
              {signup && (
                <label>
                  Account role
                  <select
                    name="role"
                    value={chosenRole}
                    onChange={(e) => setChosenRole(e.target.value)}
                  >
                    <option value="student">Student · Find a tutor</option>
                    <option value="tutor">Tutor · Teach students</option>
                  </select>
                </label>
              )}
              <label>
                Email
                <div className="input-icon-wrap">
                  <Mail size={16} aria-hidden="true" />
                  <input
                    type="email"
                    name="email"
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </label>
              <label>
                Password
                <div
                  key={buzzKey}
                  className={
                    "input-icon-wrap pw-wrap" + (isBuzzing ? " buzz" : "")
                  }
                >
                  <Lock size={16} aria-hidden="true" />
                  <input
                    type={showPw ? "text" : "password"}
                    name="password"
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    className="pw-toggle"
                    aria-label={showPw ? "Hide password" : "Show password"}
                    onClick={() => setShowPw((v) => !v)}
                  >
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>
            </>
          )}
          <button className="auth-submit" disabled={busy || !auth}>
            {account ? "Continue" : signup ? "Sign up" : "Log in"}
          </button>
          {!account && (
            <button
              disabled={busy || !auth}
              formNoValidate
              value="google"
              className="auth-google"
            >
              <GoogleMark />
              Continue with Google
            </button>
          )}
          <div className="auth-links">
            {!account && (
              <Link state={state} to={signup ? "/login" : "/login?signup=1"}>
                {signup ? "Already registered? Log in" : "Create an account"}
              </Link>
            )}
            {!account && auth && !signup && (
              <button
                type="button"
                className="link"
                onClick={async (e) => {
                  const email = e.currentTarget.form.elements.email;
                  if (!email.reportValidity()) return;
                  try {
                    await sendPasswordResetEmail(auth, email.value.trim());
                    set(
                      "If an account exists, check your inbox for a reset link.",
                    );
                  } catch (err) {
                    set(err.message);
                  }
                }}
              >
                Forgot password?
              </button>
            )}
          </div>
          <p role="alert">{error}</p>
        </form>
      </div>
    </>
  );
}
