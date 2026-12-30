import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./AuthContext.jsx";
import { FocusContext, clock } from "./focusStore.js";
import { createFocusSession } from "../services/Focusservice.js";
import { readStore, writeStore } from "../utils/storage.js";
import { chime, startAmbient } from "../utils/sound.js";

const idle = (minutes, note = "") => ({
  status: "idle", phase: "focus", minutes, total: minutes * 60, left: minutes * 60,
  endsAt: 0, startedAt: null, note, finished: false,
});

function notify(text) {
  try {
    if ("Notification" in window && Notification.permission === "granted") new Notification("GrowthOS", { body: text });
  } catch {
    // Some mobile browsers don't allow page notifications.
  }
}

/**
 * Keeps the focus timer alive across pages. Time is measured from a saved end
 * time, so it stays correct in background tabs and after a reload.
 */
export default function FocusProvider({ children }) {
  const { user } = useAuth();
  const key = `focus-timer:${user?.email}`;
  const unsavedKey = `focus-unsaved:${user?.email}`;

  // A refresh also clears the "session done" notice.
  const [timer, setTimer] = useState(() => ({ ...(readStore(key) || idle(25)), finished: false }));
  const [now, setNow] = useState(() => Date.now());
  const [sound, setSoundState] = useState(() => readStore("focus-sound") || "off");
  const [saved, setSaved] = useState([]);
  const [unsaved, setUnsaved] = useState(() => readStore(unsavedKey) || []);

  const left = timer.status === "running" ? Math.max(0, Math.ceil((timer.endsAt - now) / 1000)) : timer.left;

  const update = useCallback((next) => {
    writeStore(key, next);
    setTimer(next);
  }, [key]);

  const save = useCallback(async (payload) => {
    try {
      const session = await createFocusSession(payload);
      setSaved((prev) => [session, ...prev]);
      return true;
    } catch {
      const queue = [...(readStore(unsavedKey) || []), payload];
      writeStore(unsavedKey, queue);
      setUnsaved(queue);
      return false;
    }
  }, [unsavedKey]);

  async function retry() {
    const queue = readStore(unsavedKey) || [];
    writeStore(unsavedKey, null);
    setUnsaved([]);
    for (const payload of queue) await save(payload);
  }

  const session = useCallback((t, seconds, status, endedAt) => ({
    mode: [25, 50].includes(t.minutes) ? "pomodoro" : "custom",
    duration: Math.max(1, Math.round(seconds / 60)),
    status,
    startedAt: t.startedAt,
    endedAt,
    notes: t.note.trim(),
  }), []);

  useEffect(() => {
    if (timer.status !== "running") return undefined;
    const complete = () => {
      // Another tab may already have finished this timer.
      const stored = readStore(key);
      if (stored && (stored.status !== "running" || stored.endsAt !== timer.endsAt)) return;
      const wasFocus = timer.phase === "focus";
      update({ ...idle(timer.minutes, timer.note), finished: wasFocus });
      chime();
      notify(wasFocus ? "Focus session complete. Take a break." : "Break over. Ready to focus?");
      if (wasFocus) save(session(timer, timer.total, "completed", new Date(timer.endsAt)));
    };
    const id = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= timer.endsAt) {
        clearInterval(id);
        if (navigator.locks) navigator.locks.request(key, complete);
        else complete();
      }
    }, 250);
    return () => clearInterval(id);
  }, [timer, key, update, save, session]);

  // The "session done" notice closes itself after it has been on screen for 8 seconds.
  useEffect(() => {
    if (!timer.finished) return undefined;
    let seen = 0;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") seen += 1;
      if (seen >= 8) update({ ...timer, finished: false });
    }, 1000);
    return () => clearInterval(id);
  }, [timer, update]);

  // Keep several open tabs in step.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== key) return;
      setNow(Date.now());
      setTimer(readStore(key) || idle(25));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key]);

  useEffect(() => {
    document.title = timer.status === "idle" ? "GrowthOS" : `${clock(left)} · ${timer.phase === "break" ? "Break" : "Focus"} · GrowthOS`;
    return () => {
      document.title = "GrowthOS";
    };
  }, [left, timer.status, timer.phase]);

  const playing = timer.status === "running" && timer.phase === "focus" ? sound : "off";
  useEffect(() => startAmbient(playing), [playing]);

  const run = (t) => {
    setNow(Date.now());
    update({ ...t, status: "running", finished: false, endsAt: Date.now() + t.left * 1000 });
  };

  const value = {
    ...timer,
    left,
    sound,
    saved,
    unsaved: unsaved.length,
    retry,
    dismiss: () => update({ ...timer, finished: false }),
    setSound: (next) => {
      writeStore("focus-sound", next);
      setSoundState(next);
    },
    setMinutes: (minutes) => update(idle(minutes, timer.note)),
    setNote: (note) => update({ ...timer, note }),
    start: () => run(timer.status === "idle" ? { ...timer, startedAt: new Date().toISOString() } : timer),
    pause: () => update({ ...timer, status: "paused", left }),
    startBreak: (minutes) => run({ ...timer, phase: "break", total: minutes * 60, left: minutes * 60 }),
    stop: () => {
      const elapsed = timer.total - left;
      update(idle(timer.minutes, timer.note));
      if (timer.phase === "focus" && elapsed >= 30) save(session(timer, elapsed, "paused", new Date()));
    },
  };

  return <FocusContext.Provider value={value}>{children}</FocusContext.Provider>;
}