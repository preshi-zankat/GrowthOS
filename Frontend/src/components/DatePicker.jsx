import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { localKey, shortDate } from "../utils/dates.js";

const weekdays = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const toDate = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const fromToday = (days, months = 0) => {
  const now = new Date();
  return localKey(new Date(now.getFullYear(), now.getMonth() + months, now.getDate() + days));
};
const quick = [["Today", fromToday(0)], ["Tomorrow", fromToday(1)], ["In 1 week", fromToday(7)], ["In 3 months", fromToday(0, 3)]];

/** Date field with a calendar pop-up. Value and onChange use "YYYY-MM-DD" strings. */
export default function DatePicker({ value = "", onChange, label, placeholder = "Pick a date", clearable = true, className = "" }) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => new Date());
  const key = value ? value.slice(0, 10) : "";
  const today = localKey(new Date());

  useEffect(() => {
    if (!open) return undefined;
    // Escape closes only the calendar, not a dialog behind it.
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);

  function show() {
    const base = key ? toDate(key) : new Date();
    setMonth(new Date(base.getFullYear(), base.getMonth(), 1));
    setOpen(true);
  }

  function pick(next) {
    onChange(next);
    setOpen(false);
  }

  const move = (step) => setMonth(new Date(month.getFullYear(), month.getMonth() + step, 1));
  const blanks = (month.getDay() + 6) % 7;
  const total = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();

  return (
    <>
      <button type="button" onClick={show} aria-label={`${label}: ${key ? shortDate(toDate(key)) : "not set"}`} className={`input flex items-center gap-2 text-left ${className}`}>
        <CalendarDays size={16} className="shrink-0 text-accent" />
        <span className={`truncate ${key ? "font-medium" : "text-muted"}`}>{key ? shortDate(toDate(key)) : placeholder}</span>
      </button>

      {open && createPortal(
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 sm:items-center sm:p-4">
          <div className="absolute inset-0" onClick={() => setOpen(false)} />
          <div role="dialog" aria-modal="true" aria-label={label} className="card relative max-h-[95dvh] w-full max-w-sm overflow-y-auto rounded-2xl shadow-2xl">
            <div className="flex items-center justify-between gap-3 bg-accent px-5 py-4 text-on-accent">
              <div>
                <p className="text-xs opacity-80">{label}</p>
                <p className="text-2xl font-bold">
                  {key ? toDate(key).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }) : "No date"}
                </p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close calendar" className="rounded-full p-2 hover:bg-white/20"><X size={18} /></button>
            </div>

            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between">
                <button type="button" onClick={() => move(-1)} aria-label="Previous month" className="icon-btn"><ChevronLeft size={18} /></button>
                <p aria-live="polite" className="font-semibold">{month.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</p>
                <button type="button" onClick={() => move(1)} aria-label="Next month" className="icon-btn"><ChevronRight size={18} /></button>
              </div>

              <div className="grid grid-cols-7 place-items-center gap-y-1">
                {weekdays.map((d) => <span key={d} className="py-1 text-xs font-semibold text-muted">{d}</span>)}
                {Array.from({ length: blanks }, (_, i) => <span key={`blank-${i}`} />)}
                {Array.from({ length: total }, (_, i) => {
                  const day = localKey(new Date(month.getFullYear(), month.getMonth(), i + 1));
                  const selected = day === key;
                  return (
                    <button
                      type="button" key={day} onClick={() => pick(day)} aria-label={shortDate(toDate(day))} aria-pressed={selected}
                      className={`h-10 w-10 rounded-full text-sm tabular-nums ${selected ? "bg-accent font-bold text-on-accent" : day === today ? "border-2 border-accent font-bold text-accent hover:bg-soft" : "hover:bg-soft"}`}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-2 border-t border-line pt-3">
                {quick.map(([name, next]) => (
                  <button type="button" key={name} onClick={() => pick(next)} className="chip normal-case">{name}</button>
                ))}
                {clearable && key && <button type="button" onClick={() => pick("")} className="chip normal-case text-danger">Clear</button>}
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}