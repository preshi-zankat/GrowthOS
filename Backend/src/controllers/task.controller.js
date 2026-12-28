import Task from "../models/task.model.js";

const FIELDS = ["title", "date", "time", "priority", "done"];

// Only these fields may come from the client (never `user` or `_id`).
function pick(body = {}) {
  return Object.fromEntries(FIELDS.filter((key) => body[key] !== undefined).map((key) => [key, body[key]]));
}

function fail(res, error, fallback) {
  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({ message: "Please check the task details" });
  }
  console.error(fallback, error);
  return res.status(500).json({ message: fallback });
}

export async function getTasks(req, res) {
  try {
    const tasks = await Task.find({ user: req.user._id }).sort({ date: 1, time: 1, createdAt: 1 });
    return res.json({ tasks });
  } catch (error) {
    return fail(res, error, "Unable to fetch tasks");
  }
}

export async function createTask(req, res) {
  try {
    const task = await Task.create({ ...pick(req.body), user: req.user._id });
    return res.status(201).json({ task });
  } catch (error) {
    return fail(res, error, "Unable to create task");
  }
}

export async function updateTask(req, res) {
  try {
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      pick(req.body),
      { new: true, runValidators: true }
    );
    if (!task) return res.status(404).json({ message: "Task not found" });
    return res.json({ task });
  } catch (error) {
    return fail(res, error, "Unable to update task");
  }
}

export async function deleteTask(req, res) {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!task) return res.status(404).json({ message: "Task not found" });
    return res.json({ message: "Task deleted" });
  } catch (error) {
    return fail(res, error, "Unable to delete task");
  }
}
