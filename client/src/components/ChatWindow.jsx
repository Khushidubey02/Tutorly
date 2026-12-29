import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  MapPin,
  Send,
  Lock,
  ArrowLeft,
  Plus,
  Video,
  VideoOff,
  CalendarPlus,
  MoreVertical,
  Info,
  Pencil,
  Trash2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { useSubscription } from "../context/SubscriptionContext";
import api from "../services/api";
import OfferCard from "./OfferCard";
import LocationPickerModal, { Modal, Spot } from "./LocationPickerModal";
import VideoRoomModal from "./VideoRoomModal";

async function resizeImageToDataUrl(file) {
  if (!file || !file.type.startsWith("image/")) {
    throw Error("Please select an image file only (JPEG, PNG, WebP, GIF).");
  }
  const bmp = await createImageBitmap(file);
  const maxSide = 720;
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * scale));
  const h = Math.max(1, Math.round(bmp.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d").drawImage(bmp, 0, 0, w, h);
  bmp.close();
  return canvas.toDataURL("image/jpeg", 0.78);
}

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

function SlotRequestModal({ send, close }) {
  const [error, warn] = useState("");
  async function submit(e) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    const msg = `Time slot request: ${d.date} at ${d.timeSlot} IST${d.topic ? ` · Topic: ${d.topic}` : ""}`;
    try {
      await send({ type: "text", text: msg });
      close();
    } catch (err) {
      warn(err.message);
    }
  }
  return (
    <Modal title="Ask for a time slot" close={close}>
      <form onSubmit={submit} className="stack">
        <label>
          Preferred date
          <input required type="date" name="date" />
        </label>
        <label>
          Preferred time (IST)
          <select name="timeSlot" defaultValue="18:00">
            {Array.from({ length: 24 }, (_, i) => (
              <option key={i}>{String(i).padStart(2, "0") + ":00"}</option>
            ))}
          </select>
        </label>
        <label>
          Topic / doubt (optional)
          <input name="topic" placeholder="e.g. Calculus integration basics" />
        </label>
        {error && <p role="alert">{error}</p>}
        <button>Send time request</button>
      </form>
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
  const { canShareLocation } = useSubscription();
  const [items, set] = useState([]),
    [localImages, setLocalImages] = useState([]),
    [modal, show] = useState(""),
    [error, warn] = useState(""),
    [connected, status] = useState(false),
    [videoOpen, setVideoOpen] = useState(false),
    [menuMsgId, setMenuMsgId] = useState(null),
    [infoMsg, setInfoMsg] = useState(null),
    [editingId, setEditingId] = useState(null),
    [editText, setEditText] = useState(""),
    [nowTick, setNowTick] = useState(Date.now());

  // Local client persistence for edit / delete-for-me / delete-for-everyone
  const metaKey = `tutorly-msg-meta-${user?._id}-${room}`;
  const [msgMeta, setMsgMeta] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(metaKey) || "{}");
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      setMsgMeta(JSON.parse(localStorage.getItem(metaKey) || "{}"));
    } catch {
      setMsgMeta({});
    }
  }, [metaKey]);

  const saveMeta = (next) => {
    setMsgMeta(next);
    localStorage.setItem(metaKey, JSON.stringify(next));
  };

  // Tick every second while an action menu is open so 20s edit countdown updates live
  useEffect(() => {
    if (!menuMsgId && !editingId) return;
    const id = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [menuMsgId, editingId]);

  const allowKey = `tutorly-call-allowed-${room}`;
  const [callAllowed, setCallAllowed] = useState(
    () => localStorage.getItem(allowKey) === "1",
  );

  useEffect(() => {
    setCallAllowed(localStorage.getItem(allowKey) === "1");
  }, [allowKey]);

  const toggleCallPermission = () => {
    const next = !callAllowed;
    setCallAllowed(next);
    localStorage.setItem(allowKey, next ? "1" : "0");
  };

  const bottom = useRef();
  const fileRef = useRef();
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
  }, [items.length, localImages.length]);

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

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    warn("");
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      const localItem = {
        _id: "img-" + Date.now(),
        senderId: user._id,
        type: "image",
        dataUrl,
        name: file.name,
        createdAt: new Date().toISOString(),
      };
      setLocalImages((old) => [...old, localItem]);
      // Also notify the conversation cleanly via text marker
      await send({
        type: "text",
        text: `📷 Doubt image attached: ${file.name}`,
      }).catch(() => {});
    } catch (err) {
      warn(err.message);
    }
  }

  const allItems = [...items, ...localImages].sort((a, b) =>
    String(a.createdAt || "").localeCompare(String(b.createdAt || "")),
  );
  const last = items.findLast((m) => m.locationDetails)?.locationDetails;
  const initials = (name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("");
  const isTutor = user?.role === "tutor";

  return (
    <section className="panel chat-thread min-w-0">
      {/* Stagnant name bar pinned directly beneath the navbar */}
      <div className="chat-thread-head">
        <Link
          to="/messages"
          className="chat-back-btn"
          aria-label="Back to chats"
        >
          <ArrowLeft size={19} />
        </Link>
        <span className="chat-avatar">{initials}</span>
        <div className="chat-head-info">
          <h2>{name || "Conversation"}</h2>
          <small className="chat-status">
            <span
              className={"status-dot" + (connected ? " online" : "")}
              aria-hidden="true"
            />
            {connected ? "Online" : "Reconnecting…"}
          </small>
        </div>

        <div className="chat-head-actions">
          <button
            type="button"
            className="chat-head-btn"
            title="Ask for a time slot"
            aria-label="Ask for a time slot"
            onClick={() => show("slot")}
          >
            <CalendarPlus size={16} />
            <span className="hide-xs">Slot</span>
          </button>

          {isTutor && (
            <button
              type="button"
              className={"chat-head-btn" + (callAllowed ? " allowed" : "")}
              title={
                callAllowed
                  ? "Student video call allowed (click to turn off)"
                  : "Allow student video call"
              }
              aria-label="Toggle student video call permission"
              onClick={toggleCallPermission}
            >
              {callAllowed ? <Video size={16} /> : <VideoOff size={16} />}
              <span className="hide-xs">
                {callAllowed ? "Allowed" : "Allow"}
              </span>
            </button>
          )}

          <button
            type="button"
            className="chat-head-btn demo"
            disabled={!isTutor && !callAllowed}
            title={
              isTutor || callAllowed
                ? "Start demo video class"
                : "Tutor hasn't enabled video calling yet"
            }
            aria-label="Start demo video call"
            onClick={() => setVideoOpen(true)}
          >
            <Video size={16} />
            <span className="hide-xs">Demo</span>
          </button>
        </div>
      </div>

      <div className="chat-messages">
        {!allItems.length && (
          <p className="chat-intro">Introduce yourself and discuss a lesson.</p>
        )}
        {allItems
          .filter((m) => !msgMeta[m._id]?.deletedForMe)
          .map((m) => {
            const mine = user._id === m.senderId;
            const meta = msgMeta[m._id] || {};
            const sentMs = m.createdAt ? Date.parse(m.createdAt) : 0;
            const secondsLeft = Math.max(
              0,
              Math.ceil((20000 - (nowTick - sentMs)) / 1000),
            );
            const canEdit =
              mine && m.type === "text" && !meta.deletedAll && secondsLeft > 0;
            const displayText = meta.editedText ?? m.text;
            const time = m.createdAt
              ? new Date(m.createdAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "";
            const isEditing = editingId === m._id;

            return (
              <div
                key={m._id}
                className={
                  "bubble " +
                  (mine ? "mine" : "") +
                  (meta.deletedAll ? " deleted-msg" : "")
                }
              >
                {!meta.deletedAll && (
                  <button
                    type="button"
                    className="bubble-menu-btn"
                    aria-label="Message options"
                    onClick={() =>
                      setMenuMsgId((cur) => (cur === m._id ? null : m._id))
                    }
                  >
                    <MoreVertical size={13} />
                  </button>
                )}

                {menuMsgId === m._id && (
                  <div className="bubble-menu" role="menu">
                    <button
                      type="button"
                      onClick={() => {
                        setInfoMsg({
                          ...m,
                          displayText,
                          edited: Boolean(meta.editedText),
                        });
                        setMenuMsgId(null);
                      }}
                    >
                      <Info size={13} /> Info
                    </button>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(m._id);
                          setEditText(displayText || "");
                          setMenuMsgId(null);
                        }}
                      >
                        <Pencil size={13} /> Edit ({secondsLeft}s)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        saveMeta({
                          ...msgMeta,
                          [m._id]: { ...meta, deletedForMe: true },
                        });
                        setMenuMsgId(null);
                      }}
                    >
                      <Trash2 size={13} /> Delete for me
                    </button>
                    {mine && !meta.deletedAll && (
                      <button
                        type="button"
                        className="danger"
                        onClick={() => {
                          saveMeta({
                            ...msgMeta,
                            [m._id]: { ...meta, deletedAll: true },
                          });
                          setMenuMsgId(null);
                        }}
                      >
                        <Trash2 size={13} /> Delete for everyone
                      </button>
                    )}
                  </div>
                )}

                {meta.deletedAll ? (
                  <span className="deleted-text">
                    {mine
                      ? "You deleted this message"
                      : "This message was deleted"}
                  </span>
                ) : isEditing ? (
                  <form
                    className="bubble-edit-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!editText.trim()) return;
                      saveMeta({
                        ...msgMeta,
                        [m._id]: { ...meta, editedText: editText.trim() },
                      });
                      setEditingId(null);
                    }}
                  >
                    <input
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      autoFocus
                    />
                    <div className="flex gap-1">
                      <button type="submit" className="edit-mini-btn">
                        Save
                      </button>
                      <button
                        type="button"
                        className="edit-mini-btn light"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : m.type === "offer" ? (
                  <OfferCard message={m} mine={mine} update={update} />
                ) : m.type === "location" ? (
                  <Spot pin={m.locationDetails} map />
                ) : m.type === "image" ? (
                  <img
                    src={m.dataUrl}
                    alt={m.name || "Uploaded doubt image"}
                    className="chat-doubt-img"
                  />
                ) : (
                  displayText
                )}
                {time && (
                  <span className="bubble-time">
                    {meta.editedText && !meta.deletedAll ? "edited · " : ""}
                    {time}
                  </span>
                )}
              </div>
            );
          })}
        <div ref={bottom} />
      </div>

      {error && <p role="alert">{error}</p>}

      {/* Always-visible sticky bottom controls */}
      <div className="chat-bottom-dock">
        <div className="chat-quick-actions">
          <button className="light" onClick={() => show("offer")}>
            Make an offer
          </button>
          {canShareLocation ? (
            <button className="light" onClick={() => show("pin")}>
              <MapPin size={15} />
              Share pin
            </button>
          ) : (
            <Link to="/plans" className="btn light locked-pin-btn gold-pill">
              <Lock size={13} />
              Share live location (Plus)
            </Link>
          )}
        </div>

        <form onSubmit={submit} className="chat-composer">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={handleImageUpload}
          />
          <button
            type="button"
            className="chat-plus-btn"
            aria-label="Upload doubt image"
            title="Upload image"
            onClick={() => fileRef.current?.click()}
          >
            <Plus size={19} />
          </button>
          <input
            aria-label="Message"
            name="text"
            maxLength={2000}
            placeholder="Write a message…"
          />
          <button aria-label="Send" className="chat-send-btn">
            <Send size={17} />
          </button>
        </form>
      </div>

      {modal === "offer" && (
        <Proposal send={send} initial={last} close={() => show("")} />
      )}
      {modal === "slot" && (
        <SlotRequestModal send={send} close={() => show("")} />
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
      {videoOpen && (
        <VideoRoomModal
          id={`tutorly-demo-${room}`}
          close={() => setVideoOpen(false)}
        />
      )}
      {infoMsg && (
        <Modal title="Message info" close={() => setInfoMsg(null)}>
          <div className="stack gap-2">
            <p>
              <strong>From:</strong>{" "}
              {infoMsg.senderId === user._id ? "You" : name || "Participant"}
            </p>
            <p>
              <strong>Sent:</strong>{" "}
              {infoMsg.createdAt
                ? new Date(infoMsg.createdAt).toLocaleString()
                : "Just now"}
            </p>
            <p>
              <strong>Type:</strong> {infoMsg.type || "text"}
            </p>
            <p>
              <strong>Status:</strong> Delivered{infoMsg.edited ? " · Edited" : ""}
            </p>
          </div>
        </Modal>
      )}
    </section>
  );
}
