import axios from "axios";
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
const env = import.meta.env;
export const auth = env.VITE_FIREBASE_API_KEY
  ? getAuth(
      initializeApp({
        apiKey: env.VITE_FIREBASE_API_KEY,
        authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
        projectId: env.VITE_FIREBASE_PROJECT_ID,
        appId: env.VITE_FIREBASE_APP_ID,
      }),
    )
  : null;
export const origin =
  env.VITE_API_URL ||
  (env.DEV ? "http://localhost:4000" : window.location.origin);
const api = axios.create({ baseURL: origin + "/api", timeout: 15000 });
export const demoKey = "tutorly.demo";
api.interceptors.request.use(async (config) => {
  const demo = sessionStorage.getItem(demoKey);
  if (demo) config.headers.Authorization = "Bearer " + demo;
  else if (auth?.currentUser)
    config.headers.Authorization =
      "Bearer " + (await auth.currentUser.getIdToken());
  return config;
});
api.interceptors.response.use(
  (r) => r.data,
  (e) => Promise.reject(Error(e.response?.data?.error || e.message)),
);
export default api;
