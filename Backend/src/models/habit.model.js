import mongoose from "mongoose";

const habitSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      default: "",
    },
    category: {
      type: String,
      default: "Daily",
    },
    frequency: {
      type: String,
      default: "Daily",
    },
    status: {
      type: String,
      enum: ["active", "paused", "completed"],
      default: "active",
    },
    streak: {
      type: Number,
      default: 0,
    },
    completionRate: {
      type: Number,
      default: 0,
    },
    completedDates: {
      type: [Date],
      default: [],
    },
    target: {
      type: Number,
      default: 1,
    },
    color: {
      type: String,
      default: "#34D399",
    },
    icon: {
      type: String,
      default: "Sparkles",
    },
  },
  {
    timestamps: true,
  }
);

const habitModel = mongoose.model("habits", habitSchema);
export default habitModel;
