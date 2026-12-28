import api from "./api.js";

export async function getFocusSessions() {
  const response = await api.get("/api/focus");
  return response.data.sessions;
}

export async function createFocusSession(payload) {
  const response = await api.post("/api/focus", payload);
  return response.data.session;
}

export async function updateFocusSession(id, payload) {
  const response = await api.patch(`/api/focus/${id}`, payload);
  return response.data.session;
}

export async function deleteFocusSession(id) {
  const response = await api.delete(`/api/focus/${id}`);
  return response.data;
}