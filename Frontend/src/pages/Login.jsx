import AuthLayout from "../components/AuthLayout.jsx";
import GoogleButton from "../components/GoogleButton.jsx";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, loginWithGoogle, actionLoading, error, message, clearFeedback } = useAuth();
  const successMessage = location.state?.message || "";

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const handleChange = (event) => {
    clearFeedback();
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      await login(formData);
      const redirectTo = location.state?.from || "/dashboard";
      navigate(redirectTo, { replace: true });
    } catch (err) {
      if (err?.response?.data?.message === "Email not verified") {
        navigate(`/verify-email?email=${encodeURIComponent(formData.email)}`);
      }
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      await loginWithGoogle(credentialResponse.credential);
      const redirectTo = location.state?.from || "/dashboard";
      navigate(redirectTo, { replace: true });
    } catch {
      // error surfaced via AuthContext
    }
  };

  return (
    <AuthLayout>
      <h1 className="text-2xl font-bold">Welcome back</h1>
      <p className="mb-6 mt-1 text-sm text-muted">Sign in to continue your streak.</p>

      {(successMessage || message) && <p role="status" className="mb-4 rounded bg-soft px-3 py-2.5 text-sm">{successMessage || message}</p>}
      {error && <p role="alert" className="mb-4 rounded border border-danger px-3 py-2.5 text-sm text-danger">{error}</p>}

      <GoogleButton text="continue_with" onSuccess={handleGoogleSuccess} onError={clearFeedback} />

      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" type="email" name="email" autoComplete="email" value={formData.email} onChange={handleChange} required className="input" />
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input id="password" type="password" name="password" autoComplete="current-password" value={formData.password} onChange={handleChange} required className="input" />
        </div>
        <button type="submit" disabled={actionLoading} className="btn-primary w-full">
          {actionLoading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        New to GrowthOS?{" "}
        <Link to="/register" className="font-semibold text-accent hover:underline">Create an account</Link>
      </p>
    </AuthLayout>
  );
}
