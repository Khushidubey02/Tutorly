import { Schema, model } from "mongoose";

const schema = new Schema(
  {
    firebaseUid: { type: String, unique: true, required: true },
    name: String,
    email: String,
    role: { type: String, enum: ["student", "tutor"], required: true },
    avatar: String,
    phone: String,
    suspended: { type: Boolean, default: false },
    verified: { type: Boolean, default: false },
    favorites: [{ type: Schema.Types.ObjectId, ref: "TutorProfile" }],
  },
  { timestamps: true },
);

export default model("User", schema);
