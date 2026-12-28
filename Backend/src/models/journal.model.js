import mongoose from "mongoose";

const journalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: true,
    },
    title: {
      type: String,
      default: "Daily reflection",
    },
    content: {
      type: String,
      required: true,
    },
    mood: {
      type: String,
      enum: ["happy", "motivated", "neutral", "stressed", "reflective", "anxious"],
      default: "reflective",
    },
    tags: {
      type: [String],
      default: [],
    },
    entryDate: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

const journalModel = mongoose.model("journals", journalSchema);
export default journalModel;
