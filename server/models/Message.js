import { Schema, model } from "mongoose";
const ref = (modelName) => ({
  type: Schema.Types.ObjectId,
  ref: modelName,
  required: true,
});
const schema = new Schema(
  {
    conversationId: ref("Conversation"),
    senderId: ref("User"),
    type: { type: String, enum: ["text", "offer", "location"] },
    text: String,
    offerDetails: {
      type: new Schema(
        {
          subject: String,
          mode: { type: String, enum: ["online", "offline"] },
          proposedFee: Number,
          date: String,
          timeSlot: String,
          status: {
            type: String,
            enum: ["pending", "accepted", "rejected"],
            default: "pending",
          },
        },
        { _id: false },
      ),
    },
    locationDetails: {
      type: new Schema(
        { label: String, lat: Number, lng: Number },
        { _id: false },
      ),
    },
  },
  { timestamps: true },
);

schema.index({ conversationId: 1, createdAt: 1 });
export default model("Message", schema);
