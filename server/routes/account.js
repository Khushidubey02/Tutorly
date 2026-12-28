import { Router } from "express";
import { z } from "zod";
import User from "../models/User.js";
import Profile from "../models/TutorProfile.js";
import { fail } from "../middleware/authMiddleware.js";
const router = Router();
router.patch("/", async (req, res) => {
  const data = z
    .object({
      name: z.string().trim().min(2).max(80),
      phone: z.string().trim().max(24),
      avatar: z
        .string()
        .max(64000)
        .regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/)
        .optional(),
    })
    .parse(req.body);
  await User.updateOne({ _id: req.user.id }, { $set: data });
  res.sendStatus(204);
});
router.get("/favorites", async (req, res) => {
  const list = await Profile.find({
    _id: { $in: req.user.favorites },
  }).populate({
    path: "userId",
    select: "name avatar verified",
    match: { suspended: { $ne: true } },
  });
  res.json(list.filter((p) => p.userId));
});
router.put("/favorites/:id", async (req, res) => {
  const saved = z.boolean().parse(req.body?.saved);
  if (saved && !(await Profile.exists({ _id: req.params.id })))
    fail(404, "Profile unavailable");
  await User.updateOne(
    { _id: req.user.id },
    { [saved ? "$addToSet" : "$pull"]: { favorites: req.params.id } },
  );
  res.sendStatus(204);
});
export default router;
