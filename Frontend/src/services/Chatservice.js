import api from "./api.js";

export async function getChats() {
  const response = await api.get("/api/ai");
  return response.data.chats;
}

export async function askCoach(question) {
  const response = await api.post("/api/ai", { question });
  return response.data.chat;
}

export async function deleteChat(id) {
  const response = await api.delete(`/api/ai/${id}`);
  return response.data;
}