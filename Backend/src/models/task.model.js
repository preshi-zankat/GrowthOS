import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    // Calendar day as the user sees it (YYYY-MM-DD), so timezones can't shift it.
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    time: { type: String, default: "" },
    priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },
    done: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const taskModel = mongoose.model("tasks", taskSchema);
export default taskModel;
