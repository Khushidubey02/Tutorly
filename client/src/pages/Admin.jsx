import { useState, useEffect } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
export default function Admin() {
  const { user } = useAuth();
  const [data, set] = useState(),
    [error, warn] = useState(""),
    [search, filter] = useState("");
  const load = () =>
    api
      .get("/admin")
      .then(set)
      .catch((e) => warn(e.message));
  useEffect(() => {
    if (user.admin) load();
  }, [user]);
  async function run(fn) {
    warn("");
    try {
      await fn();
      await load();
    } catch (e) {
      warn(e.message);
    }
  }
  if (!user.admin) return <p>Administrator access required.</p>;
  if (!data) return <p>{error || "Loading reports…"}</p>;
  return (
    <div className="stack">
      <h1>Administration</h1>
      <section className="stats">
        <div>
          Registered users<b>{data.userCount}</b>
        </div>
        <div>
          Tutor profiles<b>{data.profiles}</b>
        </div>
        {data.totals.map((t) => (
          <div key={t._id}>
            {t._id}
            <b>{t.count}</b>₹{t.paid} test payments
          </div>
        ))}
      </section>
      <p role="alert">{error}</p>
      <h2>Recent accounts</h2>
      <input
        placeholder="Filter by name or email"
        aria-label="Filter accounts"
        onChange={(e) => filter(e.target.value.toLowerCase())}
      />
      {data.users
        .filter((u) => (u.name + " " + u.email).toLowerCase().includes(search))
        .map((u) => {
          const action = (field, label) => (
            <button
              className="light"
              onClick={() =>
                run(() =>
                  api.patch("/admin/users/" + u._id, {
                    field,
                    value: !u[field],
                  }),
                )
              }
            >
              {label}
            </button>
          );
          return (
            <div className="panel row flex-wrap" key={u._id}>
              <div>
                <strong>
                  {u.name} · {u.role}
                </strong>
                <p>{u.email}</p>
              </div>
              {user._id !== u._id && (
                <>
                  {u.role === "tutor" &&
                    action(
                      "verified",
                      u.verified ? "Remove verification" : "Verify tutor",
                    )}
                  {action("suspended", u.suspended ? "Restore" : "Suspend")}
                </>
              )}
            </div>
          );
        })}
      <h2>Recent bookings</h2>
      {data.bookings.map((b) => (
        <div key={b._id} className="panel row flex-wrap">
          <div>
            <b>
              {b.subject} · {b.date} {b.timeSlot} IST
            </b>
            <p>
              {b.studentId?.name} with {b.tutorId?.name} · ₹{b.agreedFee} ·{" "}
              {b.status}
            </p>
          </div>
          {b.status === "confirmed" &&
            Date.parse(b.date + "T" + b.timeSlot + ":00+05:30") >
              Date.now() && (
              <button
                onClick={() =>
                  confirm("Cancel this lesson for both participants?") &&
                  run(() =>
                    api.post("/bookings/" + b._id + "/change", {
                      action: "cancel",
                    }),
                  )
                }
              >
                Cancel lesson
              </button>
            )}
        </div>
      ))}
    </div>
  );
}
