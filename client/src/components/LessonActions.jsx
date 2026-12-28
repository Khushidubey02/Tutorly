import { useState } from "react";
import api from "../services/api";
import { start } from "./OfferCard";
import { Modal } from "./LocationPickerModal";
import { useAuth } from "../context/AuthContext";
function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = resolve;
    script.onerror = () => reject(Error("Unable to load Razorpay."));
    document.head.append(script);
  });
}
export default function LessonActions({ b, refresh, checkout }) {
  const { user } = useAuth();
  const [modal, show] = useState(""),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  const student = user.role === "student";
  const path = "/bookings/" + b._id;
  const pay = "/payments/" + b._id;
  async function run(task) {
    wait(true);
    warn("");
    try {
      await task();
      show("");
      await refresh();
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  function change(action, data = {}) {
    return run(() => api.post(path + "/change", { action, ...data }));
  }
  function openCheckout() {
    run(async () => {
      await loadCheckout();
      const order = await api.post(pay + "/order");
      const popup = new window.Razorpay({
        ...order,
        name: "Tutorly",
        description: "Test payment · " + b.subject,
        handler: (response) => run(() => api.post(pay + "/verify", response)),
        modal: { ondismiss: () => refresh() },
      });
      popup.open();
    });
  }
  const scheduled = b.status === "confirmed" && start(b) > Date.now();
  const past = start(b) + 3600000 <= Date.now();
  return (
    <div className="stack">
      {scheduled && (
        <>
          {b.change ? (
            <>
              <b>
                Proposed time · {b.change.date} {b.change.timeSlot} IST
              </b>
              {b.change.by !== user._id && (
                <button onClick={() => change("accept")} disabled={busy}>
                  Accept new time
                </button>
              )}
              <button
                className="light"
                onClick={() => change("decline")}
                disabled={busy}
              >
                {b.change.by === user._id
                  ? "Withdraw request"
                  : "Decline change"}
              </button>
            </>
          ) : (
            <button className="light" onClick={() => show("Reschedule lesson")}>
              Reschedule
            </button>
          )}
          <button
            className="link"
            onClick={() =>
              confirm("Cancel this session for both participants?") &&
              change("cancel")
            }
            disabled={busy}
          >
            Cancel lesson
          </button>
        </>
      )}
      {b.paidAt ? (
        <span className="badge">Test payment captured</span>
      ) : (
        checkout &&
        student &&
        b.status !== "cancelled" && (
          <>
            <button disabled={busy} onClick={openCheckout}>
              Pay ₹{b.agreedFee} · Test mode
            </button>
            {b.orderId && (
              <button
                className="link"
                disabled={busy}
                onClick={() => run(() => api.post(pay + "/check"))}
              >
                Check payment status
              </button>
            )}
          </>
        )
      )}
      {b.review ? (
        <p>
          ★ {b.review.stars}/5 · {b.review.text}
        </p>
      ) : (
        past &&
        student &&
        b.status !== "cancelled" && (
          <button onClick={() => show("Review lesson")}>Leave review</button>
        )
      )}
      {!modal && error && <p role="alert">{error}</p>}
      {modal && (
        <Modal title={modal} close={() => show("")}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              const data = Object.fromEntries(new FormData(e.currentTarget));
              if (scheduled) change("request", data);
              else
                run(() =>
                  api.post(path + "/review", {
                    ...data,
                    stars: Number(data.stars),
                  }),
                );
            }}
          >
            {scheduled ? (
              <>
                <label>
                  New date
                  <input required name="date" type="date" />
                </label>
                <label>
                  New start time (IST)
                  <select name="timeSlot">
                    {Array.from({ length: 24 }, (_, h) => (
                      <option key={h}>
                        {String(h).padStart(2, "0") + ":00"}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            ) : (
              <>
                <label>
                  Stars
                  <select name="stars">
                    {[5, 4, 3, 2, 1].map((i) => (
                      <option key={i}>{i}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Public feedback
                  <textarea
                    required
                    name="text"
                    minLength={2}
                    maxLength={500}
                  />
                </label>
              </>
            )}
            <p role="alert">{error}</p>
            <button disabled={busy}>
              {scheduled ? "Request change" : "Publish review"}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
