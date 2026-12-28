import { useState } from "react";
import { GraduationCap, Plus, Trash2 } from "lucide-react";
import { useResource } from "../hooks/useResource.js";
import { useCrud } from "../hooks/useCrud.js";
import { getSkills, createSkill, updateSkill, deleteSkill } from "../services/Skillservice.js";
import { Confirm, Empty, ErrorNote, PageHeader, Progress, Stats } from "../components/ui.jsx";
import PageSkeleton from "../components/PageSkeleton.jsx";
import Modal from "../components/Modal.jsx";

const emptyForm = { title: "", level: "beginner", targetHours: 10 };

export default function Skills() {
  const { data: skills, setData, loading, error, reload } = useResource(getSkills, []);
  const crud = useCrud(setData);
  const [form, setForm] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  if (loading) return <PageSkeleton />;

  const hours = skills.reduce((s, x) => s + (x.completedHours || 0), 0);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const openForm = () => {
    crud.setError("");
    setForm(emptyForm);
  };

  async function handleCreate(e) {
    e.preventDefault();
    if (!form.title.trim()) return crud.setError("Please add a title");
    const request = () => createSkill({ ...form, targetHours: Number(form.targetHours) || 10 });
    if (await crud.add(request, "Couldn't create the skill")) setForm(null);
  }

  function logHour(skill) {
    const completedHours = (skill.completedHours || 0) + 1;
    const progress = Math.min(100, Math.round((completedHours / (skill.targetHours || 1)) * 100));
    crud.change(skill._id, () => updateSkill(skill._id, { completedHours, progress, status: progress >= 100 ? "completed" : skill.status }), "Couldn't log the hour");
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Skills" subtitle="Log study hours towards each target">
        <button type="button" onClick={openForm} className="btn-primary"><Plus size={16} /> Add skill</button>
      </PageHeader>

      <ErrorNote message={error} onRetry={reload} />
      {!form && <ErrorNote message={crud.error} />}

      <Stats items={[
        { label: "Skills", value: skills.length },
        { label: "In progress", value: skills.filter((s) => s.status === "active").length },
        { label: "Completed", value: skills.filter((s) => s.status === "completed").length },
        { label: "Hours logged", value: hours },
      ]} />

      <div className="card">
        {skills.length === 0 ? (
          <Empty icon={GraduationCap} title="No skills yet" hint="Add a skill and a target number of hours." />
        ) : (
          <ul className="divide-y divide-line">
            {skills.map((skill) => (
              <li key={skill._id} className="flex flex-col gap-3 p-4 sm:p-5 md:flex-row md:items-center md:gap-6">
                <div className="min-w-0 md:w-64">
                  <h2 className="truncate font-semibold">{skill.title}</h2>
                  <p className="mt-1 text-sm text-muted"><span className="tag mr-2">{skill.level}</span>{skill.completedHours || 0} / {skill.targetHours || 0} h</p>
                </div>
                <div className="flex flex-1 items-center gap-3">
                  <Progress value={skill.progress} label={skill.title} />
                  <span className="w-11 text-right text-sm font-semibold tabular-nums">{skill.progress || 0}%</span>
                </div>
                <div className="flex gap-2">
                  <button type="button" disabled={crud.busyId === skill._id} onClick={() => logHour(skill)} className="btn-outline flex-1">+1 hour</button>
                  <button type="button" aria-label={`Delete ${skill.title}`} onClick={() => setToDelete(skill)} className="icon-btn"><Trash2 size={16} /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {form && (
        <Modal title="Add skill" onClose={() => setForm(null)}>
          <form onSubmit={handleCreate} className="space-y-4">
            <ErrorNote message={crud.error} />
            <label className="block">
              <span className="label">Title</span>
              <input autoFocus value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Python" className="input" />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="label">Level</span>
                <select value={form.level} onChange={(e) => set("level", e.target.value)} className="input">
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </label>
              <label className="block">
                <span className="label">Target hours</span>
                <input type="number" min="1" value={form.targetHours} onChange={(e) => set("targetHours", e.target.value)} className="input" />
              </label>
            </div>
            <button type="submit" disabled={crud.saving} className="btn-primary w-full">{crud.saving ? "Saving..." : "Add skill"}</button>
          </form>
        </Modal>
      )}

      {toDelete && (
        <Confirm title="Delete skill?" message={`"${toDelete.title}" will be removed.`} busy={crud.busyId === toDelete._id} onConfirm={async () => { await crud.remove(toDelete._id, deleteSkill, "Couldn't delete the skill"); setToDelete(null); }} onClose={() => setToDelete(null)} />
      )}
    </div>
  );
}
