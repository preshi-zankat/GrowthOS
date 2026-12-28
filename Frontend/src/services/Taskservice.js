import api from "./api.js";

export async function getTasks() {
  const response = await api.get("/api/tasks");
  return response.data.tasks;
}

export async function createTask(payload) {
  const response = await api.post("/api/tasks", payload);
  return response.data.task;
}

export async function updateTask(id, payload) {
  const response = await api.patch(`/api/tasks/${id}`, payload);
  return response.data.task;
}

export async function deleteTask(id) {
  const response = await api.delete(`/api/tasks/${id}`);
  return response.data;
}
