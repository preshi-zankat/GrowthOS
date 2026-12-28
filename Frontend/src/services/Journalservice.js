import api from "./api.js";

export async function getJournalEntries() {
  const response = await api.get("/api/journals");
  return response.data.entries;
}

export async function createJournalEntry(payload) {
  const response = await api.post("/api/journals", payload);
  return response.data.entry;
}

export async function updateJournalEntry(id, payload) {
  const response = await api.patch(`/api/journals/${id}`, payload);
  return response.data.entry;
}

export async function deleteJournalEntry(id) {
  const response = await api.delete(`/api/journals/${id}`);
  return response.data;
}