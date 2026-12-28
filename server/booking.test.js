import account from "./routes/account.js";
import admin from "./routes/admin.js";
import payments from "./routes/payments.js";
import lessons from "./routes/lessons.js";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { MongoMemoryReplSet } from "mongodb-memory-server-core";
import mongoose from "mongoose";
import request from "supertest";
import express from "express";
import tutors from "./routes/tutorRoutes.js";
import { seed } from "./seed.js";
import connect from "./config/db.js";
import { decide } from "./routes/bookingRoutes.js";
import Conversation from "./models/Conversation.js";
import Message from "./models/Message.js";
import Booking from "./models/Booking.js";
import { Server } from "socket.io";
import { io } from "socket.io-client";
import { once } from "node:events";
import firebase from "./config/firebaseAdmin.js";
import sockets from "./sockets/socketHandler.js";
import chatRoutes from "./routes/chatRoutes.js";
import bookings from "./routes/bookingRoutes.js";
import User from "./models/User.js";
import { verify, onboarded } from "./middleware/authMiddleware.js";
test("seed, radius search, authorization and concurrent booking", async (t) => {
  const db = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  t.after(async () => {
    await mongoose.disconnect();
    await db.stop();
  });
  process.env.MONGODB_URI = db.getUri();
  await connect();
  await seed();
  await seed();
  const app = express().use(tutors);
  assert.equal((await request(app).get("/")).body.length, 6);
  const { body } = await request(app)
    .get("/?lat=12.978&lng=77.641&radiusKm=1&mode=offline&subject=math")
    .expect(200);
  assert.equal(body.length, 1);
  const tutorId = body[0].userId._id;
  const offers = [];
  for (let i = 0; i < 2; i++) {
    const studentId = new mongoose.Types.ObjectId();
    const chat = await Conversation.create({
      studentId,
      tutorId,
      participants: [studentId, tutorId],
    });
    const offer = await Message.create({
      conversationId: chat.id,
      senderId: studentId,
      type: "offer",
      offerDetails: {
        mode: "online",
        subject: "Math",
        proposedFee: 500,
        date: "2099-01-01",
        timeSlot: "10:00",
      },
    });
    await assert.rejects(decide(studentId, offer.id, true), { status: 409 });
    await assert.rejects(
      decide(new mongoose.Types.ObjectId(), offer.id, true),
      { status: 403 },
    );
    offers.push(offer.id);
  }
  const results = await Promise.allSettled(
    offers.map((id) => decide(tutorId, id, true)),
  );
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(await Booking.countDocuments(), 1);
  assert.ok((await Booking.findOne()).meetingRoomId);
  assert.equal(
    await Message.countDocuments({ "offerDetails.status": "pending" }),
    1,
  );
  await t.test(
    "private chat and live offline confirmation",
    { timeout: 15000 },
    async (t) => {
      t.mock.method(firebase, "verifyIdToken", async (uid) => ({
        uid,
        exp: Date.now() / 1000 + 120,
      }));
      await User.create({
        firebaseUid: "student",
        role: "student",
        name: "Aditi",
      });
      const api = express()
        .use(express.json(), verify, onboarded)
        .use("/chat", chatRoutes)
        .use("/account", account)
        .use("/admin", admin)
        .use("/payments", payments)
        .use("/bookings", lessons, bookings)
        .use((err, req, res, next) =>
          res.status(err.status || 500).json({ error: err.message }),
        );
      const http = api.listen(0, "127.0.0.1");
      await once(http, "listening");
      const hub = new Server(http);
      api.set("io", hub);
      sockets(hub);
      const client = io("http://127.0.0.1:" + http.address().port, {
        auth: { token: "student" },
      });
      t.after(() => {
        client.close();
        hub.close();
      });
      await once(client, "connect");
      const post = (path, data, uid = "student") =>
        request(http)
          .post(path)
          .set("Authorization", "Bearer " + uid)
          .send(data);
      const room = (await post("/chat", { tutorId }).expect(200)).body._id;
      assert.equal(
        await client.emitWithAck(
          "join",
          new mongoose.Types.ObjectId().toString(),
        ),
        false,
      );
      assert.equal(await client.emitWithAck("join", room), true);
      const path = "/chat/" + room + "/messages";
      await post(path, { type: "text", text: "Hello" }).expect(201);
      const locationDetails = { lat: 12, lng: 77, label: "Library" };
      await post(path, { type: "location", locationDetails }).expect(201);
      const proposal = {
        type: "offer",
        locationDetails,
        offerDetails: {
          mode: "offline",
          date: "2099-01-02",
          timeSlot: "12:00",
          subject: "Physics",
          proposedFee: 600,
        },
      };
      const tutor = (await User.findById(tutorId)).firebaseUid;
      const offer = (await post(path, proposal, tutor).expect(201)).body;
      const accepted = new Promise((resolve) =>
        client.on("message", (m) => {
          if (m.offerDetails?.status === "accepted") resolve(m._id);
        }),
      );
      const result = await post("/bookings/confirm", {
        offerId: offer._id,
      }).expect(200);
      assert.deepEqual(result.body.booking.locationDetails, locationDetails);
      assert.equal(result.body.booking.meetingRoomId, undefined);
      assert.equal(await accepted, offer._id);
      const booking = result.body.booking;
      const lesson = "/bookings/" + booking._id;
      const change = lesson + "/change";
      await post(change, {
        action: "request",
        date: "2099-01-03",
        timeSlot: "13:00",
      }).expect(204);
      await post(change, { action: "accept" }).expect(403);
      await post(change, { action: "accept" }, tutor).expect(204);
      assert.equal((await Booking.findById(booking._id)).date, "2099-01-03");
      await post(lesson + "/review", { stars: 5, text: "Early" }).expect(400);
      await post(change, { action: "cancel" }, tutor).expect(204);
      assert.equal((await Booking.findById(booking._id)).status, "cancelled");
      await request(http)
        .get("/admin")
        .set("Authorization", "Bearer student")
        .expect(403);
      process.env.ADMIN_UIDS = "student";
      await request(http)
        .patch("/admin/users/" + tutorId)
        .set("Authorization", "Bearer student")
        .send({ field: "verified", value: true })
        .expect(204);
      assert.equal((await User.findById(tutorId)).verified, true);
      delete process.env.ADMIN_UIDS;
      await request(http)
        .put("/account/favorites/" + body[0]._id)
        .set("Authorization", "Bearer student")
        .send({ saved: true })
        .expect(204);
      const fav = await request(http)
        .get("/account/favorites")
        .set("Authorization", "Bearer student")
        .expect(200);
      assert.equal(fav.body.length, 1);
      const past = await Booking.create({
        studentId: booking.studentId,
        tutorId,
        offerId: new mongoose.Types.ObjectId(),
        agreedFee: 600,
        date: "2020-10-11",
        timeSlot: "09:00",
      });
      const review = "/bookings/" + past.id + "/review";
      await post(review, { stars: 4, text: "Good" }).expect(204);
      await post(review, { stars: 1, text: "Duplicate" }).expect(409);
      assert.equal((await request(app).get("/" + body[0]._id)).body.rating, 4);
      const payment = "/payments/" + past.id;
      process.env.RAZORPAY_KEY_ID = "rzp_test_mock";
      process.env.RAZORPAY_KEY_SECRET = "mock";
      t.mock.method(globalThis, "fetch", async (url, opts) => {
        if (url.endsWith("/orders")) {
          assert.equal(JSON.parse(opts.body).amount, 60000);
          return Response.json({ id: "order_test" });
        }
        return Response.json({
          id: "pay_test",
          order_id: "order_test",
          amount: 60000,
          currency: "INR",
          status: "captured",
        });
      });
      await post(payment + "/order", {}, tutor).expect(409);
      await post(payment + "/order", {}).expect(200);
      const receipt = {
        razorpay_payment_id: "pay_test",
        razorpay_signature: "0".repeat(64),
      };
      await post(payment + "/verify", receipt).expect(400);
      receipt.razorpay_signature = createHmac("sha256", "mock")
        .update("order_test|pay_test")
        .digest("hex");
      await post(payment + "/verify", receipt).expect(204);
      assert.equal((await Booking.findById(past.id)).paymentId, "pay_test");
      await post(payment + "/order", {}).expect(409);
    },
  );
});
