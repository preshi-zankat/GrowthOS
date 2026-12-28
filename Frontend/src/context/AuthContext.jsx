import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  getMe,
  login as loginRequest,
  googleAuth as googleAuthRequest,
  logout as logoutRequest,
  logoutAll as logoutAllRequest,
  refreshToken as refreshTokenRequest,
  register as registerRequest,
  verifyEmail as verifyEmailRequest,
  getErrorMessage,
} from "../services/authService.js";
import { clearAccessToken, getAccessToken } from "../services/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const clearFeedback = useCallback(() => {
    setMessage("");
    setError(""); 
  }, []);

  const bootstrapAuth = useCallback(async () => {
    setLoading(true);

    try {
      if (getAccessToken()) {
        try {
          const data = await getMe();
          setUser(data.user);
          return;
        } catch {
          clearAccessToken();
        }
      }

      await refreshTokenRequest();
      const data = await getMe();
      setUser(data.user);
    } catch {
      clearAccessToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    bootstrapAuth();
  }, [bootstrapAuth]);

  const register = useCallback(async (payload) => {
    setActionLoading(true);
    clearFeedback();

    try {
      const data = await registerRequest(payload);
      setMessage(data.message || "Account created successfully");
      return data;
    } catch (err) {
      const errorMessage = getErrorMessage(err, "Registration failed");
      setError(errorMessage);
      throw err;
    } finally {
      setActionLoading(false);
    }
  }, [clearFeedback]);

  const login = useCallback(async (payload) => {
    setActionLoading(true);
    clearFeedback();

    try {
      const data = await loginRequest(payload);
      setUser(data.user);
      setMessage(data.message || "Logged in successfully");
      return data;
    } catch (err) {
      const errorMessage = getErrorMessage(err, "Login failed");
      setError(errorMessage);
      throw err;
    } finally {
      setActionLoading(false);
    }
  }, [clearFeedback]);

  const loginWithGoogle = useCallback(async (credential) => {
    setActionLoading(true);
    clearFeedback();

    try {
      const data = await googleAuthRequest({ credential });
      setUser(data.user);
      setMessage(data.message || "Logged in with Google successfully");
      return data;
    } catch (err) {
      const errorMessage = getErrorMessage(err, "Google sign-in failed");
      setError(errorMessage);
      throw err;
    } finally {
      setActionLoading(false);
    }
  }, [clearFeedback]);

  const verifyEmail = useCallback(async (payload) => {
    setActionLoading(true);
    clearFeedback();

    try {
      const data = await verifyEmailRequest(payload);
      setMessage(data.message || "Email verified successfully");
      return data;
    } catch (err) {
      const errorMessage = getErrorMessage(err, "Verification failed");
      setError(errorMessage);
      throw err;
    } finally {
      setActionLoading(false);
    }
  }, [clearFeedback]);

  const logout = useCallback(async () => {
    setActionLoading(true);
    clearFeedback();

    try {
      const data = await logoutRequest();
      setUser(null);
      setMessage(data.message || "Logged out successfully");
      return data;
    } catch (err) {
      clearAccessToken();
      setUser(null);
      const errorMessage = getErrorMessage(err, "Logout failed");
      setError(errorMessage);
      throw err;
    } finally {
      setActionLoading(false);
    }
  }, [clearFeedback]);

  const logoutAll = useCallback(async () => {
    setActionLoading(true);
    clearFeedback();

    try {
      const data = await logoutAllRequest();
      setUser(null);
      setMessage(data.message || "Logged out from all devices successfully");
      return data;
    } catch (err) {
      clearAccessToken();
      setUser(null);
      const errorMessage = getErrorMessage(err, "Logout failed");
      setError(errorMessage);
      throw err;
    } finally {
      setActionLoading(false);
    }
  }, [clearFeedback]);

  const value = useMemo(
    () => ({
      user,
      loading,
      actionLoading,
      message,
      error,
      isAuthenticated: Boolean(user),
      register,
      login,
      loginWithGoogle,
      verifyEmail,
      logout,
      logoutAll,
      clearFeedback,
      refreshSession: bootstrapAuth,
    }),
    [
      user,
      loading,
      actionLoading,
      message,
      error,
      register,
      login,
      loginWithGoogle,
      verifyEmail,
      logout,
      logoutAll,
      clearFeedback,
      bootstrapAuth,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
