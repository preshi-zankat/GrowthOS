import api, { clearAccessToken, setAccessToken } from "./api.js";

function extractAccessToken(data) {
  return data.accessToken || data.token || null;
} 

export async function register({ username, email, password }) {
  const response = await api.post("/api/auth/register", {
    username,
    email,
    password,
  });

  return response.data;
}

export async function login({ email, password }) {
  const response = await api.post("/api/auth/login", { email, password });
  const accessToken = extractAccessToken(response.data);

  if (accessToken) {
    setAccessToken(accessToken);
  }

  return response.data;
}

export async function googleAuth({ credential }) {
  const response = await api.post("/api/auth/google", { credential });
  const accessToken = extractAccessToken(response.data);

  if (accessToken) {
    setAccessToken(accessToken);
  }

  return response.data;
}

export async function verifyEmail({ email, otp }) {
  const response = await api.post("/api/auth/verify-email", { email, otp });
  return response.data;
}

export async function getMe() {
  const response = await api.get("/api/auth/get-me");
  return response.data;
}

export async function refreshToken() {
  const response = await api.get("/api/auth/refresh-token");
  const accessToken = extractAccessToken(response.data);

  if (accessToken) {
    setAccessToken(accessToken);
  }

  return response.data;
}

export async function logout() {
  try {
    const response = await api.get("/api/auth/logout");
    return response.data;
  } finally {
    clearAccessToken();
  }
}

export async function logoutAll() {
  try {
    const response = await api.get("/api/auth/logout-all");
    return response.data;
  } finally {
    clearAccessToken();
  }
}

export function getErrorMessage(error, fallback = "Something went wrong") {
  return error?.response?.data?.message || error?.message || fallback;
}
