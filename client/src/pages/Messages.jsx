import { useEffect, useState, useCallback } from "react";
import { NavLink, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import api from "../services/api";
import ChatWindow from "../components/ChatWindow";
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
  const name = (r) => r?.participants.find((p) => p._id !== user._id)?.name;
  return (
    <>
      <h1>Messages</h1>
      {error}
      <div className="layout">
        <aside className="panel stack self-start max-h-60 md:max-h-[70vh] overflow-auto">
          {rooms.map((r) => (
            <NavLink key={r._id} to={"/messages/" + r._id}>
              {name(r)}
              <p className="truncate">{r.lastMessage || "New conversation"}</p>
            </NavLink>
          ))}
          {!rooms.length && "No conversations yet."}
        </aside>
        {room ? (
          <ChatWindow
            key={room}
            room={room}
            name={name(rooms.find((r) => r._id === room))}
            refresh={refresh}
          />
        ) : (
          <p>Select a conversation to discuss a lesson.</p>
        )}
      </div>
    </>
  );
}
