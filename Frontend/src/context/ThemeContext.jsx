import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";

const ThemeContext = createContext();
const darkQuery = "(prefers-color-scheme: dark)";
const textSizes = { small: "15px", default: "16px", large: "18px" };

// Builds accent shades for a custom hex colour, keeping text readable on it.
const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
const mix = (from, to, amount) => from.map((v, i) => v + (to[i] - v) * amount);
const luminance = (rgb) => {
  const [r, g, b] = rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const customShades = (hex, dark) => {
  const surface = dark ? [59, 66, 82] : [255, 255, 255];
  const away = dark ? [255, 255, 255] : [0, 0, 0];
  let accent = toRgb(hex);
  const soft = mix(surface, accent, dark ? 0.25 : 0.12);
  // Readable on the card surface and on the soft highlight.
  while (contrast(accent, surface) < 4.5 || contrast(accent, soft) < 4) accent = mix(accent, away, 0.05);
  return {
    "--accent": toHex(accent),
    "--accent-hover": toHex(mix(accent, away, 0.15)),
    "--on-accent": dark ? "#1d222c" : "#ffffff",
    "--soft": toHex(soft),
  };
};

const read = (key, fallback) => {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
};

const subscribe = (onChange) => {
  const media = window.matchMedia(darkQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => read("theme", "light"));
  const [accent, setAccent] = useState(() => read("accent", "cobalt"));
  const [textSize, setTextSize] = useState(() => read("text-size", "default"));
  const systemDark = useSyncExternalStore(subscribe, () => window.matchMedia(darkQuery).matches);
  const darkMode = theme === "system" ? systemDark : theme === "dark";

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", darkMode);
    root.dataset.accent = accent;
    const shades = /^#[0-9a-f]{6}$/i.test(accent) ? customShades(accent, darkMode) : null;
    ["--accent", "--accent-hover", "--on-accent", "--soft"].forEach((name) => {
      if (shades) root.style.setProperty(name, shades[name]);
      else root.style.removeProperty(name);
    });
    root.style.fontSize = textSizes[textSize] || textSizes.default;
    try {
      localStorage.setItem("theme", theme);
      localStorage.setItem("accent", accent);
      localStorage.setItem("text-size", textSize);
    } catch {
      // Preferences just won't be remembered.
    }
  }, [theme, darkMode, accent, textSize]);

  const setDarkMode = (dark) => setTheme(dark ? "dark" : "light");

  return (
    <ThemeContext.Provider value={{ darkMode, setDarkMode, theme, setTheme, accent, setAccent, textSize, setTextSize }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}