import AuthLayout from "../components/AuthLayout";
import { useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function VerifyEmail() {
  const inputs = useRef([]);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const email = searchParams.get("email") || "";
  const { verifyEmail, actionLoading, error, message, clearFeedback } = useAuth();
  const [otpValues, setOtpValues] = useState(Array(6).fill(""));
 
  const handleChange = (event, index) => {
    clearFeedback();
    const value = event.target.value.replace(/\D/g, "").slice(-1);

    setOtpValues((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });

    if (value && index < 5) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (event, index) => {
    if (event.key === "Backspace" && !otpValues[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!email) {
      return;
    }

    const otp = otpValues.join("");

    try {
      await verifyEmail({ email, otp });
      navigate("/login", {
        replace: true,
        state: { message: "Email verified. You can sign in now." },
      });
    } catch {
      // Error message is handled in AuthContext
    }
  };

  const handlePaste = (event) => {
    const digits = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!digits) return;
    event.preventDefault();
    clearFeedback();
    setOtpValues(Array.from({ length: 6 }, (_, i) => digits[i] || ""));
    inputs.current[Math.min(digits.length, 5)]?.focus();
  };

  const handleResend = () => {
    clearFeedback();
    navigate("/register");
  };

  return (
    <AuthLayout>
      <h1 className="text-2xl font-bold">Verify your email</h1>
      <p className="mb-6 mt-1 break-words text-sm text-muted">
        Enter the 6-digit code we sent to {email ? <strong className="text-ink">{email}</strong> : "your email"}.
      </p>

      {message && <p role="status" className="mb-4 rounded bg-soft px-3 py-2.5 text-sm">{message}</p>}
      {error && <p role="alert" className="mb-4 rounded border border-danger px-3 py-2.5 text-sm text-danger">{error}</p>}
      {!email && <p className="mb-4 rounded bg-soft px-3 py-2.5 text-sm">No email address found. Please register first.</p>}

      <form onSubmit={handleSubmit}>
        <div className="mb-6 grid grid-cols-6 gap-2" onPaste={handlePaste}>
          {otpValues.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                inputs.current[index] = el;
              }}
              aria-label={`Digit ${index + 1}`}
              inputMode="numeric"
              autoComplete={index === 0 ? "one-time-code" : "off"}
              maxLength={1}
              value={digit}
              onChange={(event) => handleChange(event, index)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className="input h-12 px-0 text-center text-xl font-semibold"
            />
          ))}
        </div>
        <button type="submit" disabled={actionLoading || !email || otpValues.some((d) => !d)} className="btn-primary w-full">
          {actionLoading ? "Verifying..." : "Verify and continue"}
        </button>
      </form>

      <div className="mt-6 flex flex-wrap justify-between gap-2 text-sm">
        <button type="button" onClick={handleResend} disabled={actionLoading} className="font-semibold text-accent">
          Register again
        </button>
        <Link to="/login" className="text-muted">Back to sign in</Link>
      </div>
    </AuthLayout>
  );
}
