import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import Booking from "../models/Booking.js";
import Profile from "../models/TutorProfile.js";
import { fail } from "../middleware/authMiddleware.js";
import { future } from "./chatRoutes.js";
import { isAdmin } from "./admin.js";
const router = Router();
const slot = z.object({
  date: z.iso.date(),
  timeSlot: z.string().regex(/^([01]\d|2[0-3]):00$/),
});
export function notify(req, b) {
  for (const id of [b.studentId, b.tutorId]) {
    req.app
      .get("io")
      .to("user:" + id)
      .emit("refresh");
    if (String(id) !== req.user.id)
      req.app
        .get("io")
        .to("user:" + id)
        .emit("notice", {
          text: b.subject + " · lesson updated",
          path: "/dashboard",
        });
  }
}
router.post("/:id/change", async (req, res) => {
  const action = z
    .enum(["request", "accept", "decline", "cancel"])
    .parse(req.body?.action);
  const filter = { _id: req.params.id, status: "confirmed" };
  if (action !== "cancel" || !isAdmin(req))
    filter.$or = [{ studentId: req.user.id }, { tutorId: req.user.id }];
  const old = await Booking.findOne(filter);
  if (!old) fail(404, "Confirmed lesson unavailable");
  future(old);
  filter.updatedAt = old.updatedAt;
  let update = { $unset: { change: 1 } };
  if (action === "cancel") {
    update.$set = { status: "cancelled" };
  } else if (action === "request") {
    const proposal = slot.parse(req.body);
    future(proposal);
    if (old.change) fail(409, "Resolve the current request first");
    if (old.date === proposal.date && old.timeSlot === proposal.timeSlot)
      fail(400, "Select another slot");
    update = { $set: { change: { ...proposal, by: req.user.id } } };
  } else {
    if (!old.change) fail(409, "No pending change");
    if (action === "accept") {
      if (old.change.by.equals(req.user._id))
        fail(403, "Only the other participant can accept");
      future(old.change);
      update.$set = slot.parse(old.change.toObject());
    }
  }
  const result = await Booking.findOneAndUpdate(filter, update, {
    returnDocument: "after",
  });
  if (!result) fail(409, "Lesson changed. Refresh to try again.");
  notify(req, result);
  res.sendStatus(204);
});
router.post("/:id/review", async (req, res) => {
  const review = z
    .object({
      stars: z.number().int().min(1).max(5),
      text: z.string().trim().min(2).max(500),
    })
    .parse(req.body);
  const b = await mongoose.connection.transaction(async (session) => {
    const lesson = await Booking.findOneAndUpdate(
      {
        _id: req.params.id,
        studentId: req.user.id,
        status: { $in: ["confirmed", "completed"] },
        review: { $exists: false },
      },
      { $set: { review, status: "completed" } },
      { session },
    );
    if (!lesson) fail(409, "This lesson cannot be reviewed");
    if (
      Date.parse(lesson.date + "T" + lesson.timeSlot + ":00+05:30") + 3600000 >
      Date.now()
    )
      fail(400, "Wait until the lesson ends");
    const [stats] = await Booking.aggregate([
      {
        $match: { tutorId: lesson.tutorId, "review.stars": { $exists: true } },
      },
      {
        $group: {
          _id: null,
          rating: { $avg: "$review.stars" },
          reviewCount: { $sum: 1 },
        },
      },
    ]).session(session);
    await Profile.updateOne(
      { userId: lesson.tutorId },
      { $set: { rating: stats.rating, reviewCount: stats.reviewCount } },
      { session },
    );
    return lesson;
  });
  notify(req, b);
  res.sendStatus(204);
});
export default router;
