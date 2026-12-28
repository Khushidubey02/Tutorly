import { Router } from "express";
import { z } from "zod";
import User from "../models/User.js";
import { isAdmin } from "./admin.js";
import { verify } from "../middleware/authMiddleware.js";
const router = Router();
router.use(verify);
router.get("/me", (req, res) =>
  res.json(req.user ? { ...req.user.toObject(), admin: isAdmin(req) } : null),
);
router.post("/register", async (req, res) => {
  const { name, role } = z
    .object({
      name: z.string().trim().min(2).max(80),
      role: z.enum(["student", "tutor"]),
    })
    .parse(req.body);
  const { uid, email, picture, phone_number } = req.claims;
  const user = await User.findOneAndUpdate(
    { firebaseUid: uid },
    {
      $setOnInsert: {
        name,
        role,
        email,
        avatar: picture,
        phone: phone_number,
      },
    },
    { upsert: true, returnDocument: "after" },
  );
  res.json({ ...user.toObject(), admin: isAdmin({ ...req, user }) });
});
export default router;
