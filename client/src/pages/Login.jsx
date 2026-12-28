import { sendPasswordResetEmail } from "firebase/auth";
import { useState } from "react";
import { Navigate, useLocation, Link } from "react-router-dom";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
} from "firebase/auth";
import { auth } from "../services/api";
import { useAuth } from "../context/AuthContext";
import DemoLogin from "../components/DemoLogin";
export default function Login() {
  const { user, account, register, demoEnabled } = useAuth();
  const { search, state } = useLocation();
  const signup = search.includes("signup");
  const [error, set] = useState("");
  const [busy, wait] = useState(false);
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
  async function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    wait(true);
    set("");
    try {
      if (account) {
        if (data.role === "tutor") sessionStorage.setItem("newTutor", "1");
        await register(data);
      } else if (e.nativeEvent.submitter?.value === "google")
        await signInWithPopup(auth, new GoogleAuthProvider());
      else
        await (
          signup ? createUserWithEmailAndPassword : signInWithEmailAndPassword
        )(auth, data.email, data.password);
    } catch (err) {
      set(err.message);
    } finally {
      wait(false);
    }
  }
  return (
    <form className="panel narrow stack" onSubmit={submit}>
      <h1>
        {account
          ? "Choose your role"
          : signup
            ? "Create an account"
            : "Welcome back"}
      </h1>
      <DemoLogin /> <DemoLogin tutor />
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
            <select name="role">
              <option value="student">Find a tutor</option>
              <option value="tutor">Teach students</option>
            </select>
          </label>
        </>
      ) : (
        <>
          <label>
            Email
            <input type="email" name="email" required />
          </label>
          <label>
            Password
            <input type="password" name="password" required minLength="6" />
          </label>
        </>
      )}
      <button disabled={busy || !auth}>
        {account ? "Continue" : signup ? "Sign up" : "Log in"}
      </button>
      {!account && (
        <button
          disabled={busy || !auth}
          formNoValidate
          value="google"
          className="light"
        >
          Continue with Google
        </button>
      )}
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
              set("If an account exists, check your inbox for a reset link.");
            } catch (err) {
              set(err.message);
            }
          }}
        >
          Forgot password?
        </button>
      )}
      <p role="alert">{error}</p>
    </form>
  );
}
