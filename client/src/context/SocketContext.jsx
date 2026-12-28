import { createContext, useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";
import { origin } from "../services/api";
const Context = createContext(null);
export const useSocket = () => useContext(Context);
export function SocketProvider({ children }) {
  const { account, user } = useAuth();
  const [socket, set] = useState(null);
  const [notice, show] = useState(null);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => show(null), 5000);
    return () => clearTimeout(id);
  }, [notice]);
  useEffect(() => {
    if (!user) {
      set(null);
      show(null);
      return;
    }
    const s = io(origin, {
      auth: async (done) => {
        try {
          done({ token: await account.getIdToken() });
        } catch {
          done({});
        }
      },
    });
    s.on("disconnect", (reason) => {
      if (reason === "io server disconnect") s.connect();
    });
    s.on("notice", show);
    set(s);
    return () => {
      s.removeAllListeners();
      s.disconnect();
    };
  }, [account, user]);
  return (
    <Context.Provider value={socket}>
      {children}
      {user && notice && (
        <div
          className="fixed z-[2000] bottom-4 right-4 max-w-[85vw] panel row"
          role="status"
        >
          <Link to={notice.path} onClick={() => show(null)}>
            {notice.text}
          </Link>
          <button
            className="light"
            aria-label="Dismiss notification"
            onClick={() => show(null)}
          >
            ×
          </button>
        </div>
      )}
    </Context.Provider>
  );
}
