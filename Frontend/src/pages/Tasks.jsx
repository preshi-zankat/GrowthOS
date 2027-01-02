import { useState } from "react";
import { ListTodo, Plus } from "lucide-react";
import { useResource } from "../hooks/useResource.js";
import { useCrud } from "../hooks/useCrud.js";
import { getTasks, createTask, updateTask, deleteTask } from "../services/Taskservice.js";
import { localKey } from "../utils/dates.js";
import { Empty, ErrorNote, PageHeader, Progress } from "../components/ui.jsx";
import TaskItem from "../components/TaskItem.jsx";
import PageSkeleton from "../components/PageSkeleton.jsx";
import DatePicker from "../components/DatePicker.jsx";

const rank = { high: 0, medium: 1, low: 2 };
const order = (a, b) =>
  a.done - b.done || a.date.localeCompare(b.date) || rank[a.priority] - rank[b.priority] || a.time.localeCompare(b.time);

export default function Tasks() {
  const { data: tasks, setData, loading, error, reload } = useResource(getTasks, []);
  const crud = useCrud(setData);
  const today = localKey(new Date());
  const [view, setView] = useState("today");
  const [form, setForm] = useState({ title: "", date: today, time: "", priority: "medium" });

  if (loading) return <PageSkeleton />;

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  // "Today" also carries over anything unfinished from earlier days.
  const views = {
    today: tasks.filter((t) => t.date === today || (!t.done && t.date < today)),
    upcoming: tasks.filter((t) => !t.done && t.date > today),
    completed: tasks.filter((t) => t.done),
  };
  const list = [...views[view]].sort(order);
  const doneToday = views.today.filter((t) => t.done).length;

  async function add(e) {
    e.preventDefault();
    if (!form.title.trim()) return crud.setError("Type a task first");
    if (await crud.add(() => createTask(form), "Couldn't add the task")) {
      setForm((f) => ({ ...f, title: "", time: "" }));
      setView(form.date > today ? "upcoming" : "today");
    }
  }

  const toggle = (task) => crud.change(task._id, () => updateTask(task._id, { done: !task.done }), "Couldn't update the task");
  const remove = (task) => crud.remove(task._id, deleteTask, "Couldn't delete the task");

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title="To-do" subtitle={`${doneToday} of ${views.today.length} done today`} />
      <ErrorNote message={error} onRetry={reload} />
      <ErrorNote message={crud.error} />

      <form onSubmit={add} className="card space-y-3 p-4">
        <input aria-label="New task" value={form.title} maxLength={200} onChange={(e) => set("title", e.target.value)} placeholder="What do you need to do?" className="input" />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
          <DatePicker label="Date" clearable={false} value={form.date} onChange={(date) => set("date", date)} />
          <input aria-label="Time (optional)" type="time" value={form.time} onChange={(e) => set("time", e.target.value)} className="input" />
          <select aria-label="Priority" value={form.priority} onChange={(e) => set("priority", e.target.value)} className="input">
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
          <button type="submit" disabled={crud.saving} className="btn-primary"><Plus size={16} /> Add</button>
        </div>
      </form>

      <Progress value={views.today.length ? (doneToday / views.today.length) * 100 : 0} label="Tasks done today" />

      <div className="flex flex-wrap gap-2">
        {Object.keys(views).map((key) => (
          <button type="button" key={key} aria-pressed={view === key} onClick={() => setView(key)} className={`chip ${view === key ? "chip-on" : ""}`}>
            {key} ({views[key].length})
          </button>
        ))}
      </div>

      <div className="card px-4">
        {list.length === 0 ? (
          <Empty icon={ListTodo} title="Nothing here" hint="Add a task above to plan your day." />
        ) : (
          <ul className="divide-y divide-line">
            {list.map((task) => (
              <TaskItem key={task._id} task={task} busy={crud.busyId === task._id} onToggle={toggle} onDelete={remove} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}