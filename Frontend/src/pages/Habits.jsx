import { useState } from "react";
import {
  BookOpen, Brain, Check, Coffee, Droplet, Dumbbell, Flame, Footprints, Heart, ListChecks,
  Music2, PenLine, Plus, Rocket, Sparkles, Sun, Trash2,
} from "lucide-react";
import { useResource } from "../hooks/useResource.js";
import { getHabits, createHabit, deleteHabit, checkInHabit } from "../services/Habitservice.js";
import { dayKey, isDoneToday, lastDayKeys, weekday } from "../utils/dates.js";
import { Confirm, Empty, ErrorNote, PageHeader } from "../components/ui.jsx";
import PageSkeleton from "../components/PageSkeleton.jsx";
import Modal from "../components/Modal.jsx";

const ICONS = { Music2, Brain, BookOpen, Dumbbell, Footprints, Rocket, Droplet, Sun, Sparkles, Heart, Coffee, PenLine };
const COLORS = ["#3B6FF5", "#0F9D75", "#D97706", "#DC4C64", "#7C5CE0", "#D6478E", "#0E8FBF"];
const emptyForm = { title: "", category: "Health", frequency: "Daily", color: COLORS[0], icon: "Sparkles" };

export default function Habits() {
  const { data: habits, setData: setHabits, loading, error, reload } = useResource(getHabits, []);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  if (loading) return <PageSkeleton />;

  const week = lastDayKeys(7);
  const history = lastDayKeys(84);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const openForm = () => {
    setFormError("");
    setForm(emptyForm);
  };

  async function handleCreate(e) {
    e.preventDefault();
    if (!form.title.trim()) return setFormError("Please add a title");
    setSaving(true);
    try {
      const habit = await createHabit(form);
      setHabits((prev) => [habit, ...prev]);
      setForm(null);
    } catch (err) {
      setFormError(err?.response?.data?.message || "Couldn't create the habit");
    } finally {
      setSaving(false);
    }
  }

  async function run(id, task, fallback) {
    setBusyId(id);
    setActionError("");
    try {
      await task();
    } catch (err) {
      setActionError(err?.response?.data?.message || fallback);
    } finally {
      setBusyId(null);
    }
  }

  const checkIn = (id) =>
    run(id, async () => {
      const updated = await checkInHabit(id);
      setHabits((prev) => prev.map((h) => (h._id === id ? updated : h)));
    }, "Check-in failed");

  const remove = (id) =>
    run(id, async () => {
      await deleteHabit(id);
      setHabits((prev) => prev.filter((h) => h._id !== id));
    }, "Couldn't delete the habit").then(() => setToDelete(null));

  return (
    <div className="space-y-5">
      <PageHeader title="Habits" subtitle={`${habits.filter(isDoneToday).length} of ${habits.length} done today`}>
        <button type="button" onClick={openForm} className="btn-primary"><Plus size={16} /> New habit</button>
      </PageHeader>

      <ErrorNote message={error} onRetry={reload} />
      <ErrorNote message={actionError} />

      {habits.length === 0 && !error && (
        <div className="card">
          <Empty icon={ListChecks} title="No habits yet" hint="Start with one small thing you can do every day.">
            <button type="button" onClick={openForm} className="btn-primary">Create a habit</button>
          </Empty>
        </div>
      )}

      <ul className="space-y-3">
        {habits.map((habit) => {
          const Icon = ICONS[habit.icon] || Sparkles;
          const color = habit.color || COLORS[0];
          const done = new Set((habit.completedDates || []).map(dayKey));
          const checked = isDoneToday(habit);
          return (
            <li key={habit._id} className="card p-4 sm:p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded text-white" style={{ background: color }}>
                  <Icon size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-semibold">{habit.title}</h2>
                  <p className="flex items-center gap-1.5 truncate text-xs text-muted">
                    {habit.category} · {habit.frequency} · <Flame size={12} /> {habit.streak || 0}d
                  </p>
                </div>
                <button type="button" aria-label={`Delete ${habit.title}`} onClick={() => setToDelete(habit)} className="icon-btn">
                  <Trash2 size={16} />
                </button>
              </div>

              <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div className="grid grid-cols-7 gap-1.5 sm:gap-2" aria-label="Last 7 days">
                  {week.map((key) => (
                    <div key={key} className="text-center">
                      <span className="block text-[11px] text-muted">{weekday(key)}</span>
                      <span
                        title={key}
                        className="mx-auto mt-1 flex h-8 w-8 items-center justify-center rounded-sm border border-line text-white"
                        style={done.has(key) ? { background: color, borderColor: color } : undefined}
                      >
                        {done.has(key) && <Check size={15} />}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="hidden grid-flow-col grid-rows-7 gap-[3px] xl:grid" aria-label="Last 12 weeks">
                  {history.map((key) => (
                    <span key={key} title={key} className="h-2 w-2 rounded-[1px] bg-subtle" style={done.has(key) ? { background: color } : undefined} />
                  ))}
                </div>

                <button
                  type="button"
                  disabled={busyId === habit._id}
                  onClick={() => checkIn(habit._id)}
                  className={`${checked ? "btn-outline" : "btn-primary"} md:w-36`}
                >
                  <Check size={16} /> {checked ? "Undo today" : "Check in"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {form && (
        <Modal title="New habit" onClose={() => setForm(null)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <ErrorNote message={formError} />
            <label className="block">
              <span className="label">Title</span>
              <input autoFocus value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Morning reading" className="input" />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="label">Category</span>
                <input value={form.category} onChange={(e) => set("category", e.target.value)} className="input" />
              </label>
              <label className="block">
                <span className="label">Frequency</span>
                <select value={form.frequency} onChange={(e) => set("frequency", e.target.value)} className="input">
                  <option>Daily</option>
                  <option>Weekly</option>
                </select>
              </label>
            </div>
            <div>
              <span className="label">Color</span>
              <div className="flex flex-wrap gap-2">
                {COLORS.map((c) => (
                  <button
                    type="button"
                    key={c}
                    aria-label={`Color ${c}`}
                    aria-pressed={form.color === c}
                    onClick={() => set("color", c)}
                    className="flex h-9 w-9 items-center justify-center rounded text-white"
                    style={{ background: c }}
                  >
                    {form.color === c && <Check size={16} />}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="label">Icon</span>
              <div className="flex flex-wrap gap-2">
                {Object.entries(ICONS).map(([name, Icon]) => (
                  <button type="button" key={name} aria-label={name} aria-pressed={form.icon === name} onClick={() => set("icon", name)} className={`chip px-2 ${form.icon === name ? "chip-on" : ""}`}>
                    <Icon size={18} />
                  </button>
                ))}
              </div>
            </div>
            <button type="submit" disabled={saving} className="btn-primary w-full">{saving ? "Saving..." : "Create habit"}</button>
          </form>
        </Modal>
      )}

      {toDelete && (
        <Confirm title="Delete habit?" message={`"${toDelete.title}" and its history will be removed.`} busy={busyId === toDelete._id} onConfirm={() => remove(toDelete._id)} onClose={() => setToDelete(null)} />
      )}
    </div>
  );
}
