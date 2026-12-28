import mongoose from "mongoose";

const resourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    link: { type: String, default: "" },
  },
  { _id: false }
);

const skillSchema = new mongoose.Schema(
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
    level: {
      type: String,
      enum: ["beginner", "intermediate", "advanced"],
      default: "beginner",
    },
    targetHours: {
      type: Number,
      default: 10,
    },
    completedHours: {
      type: Number,
      default: 0,
    },
    progress: {
      type: Number,
      default: 0,
    },
    resources: {
      type: [resourceSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ["active", "paused", "completed"],
      default: "active",
    },
    color: {
      type: String,
      default: "#F59E0B",
    },
  },
  {
    timestamps: true,
  }
);

const skillModel = mongoose.model("skills", skillSchema);
export default skillModel;
