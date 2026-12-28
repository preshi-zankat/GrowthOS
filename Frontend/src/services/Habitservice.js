import api from "./api.js";

export async function getHabits() {
  const response = await api.get("/api/habits");
  return response.data.habits;
}

export async function createHabit(payload) {
  const response = await api.post("/api/habits", payload);
  return response.data.habit;
}

export async function updateHabit(id, payload) {
  const response = await api.patch(`/api/habits/${id}`, payload);
  return response.data.habit;
}

export async function deleteHabit(id) {
  const response = await api.delete(`/api/habits/${id}`);
  return response.data;
}

export async function checkInHabit(id) {
  const response = await api.post(`/api/habits/${id}/check-in`);
  return response.data.habit;
}