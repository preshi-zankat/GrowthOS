import { Check, Trash2 } from "lucide-react";
import { localKey, shortDate } from "../utils/dates.js";

export default function TaskItem({ task, busy, onToggle, onDelete }) {
  const today = localKey(new Date());
  const overdue = !task.done && task.date < today;
  return (
    <li className="flex items-center gap-3 py-3">
      <button
        type="button"
        role="checkbox"
        aria-checked={task.done}
        aria-label={task.title}
        disabled={busy}
        onClick={() => onToggle(task)}
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border ${task.done ? "border-accent bg-accent text-on-accent" : "border-muted"}`}
      >
        {task.done && <Check size={15} />}
      </button>
      <div className="min-w-0 flex-1">
        <p className={`break-words text-sm ${task.done ? "text-muted line-through" : "font-medium"}`}>{task.title}</p>
        <p className={`text-xs ${overdue ? "text-danger" : "text-muted"}`}>
          {overdue && "Overdue · "}
          {task.date === today ? "Today" : shortDate(`${task.date}T12:00:00`)}
          {task.time && ` · ${task.time}`}
        </p>
      </div>
      <span className="tag">{task.priority}</span>
      {onDelete && (
        <button type="button" aria-label={`Delete ${task.title}`} disabled={busy} onClick={() => onDelete(task)} className="icon-btn">
          <Trash2 size={16} />
        </button>
      )}
    </li>
  );
}
