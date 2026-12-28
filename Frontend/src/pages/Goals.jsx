import { useState } from "react";
import { Plus, Target, Trash2 } from "lucide-react";
import { useResource } from "../hooks/useResource.js";
import { useCrud } from "../hooks/useCrud.js";
import { getGoals, createGoal, updateGoal, deleteGoal } from "../services/Goalservice.js";
import { shortDate } from "../utils/dates.js";
import { Confirm, Empty, ErrorNote, PageHeader, Progress, Stats } from "../components/ui.jsx";
import PageSkeleton from "../components/PageSkeleton.jsx";
import Modal from "../components/Modal.jsx";

const emptyForm = { title: "", priority: "medium", deadline: "" };

export default function Goals() {
  const { data: goals, setData, loading, error, reload } = useResource(getGoals, []);
  const crud = useCrud(setData);
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  if (loading) return <PageSkeleton />;

  const visible = goals.filter((g) => filter === "all" || g.status === filter);
  const average = goals.length ? Math.round(goals.reduce((s, g) => s + (g.progress || 0), 0) / goals.length) : 0;
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const openForm = () => {
    crud.setError("");
    setForm(emptyForm);
  };

  async function handleCreate(e) {
    e.preventDefault();
    if (!form.title.trim()) return crud.setError("Please add a title");
    const payload = { ...form };
    if (!payload.deadline) delete payload.deadline;
    if (await crud.add(() => createGoal(payload), "Couldn't create the goal")) setForm(null);
  }

  function bump(goal) {
    const progress = Math.min(100, (goal.progress || 0) + 10);
    crud.change(goal._id, () => updateGoal(goal._id, { progress, status: progress >= 100 ? "completed" : goal.status }), "Couldn't update progress");
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Goals" subtitle="Bigger outcomes you're working towards">
        <button type="button" onClick={openForm} className="btn-primary"><Plus size={16} /> New goal</button>
      </PageHeader>

      <ErrorNote message={error} onRetry={reload} />
      {!form && <ErrorNote message={crud.error} />}

      <Stats items={[
        { label: "Total goals", value: goals.length },
        { label: "Active", value: goals.filter((g) => g.status === "active").length },
        { label: "Completed", value: goals.filter((g) => g.status === "completed").length },
        { label: "Average progress", value: `${average}%` },
      ]} />

      <div className="flex flex-wrap gap-2">
        {["all", "active", "completed"].map((f) => (
          <button type="button" key={f} aria-pressed={filter === f} onClick={() => setFilter(f)} className={`chip ${filter === f ? "chip-on" : ""}`}>{f}</button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="card">
          <Empty icon={Target} title="No goals here" hint="Create a goal and move it forward 10% at a time." />
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {visible.map((goal) => (
            <li key={goal._id} className="card flex flex-col gap-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="mb-2 flex flex-wrap gap-2">
                    <span className="tag">{goal.status}</span>
                    <span className="tag">{goal.priority} priority</span>
                  </div>
                  <h2 className="break-words font-semibold">{goal.title}</h2>
                  <p className="text-sm text-muted">{goal.deadline ? `Due ${shortDate(goal.deadline)}` : "No deadline"}</p>
                </div>
                <button type="button" aria-label={`Delete ${goal.title}`} onClick={() => setToDelete(goal)} className="icon-btn"><Trash2 size={16} /></button>
              </div>
              <div className="mt-auto">
                <div className="mb-1.5 flex justify-between text-sm"><span className="text-muted">Progress</span><span className="font-semibold tabular-nums">{goal.progress || 0}%</span></div>
                <Progress value={goal.progress} label={goal.title} />
              </div>
              <button type="button" disabled={crud.busyId === goal._id || goal.status === "completed"} onClick={() => bump(goal)} className="btn-outline self-start">+10% progress</button>
            </li>
          ))}
        </ul>
      )}

      {form && (
        <Modal title="New goal" onClose={() => setForm(null)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <ErrorNote message={crud.error} />
            <label className="block">
              <span className="label">Title</span>
              <input autoFocus value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Finish a Python course" className="input" />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="label">Priority</span>
                <select value={form.priority} onChange={(e) => set("priority", e.target.value)} className="input">
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>
              <label className="block">
                <span className="label">Deadline</span>
                <input type="date" value={form.deadline} onChange={(e) => set("deadline", e.target.value)} className="input" />
              </label>
            </div>
            <button type="submit" disabled={crud.saving} className="btn-primary w-full">{crud.saving ? "Saving..." : "Create goal"}</button>
          </form>
        </Modal>
      )}

      {toDelete && (
        <Confirm title="Delete goal?" message={`"${toDelete.title}" will be removed.`} busy={crud.busyId === toDelete._id} onConfirm={async () => { await crud.remove(toDelete._id, deleteGoal, "Couldn't delete the goal"); setToDelete(null); }} onClose={() => setToDelete(null)} />
      )}
    </div>
  );
}
