import api from "./api.js";

export async function getGoals() {
  const response = await api.get("/api/goals");
  return response.data.goals;
}

export async function createGoal(payload) {
  const response = await api.post("/api/goals", payload);
  return response.data.goal;
}

export async function updateGoal(id, payload) {
  const response = await api.patch(`/api/goals/${id}`, payload);
  return response.data.goal;
}

export async function deleteGoal(id) {
  const response = await api.delete(`/api/goals/${id}`);
  return response.data;
}