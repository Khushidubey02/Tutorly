import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import {
  MapPin,
  Star,
  MessageCircle,
  BadgeCheck,
  Heart,
  Phone,
  Lock,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSubscription } from "../context/SubscriptionContext";
import api from "../services/api";
export const modes = {
  online: "Online",
  offline: "In person",
  both: "Online & in person",
};
export default function TutorCard({ t, full = false }) {
  const { user, refreshUser } = useAuth();
  const { canSeePhone } = useSubscription();
  const go = useNavigate();
  const [error, set] = useState("");
  const path = "/tutors/" + t._id;
  const saved = Boolean(user?.favorites?.includes(t._id));
  async function chat() {
    if (!user) return go("/login", { state: { from: path } });
    try {
      const room = await api.post("/chat", { tutorId: t.userId._id });
      go("/messages/" + room._id);
    } catch (e) {
      set(e.message);
    }
  }
  return (
    <article className={"panel stack card tutor-card " + t.mode}>
      <div className="row">
        <span className="badge">{modes[t.mode]}</span>
        <span className="rating-pill">
          <Star size={14} color="#c98008" fill="#ffcb55" />
          {t.reviewCount
            ? t.rating.toFixed(1) + " (" + t.reviewCount + ")"
            : "New"}
        </span>
      </div>
      <div className="flex gap-3 items-center">
        {t.userId.avatar ? (
          <img
            className="avatar object-cover"
            referrerPolicy="no-referrer"
            alt=""
            src={t.userId.avatar}
          />
        ) : (
          <span className="avatar">
            {t.userId.name
              .split(" ")
              .slice(0, 2)
              .map((n) => n[0])}
          </span>
        )}
        <div className="min-w-0">
          <h2>
            <Link to={path}>{t.userId.name}</Link>
          </h2>
          <small>
            <MapPin size={13} />
            <span>{t.city}</span>
            {t.userId.verified && (
              <span className="verified-tag">
                <BadgeCheck size={14} /> Verified
              </span>
            )}
          </small>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {t.subjects.map((s) => (
          <span className="chip" key={s}>
            {s}
          </span>
        ))}
      </div>
      <p className={full ? "" : "line-clamp-2"}>{t.bio}</p>
      <div className="tutor-phone-row">
        <Phone size={13} aria-hidden="true" />
        {canSeePhone ? (
          <span>{t.userId.phone || "Available on request"}</span>
        ) : (
          <Link to="/plans" className="locked-feature-link">
            <span>+91 ••••• •••••</span>
            <span className="lock-pill">
              <Lock size={11} /> Unlock
            </span>
          </Link>
        )}
      </div>
      <div className="row mt-auto pt-3 border-t border-black/10">
        <strong className="rate-tag">
          ₹{t.hourlyRate} <span>/ hr</span>
        </strong>
        {!full && (
          <Link className="profile-link" to={path}>
            View profile →
          </Link>
        )}
      </div>
      <div className="tutor-actions">
        {user?.role !== "tutor" && (
          <button onClick={chat}>
            <MessageCircle size={16} />
            Message &amp; Negotiate
          </button>
        )}
        {user?.role === "student" && (
          <button
            className="light save-tutor-btn"
            aria-label={saved ? "Remove saved tutor" : "Save tutor"}
            title={saved ? "Saved · Remove" : "Save tutor"}
            onClick={async () => {
              try {
                await api.put("/account/favorites/" + t._id, {
                  saved: !saved,
                });
                await refreshUser();
              } catch (e) {
                set(e.message);
              }
            }}
          >
            <Heart
              size={16}
              fill={saved ? "currentColor" : "none"}
              aria-hidden="true"
            />
            <span>{saved ? "Saved" : "Save tutor"}</span>
          </button>
        )}
      </div>
      {full && t.reviews?.length > 0 && (
        <section className="reviews-block">
          <h3>Student reviews</h3>
          {t.reviews.map((r, i) => (
            <div className="review-item" key={i}>
              <span className="review-stars">★ {r.stars}/5</span>
              <p>{r.text}</p>
            </div>
          ))}
        </section>
      )}
      {error && <p role="alert">{error}</p>}
    </article>
  );
}
