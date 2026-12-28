import { GoogleLogin } from "@react-oauth/google";
import { useTheme } from "../context/ThemeContext";

/** Google sign-in plus divider. Renders nothing until a client id is configured. */
export default function GoogleButton({ text, onSuccess, onError }) {
  const { darkMode } = useTheme();
  if (!import.meta.env.VITE_GOOGLE_CLIENT_ID) return null;

  return (
    <>
      <div className="flex justify-center overflow-hidden">
        <GoogleLogin
          onSuccess={onSuccess}
          onError={onError}
          theme={darkMode ? "filled_black" : "outline"}
          shape="rectangular"
          text={text}
        />
      </div>
      <div className="my-6 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
      </div>
    </>
  );
}
