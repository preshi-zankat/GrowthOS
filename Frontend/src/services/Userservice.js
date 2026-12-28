import api from "./api.js";

export async function updateProfile(payload) {
  const response = await api.patch("/api/auth/profile", payload);
  return response.data.user;
}

export async function updateSettings(payload) {
  const response = await api.patch("/api/auth/settings", payload);
  return response.data.user;
}