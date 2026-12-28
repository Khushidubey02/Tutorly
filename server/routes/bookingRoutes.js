import { enabled } from "./payments.js";
import User from "../models/User.js";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { Router } from "express";
import { z } from "zod";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import Booking from "../models/Booking.js";
import { fail } from "../middleware/authMiddleware.js";
import { publish } from "../sockets/socketHandler.js";
import { future } from "./chatRoutes.js";
const router = Router();
router.get("/", async (req, res) => {
  const key = req.user.role === "student" ? "studentId" : "tutorId";
  const filter = { [key]: req.user.id };
  const rooms = await Conversation.find(filter).distinct("_id");
  const pending = await Message.find({
    conversationId: { $in: rooms },
    "offerDetails.status": "pending",
  }).sort("-createdAt");
  const bookings = await Booking.find(filter)
    .populate("studentId tutorId", "name")
    .sort("date timeSlot");
  res.json({ pending, bookings, checkout: enabled() });
});
export async function decide(userId, offerId, accept) {
  return mongoose.connection.transaction(async (session) => {
    const message = await Message.findOne({
      _id: offerId,
      type: "offer",
      senderId: { $ne: userId },
      "offerDetails.status": "pending",
    }).session(session);
    if (!message)
      fail(409, "Only the recipient can respond to a pending offer");
    const chat = await Conversation.findOne({
      _id: message.conversationId,
      participants: userId,
    }).session(session);
    if (!chat) fail(403, "Access denied");
    const o = message.offerDetails;
    let booking;
    if (accept) {
      future(o);
      if (
        await User.exists({
          _id: { $in: chat.participants },
          suspended: true,
        }).session(session)
      )
        fail(403, "Account unavailable");
      booking = new Booking({
        offerId,
        studentId: chat.studentId,
        tutorId: chat.tutorId,
        subject: o.subject,
        mode: o.mode,
        date: o.date,
        timeSlot: o.timeSlot,
        agreedFee: o.proposedFee,
        ...(o.mode === "online"
          ? { meetingRoomId: randomUUID() }
          : { locationDetails: message.locationDetails }),
      });
      await booking.save({ session });
    }
    o.status = accept ? "accepted" : "rejected";
    await message.save({ session });
    await chat.updateOne({ lastMessage: "Offer " + o.status }, { session });
    return { message, chat, booking };
  });
}
for (const action of ["confirm", "reject"]) {
  router.post("/" + action, async (req, res) => {
    const offerId = z
      .string()
      .regex(/^[a-f0-9]{24}$/)
      .parse(req.body?.offerId);
    const { message, chat, booking } = await decide(
      req.user.id,
      offerId,
      action === "confirm",
    );
    publish(req.app.get("io"), chat, message);
    res.json({ message, booking });
  });
}
export default router;
