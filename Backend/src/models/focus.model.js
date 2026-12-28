import mongoose from "mongoose";

const focusSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: true,
    },
    mode: {
      type: String,
      enum: ["pomodoro", "custom"],
      default: "pomodoro",
    },
    duration: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["completed", "paused", "active"],
      default: "completed",
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    endedAt: {
      type: Date,
    },
    notes: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

const focusSessionModel = mongoose.model("focussessions", focusSessionSchema);
export default focusSessionModel;
