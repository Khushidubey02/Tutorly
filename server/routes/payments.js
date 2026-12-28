import { Router } from "express";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import Booking from "../models/Booking.js";
import { fail } from "../middleware/authMiddleware.js";
import { notify } from "./lessons.js";
const router = Router();
export function enabled() {
  return !!(
    process.env.RAZORPAY_KEY_ID?.startsWith("rzp_test_") &&
    process.env.RAZORPAY_KEY_SECRET
  );
}
async function gateway(path, body) {
  if (!enabled()) fail(503, "Test checkout is disabled");
  const token = Buffer.from(
    process.env.RAZORPAY_KEY_ID + ":" + process.env.RAZORPAY_KEY_SECRET,
  ).toString("base64");
  const response = await fetch("https://api.razorpay.com/v1/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Basic " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(9000),
  });
  if (!response.ok) fail(502, "Payment provider unavailable. Try again.");
  return response.json();
}
router.post("/:id/order", async (req, res) => {
  if (!enabled()) fail(503, "Test checkout is disabled");
  const filter = {
    _id: req.params.id,
    studentId: req.user.id,
    status: { $ne: "cancelled" },
    paidAt: { $exists: false },
  };
  let b = await Booking.findOne(filter);
  if (!b) fail(409, "No unpaid booking found");
  const amount = Math.round(b.agreedFee * 100);
  if (!b.orderId) {
    const order = await gateway("orders", {
      amount,
      currency: "INR",
      receipt: b.id,
    });
    b = await Booking.findOneAndUpdate(
      { ...filter, orderId: { $exists: false } },
      { $set: { orderId: order.id } },
      { returnDocument: "after" },
    );
    if (!b) fail(409, "Order changed. Refresh before continuing.");
  }
  res.json({
    key: process.env.RAZORPAY_KEY_ID,
    order_id: b.orderId,
    amount,
    currency: "INR",
  });
});
router.post("/:id/verify", async (req, res) => {
  if (!enabled()) fail(503, "Test checkout is disabled");
  const b = await Booking.findOne({
    _id: req.params.id,
    studentId: req.user.id,
    orderId: { $exists: true },
  });
  if (!b) fail(404, "Order unavailable");
  const { razorpay_payment_id: id, razorpay_signature: sig } = z
    .object({
      razorpay_payment_id: z.string().regex(/^pay_[a-zA-Z0-9]+$/),
      razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/),
    })
    .parse(req.body);
  const expected = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(b.orderId + "|" + id)
    .digest();
  if (!timingSafeEqual(expected, Buffer.from(sig, "hex")))
    fail(400, "Invalid payment signature");
  await record(req, b, await gateway("payments/" + id));
  res.sendStatus(204);
});
async function record(req, b, p) {
  if (
    p.status !== "captured" ||
    p.order_id !== b.orderId ||
    p.currency !== "INR" ||
    p.amount !== Math.round(b.agreedFee * 100)
  )
    fail(409, "Payment not captured for this order");
  await Booking.updateOne(
    { _id: b.id, paidAt: { $exists: false } },
    { $set: { paymentId: p.id, paidAt: new Date() } },
  );
  notify(req, b);
}
router.post("/:id/check", async (req, res) => {
  const b = await Booking.findOne({
    _id: req.params.id,
    studentId: req.user.id,
    orderId: { $exists: true },
  });
  if (!b) fail(404, "Order unavailable");
  const { items } = await gateway("orders/" + b.orderId + "/payments");
  const captured = items.find((p) => p.status === "captured");
  if (!captured) fail(409, "No captured payment yet");
  await record(req, b, captured);
  res.sendStatus(204);
});
export default router;
