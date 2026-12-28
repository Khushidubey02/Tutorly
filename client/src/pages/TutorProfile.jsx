import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import api from "../services/api";
import TutorCard, { modes } from "../components/TutorCard";
import LocationPickerModal, { PinMap } from "../components/LocationPickerModal";
import { useAuth } from "../context/AuthContext";
export default function TutorProfile({ edit = false }) {
  const { id } = useParams(),
    go = useNavigate();
  const { user } = useAuth();
  const [t, set] = useState(null),
    [error, warn] = useState(""),
    [pin, pick] = useState(),
    [open, toggle] = useState(false),
    [mode, choose] = useState("online"),
    [hours, slots] = useState([]);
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
        const c = data?.location?.coordinates;
        pick(c ? { lat: c[1], lng: c[0] } : undefined);
      })
      .catch((e) => live && warn(e.message));
    return () => {
      live = false;
    };
  }, [id, edit]);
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
      <section className="stack max-w-2xl mx-auto">
        <TutorCard t={t} full />
        <div className="panel stack">
          <h2>Availability · IST</h2>
          {hours.length
            ? hours.map((h, i) => (
                <p key={i}>
                  {h.day} {h.startTime} – {h.endTime}
                </p>
              ))
            : "By arrangement"}
          {pin && <PinMap pin={pin} />}
        </div>
      </section>
    );
  if (user.role !== "tutor") return <p>Tutor account required.</p>;
  return (
    <form onSubmit={save} className="panel stack max-w-2xl mx-auto">
      <h1>Teaching profile</h1>
      <label>
        About you
        <textarea required minLength={10} name="bio" defaultValue={t.bio} />
      </label>
      <label>
        Subjects, separated by commas
        <input required name="subjects" defaultValue={t.subjects?.join(", ")} />
      </label>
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
      {mode !== "online" && (
        <>
          <p>Choose a public teaching spot. Anyone can see this pin.</p>
          {pin && <PinMap key={JSON.stringify(pin)} pin={pin} />}
          <button type="button" className="light" onClick={() => toggle(true)}>
            {pin ? "Change" : "Add"} public pin
          </button>
        </>
      )}
      {open && (
        <LocationPickerModal
          initial={pin}
          save={pick}
          close={() => toggle(false)}
        />
      )}
      <h2>Weekly availability (IST)</h2>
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
