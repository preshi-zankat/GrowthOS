import { useCallback, useEffect, useState } from "react";
import { Bell, Coffee, ImagePlus, Maximize2, Minimize2, Pause, Play, Square, Volume2 } from "lucide-react";
import { useResource } from "../hooks/useResource.js";
import { getFocusSessions } from "../services/Focusservice.js";
import { getTasks } from "../services/Taskservice.js";
import { clock, useFocusTimer } from "../context/focusStore.js";
import { backgrounds } from "../utils/backgrounds.js";
import { readStore, writeStore } from "../utils/storage.js";
import { formatMinutes, localKey, shortDate } from "../utils/dates.js";
import { Empty, ErrorNote, PageHeader, Panel, Progress, Stats } from "../components/ui.jsx";
import PageSkeleton from "../components/PageSkeleton.jsx";

const presets = [15, 25, 50, 90];
const loadTasks = () => getTasks().catch(() => []);
const glass = "inline-flex min-h-10 items-center justify-center gap-2 rounded border border-white/30 bg-black/30 px-4 text-sm font-semibold text-white backdrop-blur hover:bg-black/50";
const solid = "inline-flex min-h-12 items-center justify-center gap-2 rounded bg-white px-8 text-sm font-bold text-black hover:bg-white/85";

// Shrinks an uploaded photo so it fits in browser storage.
function resize(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("bad image"));
    };
    img.src = url;
  });
}

export default function Focus() {
  const timer = useFocusTimer();
  const { data: loaded, loading, error, reload } = useResource(getFocusSessions, []);
  const { data: tasks } = useResource(loadTasks, []);
  const [look, setLook] = useState(() => ({ bg: "cobalt", color: "#14532d", goal: 120, ...readStore("focus-look") }));
  const [photo, setPhoto] = useState(() => readStore("focus-photo"));
  const [photoError, setPhotoError] = useState("");
  const [full, setFull] = useState(false);
  const [permission, setPermission] = useState(() => ("Notification" in window ? Notification.permission : "unsupported"));

  const exitFull = useCallback(() => {
    setFull(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, []);

  useEffect(() => {
    if (!full) return undefined;
    const onKey = (e) => e.key === "Escape" && exitFull();
    const onChange = () => !document.fullscreenElement && setFull(false);
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onChange);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onChange);
      document.body.style.overflow = "";
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, [full, exitFull]);

  if (loading) return <PageSkeleton />;

  const change = (next) => {
    const merged = { ...look, ...next };
    setLook(merged);
    writeStore("focus-look", merged);
  };

  function enterFull() {
    setFull(true);
    // Not every phone browser supports true full screen; the page overlay still works.
    document.documentElement.requestFullscreen?.().catch(() => {});
  }

  async function upload(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPhotoError("");
    try {
      const data = await resize(file);
      setPhoto(data);
      writeStore("focus-photo", data);
      change({ bg: "photo" });
      if (!readStore("focus-photo")) setPhotoError("Photo is shown now but was too large to remember.");
    } catch {
      setPhotoError("Couldn't read that image. Try a JPG or PNG.");
    }
  }

  const sessions = [...timer.saved.filter((s) => !loaded.some((x) => x._id === s._id)), ...loaded];
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - today.getDay());
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const since = (date) =>
    sessions.filter((s) => new Date(s.endedAt || s.startedAt) >= date).reduce((sum, s) => sum + (s.duration || 0), 0);

  const busy = timer.status !== "idle";
  const background =
    look.bg === "photo" && photo ? `linear-gradient(rgb(0 0 0 / .35), rgb(0 0 0 / .35)), url(${photo}) center / cover`
    : look.bg === "color" ? look.color
    : (backgrounds[look.bg] || backgrounds.cobalt).css;
  const todayTasks = tasks.filter((t) => !t.done && t.date <= localKey(now));
  const label = timer.phase === "break" ? "Break" : timer.finished ? "Well done! Session saved" : timer.status === "idle" ? "Ready" : timer.status === "paused" ? "Paused" : "Focusing";

  return (
    <div className="space-y-5">
      <PageHeader title="Focus" subtitle="The timer keeps running while you use other pages" />
      <ErrorNote message={error} onRetry={reload} />
      <ErrorNote message={timer.unsaved ? `${timer.unsaved} session(s) not saved yet.` : ""} onRetry={timer.retry} />

      <section
        aria-label="Focus screen"
        style={{ background }}
        className={`flex flex-col items-center justify-center gap-6 overflow-y-auto p-4 text-center text-white [text-shadow:0_1px_8px_rgb(0_0_0/.5)] sm:p-8 ${full ? "fixed inset-0 z-50" : "relative min-h-[calc(100dvh-14rem)] rounded-lg"}`}
      >
        <button type="button" aria-label={full ? "Exit full screen" : "Full screen"} onClick={full ? exitFull : enterFull} className={`${glass} absolute right-3 top-3`}>
          {full ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          <span className="hidden sm:inline">{full ? "Exit full screen" : "Full screen"}</span>
        </button>

        <div className="mt-10 flex flex-wrap justify-center gap-2">
          {presets.map((m) => (
            <button type="button" key={m} disabled={busy} aria-pressed={timer.minutes === m} onClick={() => timer.setMinutes(m)} className={`${glass} disabled:opacity-50 ${timer.minutes === m ? "!bg-white !text-black [text-shadow:none]" : ""}`}>
              {m} min
            </button>
          ))}
          <label className={`${glass} ${busy ? "opacity-50" : ""}`}>
            Custom
            <input
              type="number" min="1" max="600" disabled={busy} value={timer.minutes}
              onChange={(e) => timer.setMinutes(Math.min(600, Math.max(1, Number(e.target.value) || 1)))}
              className="w-14 bg-transparent text-center outline-none"
            />
          </label>
        </div>

        <input
          aria-label="What are you focusing on?"
          list="focus-tasks"
          value={timer.note}
          maxLength={120}
          onChange={(e) => timer.setNote(e.target.value)}
          placeholder="What are you focusing on?"
          className="w-full max-w-md border-b border-white/50 bg-transparent py-2 text-center text-lg outline-none placeholder:text-white/70 focus:border-white"
        />
        <datalist id="focus-tasks">
          {todayTasks.map((t) => <option key={t._id} value={t.title} />)}
        </datalist>

        <div className="w-full">
          <p role="timer" className="font-bold leading-none tabular-nums" style={{ fontSize: full ? "clamp(5rem, 24vw, 18rem)" : "clamp(5rem, 17vw, 13rem)" }}>
            {clock(timer.left)}
          </p>
          <p role="status" className="mt-3 text-sm font-semibold uppercase tracking-widest">{label}</p>
          <div className="mx-auto mt-4 h-1.5 max-w-xl overflow-hidden rounded-full bg-white/25">
            <div className="h-full bg-white" style={{ width: `${((timer.total - timer.left) / timer.total) * 100}%` }} />
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2 [text-shadow:none]">
          {timer.status === "running" ? (
            <button type="button" onClick={timer.pause} className={solid}><Pause size={16} /> Pause</button>
          ) : (
            <button type="button" onClick={timer.start} className={solid}><Play size={16} /> {timer.status === "paused" ? "Resume" : "Start"}</button>
          )}
          {busy && (
            <button type="button" onClick={timer.stop} className={glass}>
              <Square size={14} /> {timer.phase === "break" ? "End break" : "Stop and save"}
            </button>
          )}
          {!busy && [5, 10].map((m) => (
            <button type="button" key={m} onClick={() => timer.startBreak(m)} className={glass}><Coffee size={15} /> {m} min break</button>
          ))}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Background">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {Object.entries(backgrounds).map(([id, bg]) => (
              <button type="button" key={id} aria-pressed={look.bg === id} onClick={() => change({ bg: id })} style={{ background: bg.css }} className={`flex h-16 items-end justify-center rounded p-1 text-xs font-semibold text-white [text-shadow:0_1px_4px_rgb(0_0_0/.8)] ${look.bg === id ? "ring-2 ring-accent ring-offset-2 ring-offset-surface" : ""}`}>
                {bg.label}
              </button>
            ))}
            {photo && (
              <button type="button" aria-pressed={look.bg === "photo"} onClick={() => change({ bg: "photo" })} style={{ background: `url(${photo}) center / cover` }} className={`flex h-16 items-end justify-center rounded p-1 text-xs font-semibold text-white [text-shadow:0_1px_4px_rgb(0_0_0/.8)] ${look.bg === "photo" ? "ring-2 ring-accent ring-offset-2 ring-offset-surface" : ""}`}>
                My photo
              </button>
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <label className="btn-outline cursor-pointer focus-within:border-accent">
              <ImagePlus size={16} /> Upload photo
              <input type="file" accept="image/*" onChange={upload} className="sr-only" />
            </label>
            <label className="flex items-center gap-2 text-sm">
              My colour
              <input type="color" value={look.color} onChange={(e) => change({ bg: "color", color: e.target.value })} className="h-10 w-14 cursor-pointer rounded border border-line bg-surface" />
            </label>
          </div>
          {photoError && <p role="alert" className="mt-3 text-sm text-danger">{photoError}</p>}
        </Panel>

        <Panel title="Sound, alerts and daily goal">
          <div className="space-y-4">
            <label className="flex items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-2"><Volume2 size={16} /> Background sound</span>
              <select value={timer.sound} onChange={(e) => timer.setSound(e.target.value)} className="input w-36">
                <option value="off">Off</option>
                <option value="rain">Rain</option>
                <option value="waves">Waves</option>
                <option value="deep">Deep noise</option>
              </select>
            </label>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-2"><Bell size={16} /> Notify when done</span>
              {permission === "default" ? (
                <button type="button" onClick={() => Notification.requestPermission().then(setPermission)} className="btn-outline">Allow</button>
              ) : (
                <span className="text-muted">{permission === "granted" ? "On" : "Not available"}</span>
              )}
            </div>
            <label className="flex items-center justify-between gap-3 text-sm">
              Daily goal (minutes)
              <input type="number" min="5" step="5" value={look.goal} onChange={(e) => change({ goal: Math.max(5, Number(e.target.value) || 5) })} className="input w-28" />
            </label>
            <div>
              <p className="mb-1.5 text-sm text-muted">{formatMinutes(since(today))} of {formatMinutes(look.goal)} today</p>
              <Progress value={(since(today) / look.goal) * 100} label="Daily focus goal" />
            </div>
          </div>
        </Panel>
      </div>

      <Stats items={[
        { label: "Today", value: formatMinutes(since(today)) },
        { label: "This week", value: formatMinutes(since(weekStart)) },
        { label: "This month", value: formatMinutes(since(monthStart)) },
        { label: "Sessions", value: sessions.length },
      ]} />

      <Panel title="Recent sessions">
        {sessions.length === 0 ? (
          <Empty title="No sessions yet" hint="Sessions longer than 30 seconds are saved here." />
        ) : (
          <ul className="divide-y divide-line">
            {sessions.slice(0, 8).map((s) => (
              <li key={s._id} className="flex items-center gap-3 py-3 text-sm first:pt-0">
                <span className="w-16 shrink-0 font-semibold">{formatMinutes(s.duration || 0)}</span>
                <span className="min-w-0 flex-1 truncate">{s.notes || "Focus session"}</span>
                <span className="shrink-0 text-muted">{shortDate(s.endedAt || s.startedAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
