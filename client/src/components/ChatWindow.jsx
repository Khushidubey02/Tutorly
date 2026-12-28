import { useState, useEffect, useRef } from "react";
import { MapPin, Send } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import api from "../services/api";
import OfferCard from "./OfferCard";
import LocationPickerModal, { Modal, Spot } from "./LocationPickerModal";
function Proposal({ send, close, initial }) {
  const [mode, set] = useState("online"),
    [pin, pick] = useState(initial),
    [open, toggle] = useState(false),
    [error, warn] = useState("");
  async function submit(e) {
    e.preventDefault();
    const offerDetails = Object.fromEntries(new FormData(e.currentTarget));
    offerDetails.proposedFee = Number(offerDetails.proposedFee);
    try {
      await send({
        type: "offer",
        offerDetails,
        locationDetails: mode === "offline" ? pin : undefined,
      });
      close();
    } catch (err) {
      warn(err.message);
    }
  }
  return (
    <Modal title="Propose a lesson" close={close}>
      <form onSubmit={submit} className="stack">
        <label>
          Subject
          <input required name="subject" />
        </label>
        <label>
          Fee for one hour (₹)
          <input required type="number" step="1" min="1" name="proposedFee" />
        </label>
        <label>
          Date
          <input required type="date" name="date" />
        </label>
        <label>
          Start time (IST)
          <select name="timeSlot">
            {Array.from({ length: 24 }, (_, i) => (
              <option key={i}>{String(i).padStart(2, "0") + ":00"}</option>
            ))}
          </select>
        </label>
        <label>
          Mode
          <select name="mode" onChange={(e) => set(e.target.value)}>
            <option value="online">Online</option>
            <option value="offline">In person</option>
          </select>
        </label>
        {mode === "offline" && (
          <>
            {pin && <Spot pin={pin} />}
            <button
              type="button"
              className="light"
              onClick={() => toggle(true)}
            >
              {pin ? "Change" : "Choose"} meeting point
            </button>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <button disabled={mode === "offline" && !pin}>Send offer</button>
      </form>
      {open && (
        <LocationPickerModal
          initial={pin}
          save={pick}
          close={() => toggle(false)}
        />
      )}
    </Modal>
  );
}
function merge(old, incoming) {
  const map = new Map(old.map((m) => [m._id, m]));
  for (const m of incoming) {
    const previous = map.get(m._id);
    if (previous?.offerDetails && previous.offerDetails.status !== "pending")
      continue;
    map.set(m._id, m);
  }
  return [...map.values()].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  );
}
export default function ChatWindow({ room, name, refresh }) {
  const { user } = useAuth(),
    socket = useSocket();
  const [items, set] = useState([]),
    [modal, show] = useState(""),
    [error, warn] = useState(""),
    [connected, status] = useState(false);
  const bottom = useRef();
  const path = "/chat/" + room + "/messages";
  const update = (m) => set((old) => merge(old, [m]));
  useEffect(() => {
    let live = true;
    const load = () =>
      api
        .get(path)
        .then((list) => live && set((old) => merge(old, list)))
        .catch((e) => live && warn(e.message));
    const join = () =>
      socket.emit("join", room, (ok) => {
        if (live && ok) {
          status(true);
          load();
        }
      });
    const receive = (m) => {
      if (m.conversationId === room) update(m);
    };
    const offline = () => status(false);
    load();
    socket
      ?.on("message", receive)
      .on("connect", join)
      .on("disconnect", offline);
    if (socket?.connected) join();
    return () => {
      live = false;
      socket
        ?.off("message", receive)
        .off("connect", join)
        .off("disconnect", offline)
        .emit("leave", room);
    };
  }, [room, socket]);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [items.length]);
  async function send(data) {
    warn("");
    update(await api.post(path, data));
    refresh();
  }
  async function submit(e) {
    e.preventDefault();
    const input = e.currentTarget.elements.text;
    const text = input.value;
    if (!text.trim()) return;
    input.value = "";
    try {
      await send({ type: "text", text });
    } catch (err) {
      if (!input.value) input.value = text;
      warn(err.message);
    }
  }
  const last = items.findLast((m) => m.locationDetails)?.locationDetails;
  return (
    <section className="panel stack min-w-0">
      <h2>{name || "Conversation"}</h2>
      {!connected && <small>Live updates disconnected</small>}
      <div className="stack overflow-y-auto h-[48vh] p-2 bg-stone-50 rounded-xl">
        {!items.length && <p>Introduce yourself and discuss a lesson.</p>}
        {items.map((m) => {
          const mine = user._id === m.senderId;
          return (
            <div key={m._id} className={"bubble " + (mine ? "mine" : "")}>
              {m.type === "offer" ? (
                <OfferCard message={m} mine={mine} update={update} />
              ) : m.type === "location" ? (
                <Spot pin={m.locationDetails} map />
              ) : (
                m.text
              )}
            </div>
          );
        })}
        <div ref={bottom} />
      </div>
      {error && <p role="alert">{error}</p>}
      <form onSubmit={submit} className="flex gap-2">
        <input
          aria-label="Message"
          name="text"
          maxLength={2000}
          placeholder="Write a message…"
        />
        <button aria-label="Send">
          <Send size={18} />
        </button>
      </form>
      <div className="flex gap-2 flex-wrap">
        <button className="light" onClick={() => show("offer")}>
          Make an offer
        </button>
        <button className="light" onClick={() => show("pin")}>
          <MapPin size={16} />
          Share pin
        </button>
      </div>
      {modal === "offer" && (
        <Proposal send={send} initial={last} close={() => show("")} />
      )}
      {modal === "pin" && (
        <LocationPickerModal
          initial={last}
          close={() => show("")}
          save={(locationDetails) =>
            send({ type: "location", locationDetails }).catch((e) =>
              warn(e.message),
            )
          }
        />
      )}
    </section>
  );
}
