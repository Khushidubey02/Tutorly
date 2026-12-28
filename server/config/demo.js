import { randomUUID } from "node:crypto";
import User from "../models/User.js";

// Only preview.js enables this after selecting its disposable database.
let sessions;
export function enableDemo() {
  sessions = new Map();
}

export function demoClaims(token) {
  return sessions?.get(token);
}
export function previewHost() {
  return sessions ? "localhost" : undefined;
}

export function installDemo(app) {
  app.get("/api/demo", (req, res) => res.json({ enabled: !!sessions }));
  if (!sessions) return;
  app.post("/api/demo", async (req, res) => {
    const tutor = req.body?.role === "tutor";
    const uid = tutor ? "sample-ananya.rao" : "demo-" + randomUUID();
    const user = tutor
      ? await User.findOne({ firebaseUid: uid })
      : await User.create({
          firebaseUid: uid,
          name: "Demo Student",
          role: "student",
        });
    const token = randomUUID();
    const lifetime = 2 * 60 * 60;
    sessions.set(token, { uid, exp: Math.floor(Date.now() / 1000) + lifetime });
    setTimeout(() => sessions.delete(token), lifetime * 1000).unref();
    res.set("Cache-Control", "no-store").json({ token, user });
  });
  app.delete("/api/demo", (req, res) => {
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    if (token) sessions.delete(token);
    res.sendStatus(204);
  });
}
