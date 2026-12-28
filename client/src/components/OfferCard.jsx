import { useState } from "react";
import api from "../services/api";
import { Spot } from "./LocationPickerModal";
import { modes } from "./TutorCard";
export const start = (o) => Date.parse(o.date + "T" + o.timeSlot + ":00+05:30");
export default function OfferCard({ message, mine, update }) {
  const [busy, wait] = useState(false),
    [error, warn] = useState("");
  const o = message.offerDetails;
  const expired = o.status === "pending" && start(o) <= Date.now();
  async function respond(action) {
    wait(true);
    try {
      const result = await api.post("/bookings/" + action, {
        offerId: message._id,
      });
      update(result.message);
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="panel stack">
      <div className="row">
        <b>{o.subject}</b>
        <span className="badge">{expired ? "expired" : o.status}</span>
      </div>
      <strong>
        ₹{o.proposedFee} · {modes[o.mode]}
      </strong>
      <p>
        {o.date} · {o.timeSlot} IST · 1 hr
      </p>
      {message.locationDetails && <Spot pin={message.locationDetails} />}
      {!expired && !mine && o.status === "pending" && (
        <div className="flex gap-2 flex-wrap">
          <button disabled={busy} onClick={() => respond("confirm")}>
            Accept Offer
          </button>
          <button
            disabled={busy}
            className="light"
            onClick={() => respond("reject")}
          >
            Reject
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
