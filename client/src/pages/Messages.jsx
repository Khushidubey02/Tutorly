import { useEffect, useState, useCallback } from "react";
import { NavLink, useParams } from "react-router-dom";
import { MessageSquare } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import api from "../services/api";
import ChatWindow from "../components/ChatWindow";

function initials(name = "?") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("");
}

function formatShortTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function Messages() {
  const { room } = useParams(),
    { user } = useAuth(),
    socket = useSocket();
  const [rooms, set] = useState([]),
    [error, warn] = useState("");
  const refresh = useCallback(
    () =>
      api
        .get("/chat")
        .then(set)
        .catch((e) => warn(e.message)),
    [],
  );
  useEffect(() => {
    refresh();
    socket?.on("refresh", refresh).on("connect", refresh);
    return () => {
      socket?.off("refresh", refresh).off("connect", refresh);
    };
  }, [socket, refresh]);
  const otherName = (r) =>
    r?.participants.find((p) => p._id !== user._id)?.name || "User";

  return (
    <div className="chat-page">
      {error && <p role="alert">{error}</p>}
      <div className={"chat-shell" + (room ? " has-room" : "")}>
        <aside className="panel chat-sidebar" aria-label="Conversations">
          <div className="chat-sidebar-head">
            <strong>Chats</strong>
            <span className="chip">{rooms.length}</span>
          </div>
          <div className="chat-list">
            {rooms.map((r) => {
              const nm = otherName(r);
              return (
                <NavLink
                  key={r._id}
                  to={"/messages/" + r._id}
                  className={({ isActive }) =>
                    "chat-item" + (isActive ? " active" : "")
                  }
                >
                  <span className="chat-avatar">{initials(nm)}</span>
                  <div className="chat-item-body">
                    <div className="row">
                      <strong className="truncate">{nm}</strong>
                      <small className="chat-time">
                        {formatShortTime(r.updatedAt || r.lastMessageAt)}
                      </small>
                    </div>
                    <p className="truncate">
                      {r.lastMessage || "New conversation"}
                    </p>
                  </div>
                </NavLink>
              );
            })}
            {!rooms.length && (
              <div className="chat-empty-list">
                <MessageSquare size={18} />
                <span>No conversations yet.</span>
              </div>
            )}
          </div>
        </aside>

        {room ? (
          <ChatWindow
            key={room}
            room={room}
            name={otherName(rooms.find((r) => r._id === room))}
            refresh={refresh}
          />
        ) : (
          <section className="panel chat-placeholder">
            <MessageSquare size={26} />
            <strong>Select a conversation</strong>
            <p>Choose a tutor or student from the list to start chatting.</p>
          </section>
        )}
      </div>
    </div>
  );
}
