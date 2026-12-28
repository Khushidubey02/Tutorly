import "dotenv/config";
import express from "express";
import { createServer } from "node:http";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { Server } from "socket.io";
import connect from "./config/db.js";
import auth from "./routes/authRoutes.js";
import tutors from "./routes/tutorRoutes.js";
import chat from "./routes/chatRoutes.js";
import bookings from "./routes/bookingRoutes.js";
import sockets from "./sockets/socketHandler.js";
import { verify, onboarded } from "./middleware/authMiddleware.js";
import { seed } from "./seed.js";
import { installDemo, previewHost } from "./config/demo.js";
import admin from "./routes/admin.js";
import payments from "./routes/payments.js";
import lessons from "./routes/lessons.js";
import account from "./routes/account.js";
import mongoose from "mongoose";
import { fileURLToPath } from "node:url";
const app = express();
const production = process.env.NODE_ENV === "production";
if (production && process.env.FIREBASE_AUTH_EMULATOR_HOST)
  throw Error("Disable Firebase emulator in production");
if (production && previewHost()) throw Error("Demo is local only");
if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
const server = createServer(app);
const origin =
  process.env.CLIENT_URL ||
  process.env.RENDER_EXTERNAL_URL ||
  "http://localhost:5173";
const io = new Server(server, { cors: { origin } });
app.set("io", io);
sockets(io);
app.use(
  helmet({
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
    contentSecurityPolicy: {
      directives: {
        "script-src": [
          "'self'",
          "https://checkout.razorpay.com",
          "https://apis.google.com",
          "https://www.gstatic.com",
        ],
        "img-src": ["'self'", "data:", "blob:", "https:"],
        "frame-src": [
          "'self'",
          "https://meet.jit.si",
          "https://*.firebaseapp.com",
          "https://*.razorpay.com",
          "https://accounts.google.com",
        ],
        "connect-src": [
          "'self'",
          "wss:",
          "https://*.googleapis.com",
          "https://*.razorpay.com",
          "https://*.firebaseapp.com",
        ],
        "upgrade-insecure-requests": production ? [] : null,
      },
    },
  }),
  cors({ origin }),

  express.json({ limit: "80kb" }),
);
app.use(
  "/api",
  rateLimit({
    windowMs: 60000,
    limit: 240,
    handler: (_req, res) =>
      res.status(429).json({ error: "Too many requests. Retry in a minute." }),
  }),
);
app.get("/health", (_req, res) =>
  res.sendStatus(mongoose.connection.readyState === 1 ? 200 : 503),
);
installDemo(app);
app.use("/api/account", verify, onboarded, account);
app.use("/api/admin", verify, onboarded, admin);
app.use("/api/payments", verify, onboarded, payments);
app.use("/api/bookings", verify, onboarded, lessons);
app.use("/api/auth", auth);
app.use("/api/tutors", tutors);
app.use("/api/chat", verify, onboarded, chat);
app.use("/api/bookings", verify, onboarded, bookings);
app.use("/api", (_req, res) =>
  res.status(404).json({ error: "Unknown endpoint" }),
);
const client = fileURLToPath(new URL("../client/dist/", import.meta.url));
app.use(express.static(client));
app.get("/{*path}", (_req, res) =>
  res.sendFile("index.html", { root: client }),
);
app.use((err, req, res, next) => {
  if (err.code === 11000)
    return res
      .status(409)
      .json({ error: "Duplicate record or slot already booked" });
  if (err.name === "ZodError")
    return res.status(400).json({
      error: err.issues[0].path.join(".") + " " + err.issues[0].message,
    });
  if (err.name === "CastError")
    return res.status(400).json({ error: "Invalid ID" });
  if (!err.status) console.error(err.name, err.code);
  res
    .status(err.status || 500)
    .json({ error: err.status ? err.message : "Request failed" });
});
await connect();
if (process.env.SEED_ON_START === "true") await seed();
server.listen(process.env.PORT || 4000, previewHost(), () =>
  console.log("Tutorly API listening on", server.address().port),
);
