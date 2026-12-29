import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useSubscription } from "../context/SubscriptionContext";
import TutorCard from "../components/TutorCard";
import { Modal } from "../components/LocationPickerModal";
import api from "../services/api";
import { Link } from "react-router-dom";
import {
  Mail,
  ShieldCheck,
  Star,
  User,
  GraduationCap,
  Sliders,
  Lock,
  LogOut,
  Trash2,
  Smartphone,
  Bell,
  Globe,
  Moon,
  Sun,
} from "lucide-react";

async function thumbnail(file) {
  if (
    file.size > 5 * 1024 * 1024 ||
    !["image/png", "image/jpeg", "image/webp"].includes(file.type)
  )
    throw Error("Select a JPEG, PNG or WebP up to 5 MB.");
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 180;
  const size = Math.min(image.width, image.height);
  canvas
    .getContext("2d")
    .drawImage(
      image,
      (image.width - size) / 2,
      (image.height - size) / 2,
      size,
      size,
      0,
      0,
      180,
      180,
    );
  image.close();
  return canvas.toDataURL("image/jpeg", 0.72);
}

export default function Account() {
  const { user, refreshUser, logout } = useAuth();
  const { plan } = useSubscription();
  const [avatar, set] = useState(),
    [saved, list] = useState([]),
    [status, say] = useState(""),
    [secStatus, setSecStatus] = useState(""),
    [busy, wait] = useState(false),
    [showDevices, setShowDevices] = useState(false),
    [delModal, setDelModal] = useState(false),
    [otpSent, setOtpSent] = useState(""),
    [otpInput, setOtpInput] = useState(""),
    [otpErr, setOtpErr] = useState("");

  const prefKey = `tutorly-prefs-${user._id}`;
  const acadKey = `tutorly-acad-${user._id}`;
  const [academic, setAcademic] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem(acadKey) ||
          '{"grade":"","institution":"","interests":""}',
      );
    } catch {
      return { grade: "", institution: "", interests: "" };
    }
  });
  const [prefs, setPrefs] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem(prefKey) ||
          '{"language":"English","notifications":true}',
      );
    } catch {
      return { language: "English", notifications: true };
    }
  });
  const [isDark, setIsDark] = useState(
    () => document.documentElement.getAttribute("data-theme") === "dark",
  );

  useEffect(() => {
    let live = true;
    api
      .get("/account/favorites")
      .then((data) => live && list(data))
      .catch((e) => say(e.message));
    return () => {
      live = false;
    };
  }, [user]);

  async function save(e) {
    e.preventDefault();
    wait(true);
    try {
      const data = Object.fromEntries(new FormData(e.currentTarget));
      await api.patch("/account", { ...data, avatar });
      await refreshUser();
      say("Personal details saved.");
    } catch (err) {
      say(err.message);
    } finally {
      wait(false);
    }
  }

  function saveAcademic(e) {
    e.preventDefault();
    localStorage.setItem(acadKey, JSON.stringify(academic));
    say("Academic profile saved.");
  }

  function updatePrefs(patch) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    localStorage.setItem(prefKey, JSON.stringify(next));
  }

  function toggleTheme() {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.setAttribute(
      "data-theme",
      next ? "dark" : "light",
    );
    localStorage.setItem("tutorly-theme", next ? "dark" : "light");
  }

  const planLabel =
    plan === "premium"
      ? "Concierge Plan"
      : plan === "plus"
        ? "Plus Plan"
        : "Standard Plan";
  const initials = (user.name || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("");

  return (
    <div className="stack account-page">
      {/* Overview header */}
      <div className="profile-overview panel">
        <div className="flex items-center gap-3 min-w-0">
          {avatar || user.avatar ? (
            <img
              className="avatar object-cover"
              alt="Profile"
              src={avatar || user.avatar}
            />
          ) : (
            <span className="avatar">{initials}</span>
          )}
          <div className="min-w-0">
            <h2 className="truncate">{user.name}</h2>
            <small>
              <Mail size={13} /> {user.email}
            </small>
            <small className="account-subtitle">
              {user.role === "tutor" ? "Tutor" : "Student"} · {planLabel}
            </small>
          </div>
        </div>
        <div className="profile-pills">
          <span className="badge">
            <User size={13} /> {user.role}
          </span>
          <span className="rating-pill">
            <Star size={13} color="#c98008" fill="#ffcb55" />
            {user.rating ? Number(user.rating).toFixed(1) : "5.0"} Rating
          </span>
          {user.verified && (
            <span className="chip">
              <ShieldCheck size={13} /> Verified
            </span>
          )}
        </div>
      </div>

      <div className="account-sections-grid">
        {/* 1. Personal details */}
        <form className="panel stack" onSubmit={save}>
          <h3 className="acct-sec-title">
            <User size={16} /> Personal details
          </h3>
          <label>
            Profile photo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={async (e) => {
                const file = e.target.files[0];
                if (!file) return;
                wait(true);
                try {
                  set(await thumbnail(file));
                  say("Save to apply this photo.");
                } catch (err) {
                  say(err.message);
                } finally {
                  wait(false);
                }
              }}
            />
          </label>
          <label>
            Display name
            <input
              required
              name="name"
              minLength={2}
              maxLength={80}
              defaultValue={user.name}
            />
          </label>
          <label>
            Email address
            <input type="email" value={user.email || ""} disabled readOnly />
          </label>
          <label>
            Phone number
            <input
              type="tel"
              maxLength={24}
              name="phone"
              placeholder="+91 98765 43210"
              defaultValue={user.phone}
            />
          </label>
          <button disabled={busy}>Save personal details</button>
          {status && <p role="status">{status}</p>}
        </form>

        {/* 2. Academic / Teaching profile */}
        <form className="panel stack" onSubmit={saveAcademic}>
          <h3 className="acct-sec-title">
            <GraduationCap size={16} />{" "}
            {user.role === "tutor" ? "Teaching & academic" : "Academic profile"}
          </h3>
          <label>
            {user.role === "tutor" ? "Highest qualification" : "Class / Grade"}
            <input
              value={academic.grade}
              onChange={(e) =>
                setAcademic({ ...academic, grade: e.target.value })
              }
              placeholder={
                user.role === "tutor"
                  ? "e.g. M.Sc. Mathematics"
                  : "e.g. Class 10 / B.Tech"
              }
            />
          </label>
          <label>
            Institution
            <input
              value={academic.institution}
              onChange={(e) =>
                setAcademic({ ...academic, institution: e.target.value })
              }
              placeholder="School / College name"
            />
          </label>
          <label>
            {user.role === "tutor"
              ? "Teaching focus"
              : "Learning interests"}
            <input
              value={academic.interests}
              onChange={(e) =>
                setAcademic({ ...academic, interests: e.target.value })
              }
              placeholder="e.g. Mathematics, Python, Physics"
            />
          </label>
          <button type="submit" className="light">
            Save academic profile
          </button>
          {user.role === "tutor" && (
            <Link to="/profile" className="btn">
              Edit subjects, rates &amp; availability →
            </Link>
          )}
        </form>

        {/* 3. Preferences */}
        <section className="panel stack">
          <h3 className="acct-sec-title">
            <Sliders size={16} /> Preferences
          </h3>
          <label>
            <span className="inline-flex items-center gap-1">
              <Globe size={13} /> Language
            </span>
            <select
              value={prefs.language}
              onChange={(e) => updatePrefs({ language: e.target.value })}
            >
              <option>English</option>
              <option>Hindi</option>
              <option>Tamil</option>
              <option>Telugu</option>
              <option>Bengali</option>
            </select>
          </label>
          <div className="pref-row">
            <span className="inline-flex items-center gap-2">
              <Bell size={15} /> Notifications
            </span>
            <button
              type="button"
              className={prefs.notifications ? "btn-sm-on" : "light"}
              onClick={() =>
                updatePrefs({ notifications: !prefs.notifications })
              }
            >
              {prefs.notifications ? "Enabled" : "Muted"}
            </button>
          </div>
          <div className="pref-row">
            <span className="inline-flex items-center gap-2">
              {isDark ? <Moon size={15} /> : <Sun size={15} />} Appearance
            </span>
            <button type="button" className="light" onClick={toggleTheme}>
              {isDark ? "Dark mode" : "Light mode"}
            </button>
          </div>
        </section>

        {/* 4. Security & privacy */}
        <section className="panel stack">
          <h3 className="acct-sec-title">
            <Lock size={16} /> Security &amp; privacy
          </h3>
          <button
            type="button"
            className="light acct-row-btn"
            onClick={() =>
              setSecStatus(
                "Password reset link option is available on the Sign in page.",
              )
            }
          >
            <Lock size={15} /> Change password
          </button>
          <button
            type="button"
            className="light acct-row-btn"
            onClick={() => setShowDevices((v) => !v)}
          >
            <Smartphone size={15} /> Manage devices
          </button>
          {showDevices && (
            <div className="device-box">
              <strong>Current browser session</strong>
              <small>Active now · Local preview</small>
            </div>
          )}
          <button
            type="button"
            className="light acct-row-btn acct-danger"
            onClick={() => {
              setOtpSent("");
              setOtpInput("");
              setOtpErr("");
              setDelModal(true);
            }}
          >
            <Trash2 size={15} /> Delete account
          </button>
          {secStatus && <small role="status">{secStatus}</small>}
          <button
            type="button"
            className="acct-row-btn acct-logout"
            onClick={logout}
          >
            <LogOut size={15} /> Log out
          </button>
        </section>
      </div>

      {delModal && (
        <Modal title="Delete account verification" close={() => setDelModal(false)}>
          <div className="stack">
            <p>
              To protect your account, verify with a 6-digit OTP sent to{" "}
              <strong>{user.email}</strong>.
            </p>
            {!otpSent ? (
              <button
                type="button"
                onClick={() => {
                  const code = String(Math.floor(100000 + Math.random() * 900000));
                  setOtpSent(code);
                  setOtpErr("");
                }}
              >
                Send OTP to email
              </button>
            ) : (
              <form
                className="stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (otpInput.trim() !== otpSent) {
                    setOtpErr("Invalid OTP. Please check the 6-digit code.");
                    return;
                  }
                  setDelModal(false);
                  setSecStatus(
                    "OTP verified. Account deletion request submitted (demo accounts are preserved).",
                  );
                }}
              >
                <small className="otp-preview-note" role="status">
                  OTP sent to {user.email}. Preview code: <strong>{otpSent}</strong>
                </small>
                <label>
                  Enter 6-digit OTP
                  <input
                    required
                    inputMode="numeric"
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => {
                      setOtpInput(e.target.value.replace(/\D/g, ""));
                      setOtpErr("");
                    }}
                    placeholder="••••••"
                  />
                </label>
                {otpErr && <p role="alert">{otpErr}</p>}
                <div className="row gap-2">
                  <button type="submit" className="acct-danger-solid">
                    Verify &amp; delete
                  </button>
                  <button
                    type="button"
                    className="light"
                    onClick={() => {
                      const code = String(
                        Math.floor(100000 + Math.random() * 900000),
                      );
                      setOtpSent(code);
                      setOtpInput("");
                      setOtpErr("");
                    }}
                  >
                    Resend OTP
                  </button>
                </div>
              </form>
            )}
          </div>
        </Modal>
      )}

      {/* Ratings summary */}
      <section className="panel stack">
        <div className="row">
          <h3 className="acct-sec-title">
            <Star size={16} color="#c98008" fill="#ffcb55" />{" "}
            {user.role === "tutor"
              ? "Student ratings & feedback"
              : "Your tutor ratings"}
          </h3>
          <span className="rating-pill">
            {user.rating ? Number(user.rating).toFixed(1) : "5.0"} ★
          </span>
        </div>
        <p>
          {user.role === "tutor"
            ? "Ratings left by students after completed lessons appear on your public profile."
            : "After each completed lesson, you can rate your tutor and tutors can review your participation."}
        </p>
      </section>

      {user.role === "student" && (
        <section className="stack">
          <div className="row">
            <h2>Saved tutors ({saved.length})</h2>
            <Link to="/tutors">Explore tutors →</Link>
          </div>
          {!saved.length && (
            <div className="panel empty-state">
              <p>Use “Save tutor” to keep your shortlist here.</p>
            </div>
          )}
          <div className="grid lg:grid-cols-2 gap-4">
            {saved.map((t) => (
              <TutorCard t={t} key={t._id} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
