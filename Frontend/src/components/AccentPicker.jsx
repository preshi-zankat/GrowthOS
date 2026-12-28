import { useState } from "react";
import { Check, Pipette } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

// The first five have their own styles in index.css; the rest are plain hex values.
const presets = [
  ["cobalt", "Cobalt", "#1f4fe0"], ["teal", "Teal", "#0f766e"], ["violet", "Violet", "#6d3fd9"], ["rose", "Rose", "#c0245a"], ["orange", "Orange", "#b4470f"],
  ["#0369a1", "Sky", "#0369a1"], ["#4338ca", "Indigo", "#4338ca"], ["#15803d", "Green", "#15803d"], ["#b91c1c", "Red", "#b91c1c"], ["#a21caf", "Magenta", "#a21caf"],
  ["#854d0e", "Coffee", "#854d0e"], ["#475569", "Slate", "#475569"],
];
const isHex = (value) => /^#[0-9a-f]{6}$/i.test(value);

export default function AccentPicker() {
  const { accent, setAccent } = useTheme();
  const custom = isHex(accent) && !presets.some(([value]) => value === accent);
  const current = presets.find(([value]) => value === accent)?.[2] || (isHex(accent) ? accent : presets[0][2]);
  const [typed, setTyped] = useState(null);

  function type(value) {
    const hex = value.startsWith("#") ? value : `#${value}`;
    setTyped(value);
    if (isHex(hex)) setAccent(hex.toLowerCase());
  }

  function pick(value) {
    setTyped(null);
    setAccent(value);
  }

  return (
    <div>
      <span className="label">Accent colour</span>
      <div className="flex flex-wrap gap-3">
        {presets.map(([value, name, color]) => (
          <button type="button" key={value} aria-label={name} title={name} aria-pressed={accent === value} onClick={() => pick(value)} className="flex h-11 w-11 items-center justify-center rounded-full text-white" style={{ background: color }}>
            {accent === value && <Check size={20} />}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="btn-outline relative cursor-pointer focus-within:border-accent">
          <Pipette size={16} /> Pick any colour
          <input type="color" aria-label="Pick any colour" value={current} onChange={(e) => pick(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
        </label>
        <input aria-label="Colour code" value={typed ?? current} onChange={(e) => type(e.target.value)} onBlur={() => setTyped(null)} maxLength={7} spellCheck={false} className="input w-32 font-mono" />
        {custom && <span className="flex items-center gap-2 text-sm text-muted"><span className="h-5 w-5 rounded-full" style={{ background: accent }} /> Custom colour on</span>}
      </div>
      <p className="mt-2 text-xs text-muted">Very light or very dark colours are adjusted a little so text stays readable.</p>
    </div>
  );
}