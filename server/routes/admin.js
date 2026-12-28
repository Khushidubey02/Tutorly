import { Router } from "express";
import { z } from "zod";
import User from "../models/User.js";
import Booking from "../models/Booking.js";
import Profile from "../models/TutorProfile.js";
import { fail } from "../middleware/authMiddleware.js";
export function isAdmin(req) {
  return (
    !!req.user &&
    (process.env.ADMIN_UIDS || "")
      .split(",")
      .map((x) => x.trim())
      .includes(req.claims.uid)
  );
}
const router = Router();
router.use((req, res, next) => {
  if (!isAdmin(req)) fail(403, "Administrator access required");
  next();
});
router.get("/", async (req, res) => {
  const [users, bookings, profiles, totals] = await Promise.all([
    User.find()
      .select("name email role verified suspended")
      .sort("-createdAt")
      .limit(200),
    Booking.find()
      .select("subject date timeSlot status agreedFee paidAt studentId tutorId")
      .populate("studentId tutorId", "name")
      .sort("-createdAt")
      .limit(200),
    Profile.countDocuments(),
    Booking.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          paid: { $sum: { $cond: ["$paidAt", "$agreedFee", 0] } },
        },
      },
    ]),
  ]);
  res.json({
    users,
    bookings,
    profiles,
    totals,
    userCount: await User.countDocuments(),
  });
});
router.patch("/users/:id", async (req, res) => {
  const { field, value } = z
    .object({ field: z.enum(["verified", "suspended"]), value: z.boolean() })
    .parse(req.body);
  if (req.params.id === req.user.id)
    fail(403, "Cannot moderate your own account");
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, ...(field === "verified" && { role: "tutor" }) },
    { $set: { [field]: value } },
  );
  if (!user) fail(404, "Account unavailable");
  if (field === "suspended" && value)
    req.app
      .get("io")
      .in("user:" + user.id)
      .disconnectSockets(true);
  res.sendStatus(204);
});
export default router;
