import AuthLayout from "../components/AuthLayout.jsx";
import { Link, useNavigate } from "react-router-dom";
import GoogleButton from "../components/GoogleButton.jsx";
import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";

export default function Register() {
  const navigate = useNavigate();
  const { register, loginWithGoogle, actionLoading, error, message, clearFeedback } = useAuth();

  const [formData, setFormData] = useState({
    username: "",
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
      await register(formData);
      navigate(`/verify-email?email=${encodeURIComponent(formData.email)}`);
    } catch {
      // Error message is handled in AuthContext
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      await loginWithGoogle(credentialResponse.credential);
      navigate("/dashboard", { replace: true });
    } catch {
      // error surfaced via AuthContext
    }
  };

  return (
    <AuthLayout>
      <h1 className="text-2xl font-bold">Create your account</h1>
      <p className="mb-6 mt-1 text-sm text-muted">Start tracking habits and goals today.</p>

      {message && <p role="status" className="mb-4 rounded bg-soft px-3 py-2.5 text-sm">{message}</p>}
      {error && <p role="alert" className="mb-4 rounded border border-danger px-3 py-2.5 text-sm text-danger">{error}</p>}

      <GoogleButton text="signup_with" onSuccess={handleGoogleSuccess} onError={clearFeedback} />

      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="username" className="label">Name</label>
          <input id="username" type="text" name="username" autoComplete="username" value={formData.username} onChange={handleChange} required className="input" />
        </div>
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" type="email" name="email" autoComplete="email" value={formData.email} onChange={handleChange} required className="input" />
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input id="password" type="password" name="password" autoComplete="new-password" value={formData.password} onChange={handleChange} required minLength={6} className="input" />
        </div>
        <button type="submit" disabled={actionLoading} className="btn-primary w-full">
          {actionLoading ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-accent hover:underline">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
