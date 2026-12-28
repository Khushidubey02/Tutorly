import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { MapPin, Star, MessageCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
export const modes = {
  online: "Online",
  offline: "In person",
  both: "Online & in person",
};
export default function TutorCard({ t, full = false }) {
  const { user, refreshUser } = useAuth();
  const go = useNavigate();
  const [error, set] = useState("");
  const path = "/tutors/" + t._id;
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
    <article className={"panel stack card " + t.mode}>
      <div className="row">
        <span className="badge">{modes[t.mode]}</span>
        <span className="inline-flex gap-1 items-center">
          <Star size={16} color="#d68d12" fill="#ffcb55" />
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
        <div>
          <h2>
            <Link to={path}>{t.userId.name}</Link>
          </h2>
          <small>
            <MapPin size={14} />
            {t.city} {t.userId.verified && " · Verified"}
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
      <div className="row mt-auto pt-3 border-t border-black/10">
        <strong>₹{t.hourlyRate} / hr</strong>
        {!full && <Link to={path}>View profile →</Link>}
      </div>
      {user?.role !== "tutor" && (
        <button onClick={chat}>
          <MessageCircle size={17} />
          Message &amp; Negotiate
        </button>
      )}
      {user?.role === "student" && (
        <button
          className="light"
          onClick={async () => {
            try {
              await api.put("/account/favorites/" + t._id, {
                saved: !user.favorites?.includes(t._id),
              });
              await refreshUser();
            } catch (e) {
              set(e.message);
            }
          }}
        >
          {user.favorites?.includes(t._id)
            ? "♥ Saved · Remove"
            : "♡ Save tutor"}
        </button>
      )}
      {full && t.reviews?.length > 0 && (
        <section>
          <h3>Student reviews</h3>
          {t.reviews.map((r, i) => (
            <p className="mt-3" key={i}>
              ★ {r.stars}/5 · {r.text}
            </p>
          ))}
        </section>
      )}
      {error && <p role="alert">{error}</p>}
    </article>
  );
}
