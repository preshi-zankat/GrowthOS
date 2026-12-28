// Habit check-ins are stored by the API as UTC calendar days.
export const dayKey = (date) => new Date(date).toISOString().slice(0, 10);
export const localKey = (date) => new Date(date).toLocaleDateString("en-CA");

export function lastDayKeys(count) {
  return Array.from({ length: count }, (_, i) => dayKey(Date.now() - (count - 1 - i) * 86400000));
}

export function lastLocalDays(count) {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (count - 1 - i));
    return d;
  });
}

export const weekday = (key) =>
  new Date(key).toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" });

export const shortDate = (date) =>
  new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export const isDoneToday = (habit) =>
  (habit.completedDates || []).some((d) => dayKey(d) === dayKey(Date.now()));

/** Focus minutes for each of the last 7 local days. */
export function focusByDay(sessions) {
  return lastLocalDays(7).map((day) => ({
    label: day.toLocaleDateString("en-IN", { weekday: "short" }),
    value: sessions
      .filter((s) => localKey(s.endedAt || s.startedAt) === localKey(day))
      .reduce((sum, s) => sum + (s.duration || 0), 0),
  }));
}

export function formatMinutes(total) {
  const h = Math.floor(total / 60);
  const m = Math.round(total % 60);
  return h ? `${h}h ${m}m` : `${m}m`;
}
