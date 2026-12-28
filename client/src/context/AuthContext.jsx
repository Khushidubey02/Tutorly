import { createContext, useContext, useState, useEffect } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import api, { auth, demoKey } from "../services/api";
function demoState(token, user) {
  return { user, account: { getIdToken: async () => token, demo: true } };
}
const Context = createContext();
export const useAuth = () => useContext(Context);
export function AuthProvider({ children }) {
  const [state, set] = useState({
    loading: !!auth || !!sessionStorage.getItem(demoKey),
  });
  const [demoEnabled, enable] = useState(false);
  useEffect(() => {
    api
      .get("/demo")
      .then(({ enabled }) => enable(enabled))
      .catch(() => enable(false));
    const token = sessionStorage.getItem(demoKey);
    if (token) {
      api
        .get("/auth/me")
        .then((user) => set(demoState(token, user)))
        .catch(() => {
          sessionStorage.removeItem(demoKey);
          location.reload();
        });
      return;
    }
    if (!auth) return;
    return onAuthStateChanged(auth, async (account) => {
      if (sessionStorage.getItem(demoKey)) return;
      if (!account) return set({});
      set({ loading: true });
      try {
        const user = await api.get("/auth/me");
        if (auth.currentUser === account) set({ account, user });
      } catch (e) {
        if (auth.currentUser === account) set({ error: e.message });
      }
    });
  }, []);
  async function refreshUser() {
    const user = await api.get("/auth/me");
    set((previous) => ({ ...previous, user }));
  }
  async function demoLogin(role = "student") {
    const { token, user } = await api.post("/demo", { role });
    sessionStorage.setItem(demoKey, token);
    set(demoState(token, user));
  }
  async function logout() {
    if (!state.account?.demo) return signOut(auth);
    try {
      await api.delete("/demo");
    } finally {
      sessionStorage.removeItem(demoKey);
      location.replace("/");
    }
  }
  async function register(data) {
    const user = await api.post("/auth/register", data);
    set({ account: auth.currentUser, user });
  }
  if (state.loading) return <main>Opening Tutorly…</main>;
  if (state.error)
    return (
      <main>
        {state.error} <button onClick={() => location.reload()}>Retry</button>{" "}
        <button onClick={() => signOut(auth)}>Sign out</button>
      </main>
    );
  return (
    <Context.Provider
      value={{
        ...state,
        refreshUser,
        register,
        logout,
        demoEnabled,
        demoLogin,
      }}
    >
      {children}
    </Context.Provider>
  );
}
