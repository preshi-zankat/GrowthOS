import api from "./api.js";

export async function getSkills() {
  const response = await api.get("/api/skills");
  return response.data.skills;
}

export async function createSkill(payload) {
  const response = await api.post("/api/skills", payload);
  return response.data.skill;
}

export async function updateSkill(id, payload) {
  const response = await api.patch(`/api/skills/${id}`, payload);
  return response.data.skill;
}

export async function deleteSkill(id) {
  const response = await api.delete(`/api/skills/${id}`);
  return response.data;
}