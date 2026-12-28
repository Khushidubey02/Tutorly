import Booking from "../models/Booking.js";
import { Router } from "express";
import { z } from "zod";
import Profile from "../models/TutorProfile.js";
import { verify, onboarded, fail } from "../middleware/authMiddleware.js";
const router = Router();
const mode = z.enum(["online", "offline", "both"]);
const short = z.string().trim().min(1).max(80);
const lat = z.number().min(-90).max(90),
  lng = z.number().min(-180).max(180);
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const profile = z.object({
  bio: z.string().trim().min(10).max(2000),
  subjects: z.array(short).min(1).max(20),
  hourlyRate: z.number().positive().max(1000000),
  mode,
  city: short,
  location: z
    .object({ type: z.literal("Point"), coordinates: z.tuple([lng, lat]) })
    .optional(),
  availability: z
    .array(
      z
        .object({
          day: z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]),
          startTime: clock,
          endTime: clock,
        })
        .refine((a) => a.startTime < a.endTime),
    )
    .max(50),
});
const match = (s) => new RegExp(s.replace(/[^a-zA-Z0-9 ]/g, "\\$&"), "i");
router.get("/", async (req, res) => {
  const q = z
    .object({
      mode: mode.optional(),
      subject: short.optional(),
      city: short.optional(),
      maxRate: z.coerce.number().nonnegative().optional(),
      lat: z.coerce.number().pipe(lat).optional(),
      lng: z.coerce.number().pipe(lng).optional(),
      radiusKm: z.coerce.number().positive().max(500).default(10),
    })
    .parse(req.query);
  const filter = {};
  if (q.subject) filter.subjects = match(q.subject);
  if (q.city) filter.city = match(q.city);
  if (q.maxRate != null) filter.hourlyRate = { $lte: q.maxRate };
  if (q.mode) filter.mode = { $in: [q.mode, "both"] };
  if (q.lat != null || q.lng != null) {
    if (q.lat == null || q.lng == null) fail(400, "Provide both coordinates");
    filter.location = {
      $near: {
        $geometry: { type: "Point", coordinates: [q.lng, q.lat] },
        $maxDistance: q.radiusKm * 1000,
      },
    };
    if (!q.mode) filter.mode = { $in: ["offline", "both"] };
  }
  res.json(
    await Profile.find(filter)
      .limit(100)
      .populate({
        path: "userId",
        select: "name avatar verified",
        match: { suspended: { $ne: true } },
      })
      .then((items) => items.filter((t) => t.userId)),
  );
});
router.get("/me", verify, onboarded, async (req, res) =>
  res.json(await Profile.findOne({ userId: req.user.id })),
);
router.put("/me", verify, onboarded, async (req, res) => {
  if (req.user.role !== "tutor") fail(403, "Tutor account required");
  const data = profile.parse(req.body);
  if (data.mode !== "online" && !data.location)
    fail(400, "Choose a teaching location");
  res.json(
    await Profile.findOneAndUpdate(
      { userId: req.user.id },
      { $set: data, ...(!data.location && { $unset: { location: 1 } }) },
      { returnDocument: "after", upsert: true, runValidators: true },
    ),
  );
});
router.get("/:id", async (req, res) => {
  const item = await Profile.findById(req.params.id).populate(
    "userId",
    "name avatar verified suspended",
  );
  if (!item?.userId || item.userId.suspended) fail(404, "Tutor not found");
  const reviews = await Booking.find({
    tutorId: item.userId._id,
    "review.stars": { $exists: true },
  })
    .select("review -_id")
    .sort("-updatedAt")
    .limit(20);
  res.json({ ...item.toObject(), reviews: reviews.map((r) => r.review) });
});
export default router;
