import { useState } from "react";
import { Check, ChevronDown, Pause, Pencil, Play, Plus, Search, Target, Trash2, X } from "lucide-react";
import { useResource } from "../hooks/useResource.js";
import { useCrud } from "../hooks/useCrud.js";
import { getGoals, createGoal, updateGoal, deleteGoal } from "../services/Goalservice.js";
import { localKey, shortDate } from "../utils/dates.js";
import { Confirm, Empty, ErrorNote, PageHeader, Progress, Stats } from "../components/ui.jsx";
import PageSkeleton from "../components/PageSkeleton.jsx";
import Modal from "../components/Modal.jsx";
import DatePicker from "../components/DatePicker.jsx";

const categories = ["Career", "Learning", "Health", "Finance", "Personal", "Other"];
const emptyForm = { title: "", description: "", category: "Personal", priority: "medium", deadline: "", milestones: [] };
const categoryOf = (goal) => goal.category || "Other";

// With sub-goals, progress and status follow how many are ticked.
function fromSteps(milestones, status) {
  const progress = Math.round((milestones.filter((m) => m.completed).length / milestones.length) * 100);
  if (progress === 100) return { progress, status: "completed" };
  return { progress, status: status === "completed" ? "active" : status };
}

export default function Goals() {
  const { data: goals, setData, loading, error, reload } = useResource(getGoals, []);
  const crud = useCrud(setData);
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(null);
  const [form, setForm] = useState(null);
  const [step, setStep] = useState("");
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  if (loading) return <PageSkeleton />;

  const used = [...new Set([...categories, ...goals.map(categoryOf)])];
  const text = query.trim().toLowerCase();
  const visible = goals.filter((g) =>
    (status === "all" || g.status === status) &&
    (category === "all" || categoryOf(g) === category) &&
    `${g.title} ${g.description || ""}`.toLowerCase().includes(text));
  const average = goals.length ? Math.round(goals.reduce((s, g) => s + (g.progress || 0), 0) / goals.length) : 0;
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  function openForm(goal) {
    crud.setError("");
    setStep("");
    setForm(goal ? {
      _id: goal._id,
      status: goal.status,
      progress: goal.progress || 0,
      title: goal.title,
      description: goal.description || "",
      category: categoryOf(goal),
      priority: goal.priority || "medium",
      deadline: goal.deadline ? goal.deadline.slice(0, 10) : "",
      milestones: goal.milestones || [],
    } : emptyForm);
  }

  function addStep() {
    if (!step.trim()) return;
    set("milestones", [...form.milestones, { title: step.trim(), completed: false }]);
    setStep("");
  }

  const editStep = (index, changes) => set("milestones", form.milestones.map((m, i) => (i === index ? { ...m, ...changes } : m)));

  async function save(e) {
    e.preventDefault();
    if (!form.title.trim()) return crud.setError("Please add a title");
    // Include a sub-goal that was typed but not added yet.
    const typed = step.trim() ? [{ title: step.trim(), completed: false }] : [];
    const milestones = [...form.milestones, ...typed]
      .filter((m) => m.title.trim())
      .map((m) => ({ title: m.title.trim(), completed: m.completed, dueDate: m.dueDate || undefined }));
    const { _id, ...fields } = form;
    const payload = { ...fields, title: form.title.trim(), deadline: form.deadline || null, milestones };
    if (milestones.length) Object.assign(payload, fromSteps(milestones, form.status || "active"));

    setSaving(true);
    crud.setError("");
    try {
      const goal = _id ? await updateGoal(_id, payload) : await createGoal(payload);
      setData((prev) => (_id ? prev.map((g) => (g._id === _id ? goal : g)) : [goal, ...prev]));
      setForm(null);
    } catch (err) {
      crud.setError(err?.response?.data?.message || "Couldn't save the goal");
    } finally {
      setSaving(false);
    }
  }

  function toggleStep(goal, index) {
    const milestones = goal.milestones.map((m, i) => (i === index ? { ...m, completed: !m.completed } : m));
    crud.change(goal._id, () => updateGoal(goal._id, { milestones, ...fromSteps(milestones, goal.status) }), "Couldn't update the sub-goal");
  }

  function bump(goal) {
    const progress = Math.min(100, (goal.progress || 0) + 10);
    crud.change(goal._id, () => updateGoal(goal._id, { progress, status: progress >= 100 ? "completed" : goal.status }), "Couldn't update progress");
  }

  function pause(goal) {
    const next = goal.status === "paused" ? "active" : "paused";
    crud.change(goal._id, () => updateGoal(goal._id, { status: next }), "Couldn't update the goal");
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Goals" subtitle="Break big outcomes into small steps">
        <button type="button" onClick={() => openForm()} className="btn-primary"><Plus size={16} /> New goal</button>
      </PageHeader>

      <ErrorNote message={error} onRetry={reload} />
      {!form && <ErrorNote message={crud.error} />}

      <Stats items={[
        { label: "Total goals", value: goals.length },
        { label: "Active", value: goals.filter((g) => g.status === "active").length },
        { label: "Completed", value: goals.filter((g) => g.status === "completed").length },
        { label: "Average progress", value: `${average}%` },
      ]} />

      <div className="card space-y-3 p-3 sm:p-4">
        <div className="relative">
          <Search size={15} className="pointer-events-none absolute left-3 top-3 text-muted" />
          <input aria-label="Search goals" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search goals" className="input pl-9" />
        </div>
        <div className="flex flex-wrap gap-2">
          {["all", "active", "paused", "completed"].map((f) => (
            <button type="button" key={f} aria-pressed={status === f} onClick={() => setStatus(f)} className={`chip ${status === f ? "chip-on" : ""}`}>{f}</button>
          ))}
          <select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)} className="input w-full sm:ml-auto sm:w-48">
            <option value="all">All categories</option>
            {used.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="card">
          <Empty icon={Target} title="No goals here" hint={goals.length ? "Try another search or filter." : "Create a goal and split it into sub-goals."} />
        </div>
      ) : (
        <ul className="grid items-start gap-4 md:grid-cols-2">
          {visible.map((goal) => {
            const steps = goal.milestones || [];
            const done = steps.filter((m) => m.completed).length;
            const expanded = open === goal._id;
            const busy = crud.busyId === goal._id;
            const late = goal.deadline && goal.status !== "completed" && goal.deadline.slice(0, 10) < localKey(new Date());
            return (
              <li key={goal._id} className="card flex flex-col gap-4 p-5">
                <div>
                  <div className="mb-2 flex flex-wrap gap-2">
                    <span className="tag">{categoryOf(goal)}</span>
                    <span className="tag">{goal.status}</span>
                    <span className="tag">{goal.priority} priority</span>
                  </div>
                  <h2 className="break-words font-semibold">{goal.title}</h2>
                  {goal.description && <p className="mt-1 whitespace-pre-line break-words text-sm leading-6 text-muted">{goal.description}</p>}
                  <p className={`mt-1 text-sm ${late ? "font-semibold text-danger" : "text-muted"}`}>
                    {goal.deadline ? `${late ? "Overdue, was due" : "Due"} ${shortDate(goal.deadline)}` : "No deadline"}
                  </p>
                </div>

                <div>
                  <div className="mb-1.5 flex justify-between text-sm"><span className="text-muted">Progress</span><span className="font-semibold tabular-nums">{goal.progress || 0}%</span></div>
                  <Progress value={goal.progress} label={goal.title} />
                </div>

                {steps.length > 0 && (
                  <div>
                    <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : goal._id)} className="flex w-full items-center justify-between rounded py-1 text-sm font-semibold">
                      Sub-goals ({done}/{steps.length})
                      <ChevronDown size={16} className={expanded ? "rotate-180" : ""} />
                    </button>
                    {expanded && (
                      <ul className="mt-2 space-y-1">
                        {steps.map((m, i) => (
                          <li key={`${m.title}-${i}`}>
                            <button type="button" role="checkbox" aria-checked={m.completed} disabled={busy} onClick={() => toggleStep(goal, i)} className="flex w-full items-start gap-3 rounded px-2 py-2 text-left hover:bg-subtle">
                              <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${m.completed ? "border-accent bg-accent text-on-accent" : "border-line"}`}>
                                {m.completed && <Check size={13} />}
                              </span>
                              <span className="min-w-0 break-words text-sm">
                                <span className={m.completed ? "text-muted line-through" : ""}>{m.title}</span>
                                {m.dueDate && <span className="block text-xs text-muted">Due {shortDate(m.dueDate)}</span>}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {steps.length === 0 && (
                    <button type="button" disabled={busy || goal.status === "completed"} onClick={() => bump(goal)} className="btn-outline">+10% progress</button>
                  )}
                  <span className="ml-auto flex gap-2">
                    {goal.status !== "completed" && (
                      <button type="button" disabled={busy} onClick={() => pause(goal)} aria-label={goal.status === "paused" ? `Resume ${goal.title}` : `Pause ${goal.title}`} title={goal.status === "paused" ? "Resume" : "Pause"} className="icon-btn">
                        {goal.status === "paused" ? <Play size={16} /> : <Pause size={16} />}
                      </button>
                    )}
                    <button type="button" disabled={busy} onClick={() => openForm(goal)} aria-label={`Edit ${goal.title}`} title="Edit" className="icon-btn"><Pencil size={16} /></button>
                    <button type="button" disabled={busy} onClick={() => setToDelete(goal)} aria-label={`Delete ${goal.title}`} title="Delete" className="icon-btn"><Trash2 size={16} /></button>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {form && (
        <Modal title={form._id ? "Edit goal" : "New goal"} onClose={() => setForm(null)}>
          <form onSubmit={save} className="space-y-4">
            <ErrorNote message={crud.error} />
            <label className="block">
              <span className="label">Title</span>
              <input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Learn Python for AI/ML" className="input" />
            </label>
            <label className="block">
              <span className="label">Description</span>
              <textarea rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Why this matters and what done looks like" className="input" />
            </label>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="label">Category</span>
                <select value={form.category} onChange={(e) => set("category", e.target.value)} className="input">
                  {used.map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="label">Priority</span>
                <select value={form.priority} onChange={(e) => set("priority", e.target.value)} className="input">
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>
              <div>
                <span className="label">Deadline</span>
                <DatePicker label="Deadline" value={form.deadline} onChange={(date) => set("deadline", date)} />
              </div>
            </div>

            <div className="space-y-2">
              <span className="label">Sub-goals</span>
              {form.milestones.map((m, i) => (
                <div key={i} className="flex flex-wrap gap-2 sm:flex-nowrap">
                  <input aria-label={`Sub-goal ${i + 1}`} value={m.title} onChange={(e) => editStep(i, { title: e.target.value })} className="input" />
                  <DatePicker label={`Due date of sub-goal ${i + 1}`} placeholder="Due date" value={m.dueDate || ""} onChange={(date) => editStep(i, { dueDate: date })} className="!w-auto flex-1 sm:!w-40 sm:flex-none" />
                  <button type="button" aria-label={`Remove sub-goal ${i + 1}`} onClick={() => set("milestones", form.milestones.filter((_, x) => x !== i))} className="icon-btn"><X size={16} /></button>
                </div>
              ))}
              <div className="flex gap-2">
                <input aria-label="New sub-goal" value={step} onChange={(e) => setStep(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addStep(); } }} placeholder="Add a small step and press Enter" className="input" />
                <button type="button" onClick={addStep} className="btn-outline"><Plus size={16} /> Add</button>
              </div>
            </div>

            <button type="submit" disabled={saving} className="btn-primary w-full">{saving ? "Saving..." : form._id ? "Save changes" : "Create goal"}</button>
          </form>
        </Modal>
      )}

      {toDelete && (
        <Confirm title="Delete goal?" message={`"${toDelete.title}" and its sub-goals will be removed.`} busy={crud.busyId === toDelete._id} onConfirm={async () => { await crud.remove(toDelete._id, deleteGoal, "Couldn't delete the goal"); setToDelete(null); }} onClose={() => setToDelete(null)} />
      )}
    </div>
  );
}