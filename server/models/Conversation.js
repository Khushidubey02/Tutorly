import { Schema, model } from "mongoose";
const ref = (modelName) => ({
  type: Schema.Types.ObjectId,
  ref: modelName,
  required: true,
});
const schema = new Schema(
  {
    participants: { type: [ref("User")], validate: (a) => a.length === 2 },
    studentId: ref("User"),
    tutorId: ref("User"),
    lastMessage: String,
  },
  { timestamps: true },
);

schema.index({ studentId: 1, tutorId: 1 }, { unique: true });
schema.index({ participants: 1, updatedAt: -1 });
export default model("Conversation", schema);
