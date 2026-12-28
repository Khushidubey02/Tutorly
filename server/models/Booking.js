import { Schema, model } from "mongoose";
const ref = (modelName) => ({
  type: Schema.Types.ObjectId,
  ref: modelName,
  required: true,
});
const schema = new Schema(
  {
    studentId: ref("User"),
    tutorId: ref("User"),
    offerId: { ...ref("Message"), unique: true },
    subject: String,
    change: {
      type: new Schema(
        { date: String, timeSlot: String, by: Schema.Types.ObjectId },
        { _id: false },
      ),
    },
    review: {
      type: new Schema({ stars: Number, text: String }, { _id: false }),
    },
    orderId: { type: String, unique: true, sparse: true },
    paymentId: { type: String, unique: true, sparse: true },
    paidAt: Date,
    mode: { type: String, enum: ["online", "offline"] },
    agreedFee: Number,
    date: String,
    timeSlot: String,
    locationDetails: {
      type: new Schema(
        { label: String, lat: Number, lng: Number },
        { _id: false },
      ),
    },
    meetingRoomId: { type: String, unique: true, sparse: true },
    status: {
      type: String,
      enum: ["confirmed", "completed", "cancelled"],
      default: "confirmed",
    },
  },
  { timestamps: true },
);

schema.index(
  { tutorId: 1, date: 1, timeSlot: 1 },
  { unique: true, partialFilterExpression: { status: "confirmed" } },
);
schema.index({ studentId: 1, date: 1 });
export default model("Booking", schema);
