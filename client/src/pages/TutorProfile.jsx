import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import {
  MapPin,
  Clock,
  BadgeCheck,
  BookOpen,
  IndianRupee,
  Star,
} from "lucide-react";
import api from "../services/api";
import TutorCard, { modes } from "../components/TutorCard";
import LocationPickerModal, { PinMap } from "../components/LocationPickerModal";
import { useAuth } from "../context/AuthContext";

const suggestedSubjects = [
  "Mathematics",
  "Python",
  "Physics",
  "English",
  "Chemistry",
  "Geography",
  "Economics",
];

export default function TutorProfile({ edit = false }) {
  const { id } = useParams(),
    go = useNavigate();
  const { user } = useAuth();
  const [t, set] = useState(null),
    [error, warn] = useState(""),
    [pin, pick] = useState(),
    [open, toggle] = useState(false),
    [mode, choose] = useState("online"),
    [hours, slots] = useState([]),
    [subjectsText, setSubjectsText] = useState("");

  useEffect(() => {
    let live = true;
    set(null);
    warn("");
    api
      .get("/tutors/" + (edit ? "me" : id))
      .then((data) => {
        if (!live) return;
        set(data || {});
        slots(data?.availability || []);
        choose(data?.mode || "online");
        setSubjectsText(data?.subjects?.join(", ") || "");
        const c = data?.location?.coordinates;
        pick(c ? { lat: c[1], lng: c[0] } : undefined);
      })
      .catch((e) => live && warn(e.message));
    return () => {
      live = false;
    };
  }, [id, edit]);

  function addSuggestedSubject(name) {
    const current = subjectsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!current.some((s) => s.toLowerCase() === name.toLowerCase())) {
      setSubjectsText([...current, name].join(", "));
    }
  }

  async function save(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    data.subjects = [
      ...new Set(
        data.subjects
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    ];
    data.hourlyRate = Number(data.hourlyRate);
    data.availability = hours;
    if (mode !== "online" && pin)
      data.location = { type: "Point", coordinates: [pin.lng, pin.lat] };
    try {
      await api.put("/tutors/me", data);
      sessionStorage.removeItem("newTutor");
      go("/dashboard");
    } catch (err) {
      warn(err.message);
    }
  }

  if (!t) return <p>{error || "Loading…"}</p>;

  if (!edit)
    return (
      <section className="stack max-w-3xl mx-auto">
        <div className="profile-facts-grid panel">
          <div>
            <span>
              <IndianRupee size={13} /> Rate
            </span>
            <strong>₹{t.hourlyRate} / hr</strong>
          </div>
          <div>
            <span>
              <Star size={13} /> Rating
            </span>
            <strong>
              {t.reviewCount
                ? `${t.rating.toFixed(1)} (${t.reviewCount})`
                : "New"}
            </strong>
          </div>
          <div>
            <span>
              <BookOpen size={13} /> Subjects
            </span>
            <strong>{t.subjects?.length || 0} listed</strong>
          </div>
          <div>
            <span>
              <BadgeCheck size={13} /> Status
            </span>
            <strong>{t.userId?.verified ? "Verified" : "Standard"}</strong>
          </div>
        </div>

        <TutorCard t={t} full />

        <div className="panel stack">
          <div className="row">
            <h2 className="flex items-center gap-2">
              <Clock size={17} /> Availability · IST
            </h2>
            <span className="chip">{hours.length} slots</span>
          </div>
          {hours.length ? (
            <div className="availability-grid">
              {hours.map((h, i) => (
                <div className="slot-pill" key={i}>
                  <strong>{h.day}</strong>
                  <span>
                    {h.startTime} – {h.endTime}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p>By arrangement</p>
          )}
          {pin && (
            <div className="stack gap-2">
              <small>
                <MapPin size={13} /> Public teaching spot
              </small>
              <PinMap pin={pin} />
            </div>
          )}
        </div>
      </section>
    );

  if (user.role !== "tutor") return <p>Tutor account required.</p>;

  return (
    <form onSubmit={save} className="panel stack max-w-2xl mx-auto">
      <div className="profile-section-head">
        <h2>About &amp; expertise</h2>
        <span className="chip">{hours.length} weekly slots</span>
      </div>
      <label>
        About you
        <textarea
          required
          minLength={10}
          name="bio"
          placeholder="Share your teaching style, background, and who you help most…"
          defaultValue={t.bio}
        />
      </label>
      <label>
        Subjects, separated by commas
        <input
          required
          name="subjects"
          value={subjectsText}
          onChange={(e) => setSubjectsText(e.target.value)}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        {suggestedSubjects.map((s) => (
          <button
            type="button"
            key={s}
            className="chip-btn"
            onClick={() => addSuggestedSubject(s)}
          >
            + {s}
          </button>
        ))}
      </div>

      <div className="profile-form-row">
        <label>
          Hourly rate (₹)
          <input
            required
            name="hourlyRate"
            type="number"
            min="1"
            defaultValue={t.hourlyRate}
          />
        </label>
        <label>
          City
          <input required name="city" defaultValue={t.city} />
        </label>
        <label>
          Mode
          <select
            name="mode"
            value={mode}
            onChange={(e) => choose(e.target.value)}
          >
            {Object.entries(modes).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
      </div>

      {mode !== "online" && (
        <div className="stack gap-2">
          <p>Choose a public teaching spot. Anyone can see this pin.</p>
          {pin && <PinMap key={JSON.stringify(pin)} pin={pin} />}
          <button type="button" className="light" onClick={() => toggle(true)}>
            {pin ? "Change" : "Add"} public pin
          </button>
        </div>
      )}
      {open && (
        <LocationPickerModal
          initial={pin}
          save={pick}
          close={() => toggle(false)}
        />
      )}

      <div className="profile-section-head">
        <h2>Weekly availability (IST)</h2>
      </div>
      {hours.map((h, i) => (
        <div key={i} className="row flex-wrap">
          {["day", "startTime", "endTime"].map((k) => {
            const props = {
              "aria-label": k,
              value: h[k],
              onChange: (e) =>
                slots(
                  hours.map((a, j) =>
                    j === i ? { ...a, [k]: e.target.value } : a,
                  ),
                ),
            };
            return k === "day" ? (
              <select key={k} {...props}>
                {"Mon Tue Wed Thu Fri Sat Sun".split(" ").map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            ) : (
              <input required key={k} type="time" {...props} />
            );
          })}
          <button
            type="button"
            className="link"
            onClick={() => slots(hours.filter((_, j) => j !== i))}
          >
            Remove
          </button>
        </div>
      ))}
      <button
        type="button"
        className="light"
        onClick={() =>
          slots([
            ...hours,
            { day: "Mon", startTime: "16:00", endTime: "18:00" },
          ])
        }
      >
        + Add hours
      </button>
      <p role="alert">{error}</p>
      <button>Save profile</button>
    </form>
  );
}
