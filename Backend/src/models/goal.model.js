import mongoose from "mongoose";

const milestoneSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    dueDate: { type: Date },
    completed: { type: Boolean, default: false },
  },
  { _id: false }
);

const goalSchema = new mongoose.Schema(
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
      default: "Other",
      trim: true,
      maxlength: 30,
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
    deadline: {
      type: Date,
    },
    status: {
      type: String,
      enum: ["active", "completed", "paused", "archived"],
      default: "active",
    },
    progress: {
      type: Number,
      default: 0,
    },
    milestones: {
      type: [milestoneSchema],
      default: [],
    },
    color: {
      type: String,
      default: "#60A5FA",
    },
  },
  {
    timestamps: true,
  }
);

const goalModel = mongoose.model("goals", goalSchema);
export default goalModel;