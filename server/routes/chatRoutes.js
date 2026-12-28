import User from "../models/User.js";
import { Router } from "express";
import { z } from "zod";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import Profile from "../models/TutorProfile.js";
import { fail } from "../middleware/authMiddleware.js";
import { publish } from "../sockets/socketHandler.js";
const router = Router();
const id = z.string().regex(/^[a-f0-9]{24}$/);
const short = z.string().trim().min(1).max(100);
const pin = z.object({
  label: short,
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
const input = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("text"),
    text: z.string().trim().min(1).max(2000),
  }),
  z.object({ type: z.literal("location"), locationDetails: pin }),
  z.object({
    type: z.literal("offer"),
    locationDetails: pin.optional(),
    offerDetails: z.object({
      subject: short,
      mode: z.enum(["online", "offline"]),
      proposedFee: z.number().int().positive().max(1000000),
      date: z.iso.date(),
      timeSlot: z.string().regex(/^([01]\d|2[0-3]):00$/),
    }),
  }),
]);
export function future({ date, timeSlot }) {
  if (Date.parse(date + "T" + timeSlot + ":00+05:30") <= Date.now())
    fail(400, "Choose a future slot (IST)");
}
router.get("/", async (req, res) =>
  res.json(
    await Conversation.find({ participants: req.user.id })
      .sort("-updatedAt")
      .populate("participants", "name avatar"),
  ),
);
router.post("/", async (req, res) => {
  const tutorId = id.parse(req.body?.tutorId);
  if (
    req.user.role !== "student" ||
    !(await User.exists({ _id: tutorId, suspended: { $ne: true } })) ||
    !(await Profile.exists({ userId: tutorId }))
  )
    fail(403, "Choose a tutor from a student account");
  const studentId = req.user.id;
  res.json(
    await Conversation.findOneAndUpdate(
      { studentId, tutorId },
      { $setOnInsert: { participants: [studentId, tutorId] } },
      { upsert: true, returnDocument: "after" },
    ),
  );
});
router.use("/:room/messages", async (req, res, next) => {
  req.chat = await Conversation.findOne({
    _id: id.parse(req.params.room),
    participants: req.user.id,
  });
  if (!req.chat) fail(404, "Conversation unavailable");
  next();
});
router.get("/:room/messages", async (req, res) =>
  res.json(
    await Message.find({ conversationId: req.chat.id }).sort("createdAt _id"),
  ),
);
router.post("/:room/messages", async (req, res) => {
  if (
    await User.exists({ _id: { $in: req.chat.participants }, suspended: true })
  )
    fail(403, "Conversation unavailable");
  const data = input.parse(req.body);
  const offer = data.offerDetails;
  if (offer) {
    future(offer);
    const profile = await Profile.findOne({ userId: req.chat.tutorId });
    if (!profile || !["both", offer.mode].includes(profile.mode))
      fail(400, "Tutor does not teach in this mode");
    if (offer.mode === "offline" && !data.locationDetails)
      fail(400, "Attach a meeting pin");
    if (offer.mode === "online") delete data.locationDetails;
  }
  const message = await Message.create({
    ...data,
    senderId: req.user.id,
    conversationId: req.chat.id,
  });
  await req.chat.updateOne({
    lastMessage: data.text || offer?.subject || data.locationDetails.label,
  });
  publish(req.app.get("io"), req.chat, message);
  res.status(201).json(message);
});
export default router;
