import { Schema, model } from "mongoose";
const ref = (modelName) => ({
  type: Schema.Types.ObjectId,
  ref: modelName,
  required: true,
});
const schema = new Schema(
  {
    userId: { ...ref("User"), unique: true },
    bio: String,
    subjects: [String],
    hourlyRate: Number,
    mode: { type: String, enum: ["online", "offline", "both"] },
    city: String,
    location: {
      type: new Schema(
        { type: { type: String, enum: ["Point"] }, coordinates: [Number] },
        { _id: false },
      ),
    },
    availability: [{ day: String, startTime: String, endTime: String }],
    reviewCount: { type: Number, default: 0 },
    rating: { type: Number, default: 5 },
  },
  { timestamps: true },
);

schema.index({ location: "2dsphere" });
schema.index({ subjects: 1, mode: 1, hourlyRate: 1 });
schema.index({ city: 1, hourlyRate: 1 });
export default model("TutorProfile", schema);
