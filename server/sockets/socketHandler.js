import { identity } from "../middleware/authMiddleware.js";
import Conversation from "../models/Conversation.js";
export function publish(io, conversation, message) {
  io.to(conversation.id).emit("message", message);
  for (const id of conversation.participants) {
    const channel = io.to("user:" + id);
    channel.emit("refresh");
    const status = message.offerDetails?.status;
    if (
      status === "accepted" ||
      status === "rejected" ||
      String(id) !== String(message.senderId)
    ) {
      channel.emit("notice", {
        text: status ? "Lesson offer · " + status : "New message",
        path: "/messages/" + conversation.id,
      });
    }
  }
}
export default function sockets(io) {
  io.use(async (socket, next) => {
    try {
      const { user, claims } = await identity(socket.handshake.auth.token);
      if (!user) return next(Error("Finish registration"));
      socket.data = { id: user.id, exp: claims.exp };
      next();
    } catch {
      next(Error("Sign in again"));
    }
  });
  io.on("connection", (socket) => {
    const { id, exp } = socket.data;
    socket.join("user:" + id);
    const timer = setTimeout(
      () => socket.disconnect(),
      Math.max(0, exp * 1000 - Date.now()),
    );
    socket.on("disconnect", () => clearTimeout(timer));
    socket.on("join", async (room, ack) => {
      if (typeof ack !== "function") return;
      try {
        if (
          typeof room !== "string" ||
          !(await Conversation.exists({ _id: room, participants: id }))
        )
          return ack(false);
        await socket.join(room);
        ack(true);
      } catch {
        ack(false);
      }
    });
    socket.on("leave", (room) => {
      if (typeof room === "string" && /^[a-f0-9]{24}$/.test(room))
        socket.leave(room);
    });
  });
}
