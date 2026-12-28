import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, ListChecks } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useResource } from "../hooks/useResource.js";
import { getAnalytics } from "../services/analyticsService.js";
import { getHabits, checkInHabit } from "../services/Habitservice.js";
import { getGoals } from "../services/Goalservice.js";
import { getFocusSessions } from "../services/Focusservice.js";
import { getTasks, updateTask } from "../services/Taskservice.js";
import TaskItem from "../components/TaskItem.jsx";
import { focusByDay, formatMinutes, isDoneToday, localKey, shortDate } from "../utils/dates.js";
import { Bars, Empty, ErrorNote, PageHeader, Panel, Progress, Stats } from "../components/ui.jsx";
import PageSkeleton from "../components/PageSkeleton.jsx";

async function loadDashboard() {
  const [analytics, habits, goals, sessions, tasks] = await Promise.all([
    getAnalytics(), getHabits(), getGoals(), getFocusSessions(),
    getTasks().catch(() => null), // the rest of the page still works without tasks
  ]);
  return { analytics, habits, goals, sessions, tasks };
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  return hour < 17 ? "Good afternoon" : "Good evening";
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data, setData, loading, error, reload } = useResource(loadDashboard, null);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState("");

  if (loading) return <PageSkeleton />;
  if (!data) return <ErrorNote message={error} onRetry={reload} />;

  const { analytics, habits, goals, sessions, tasks } = data;
  const today = localKey(new Date());
  const todayTasks = (tasks || []).filter((t) => t.date === today || (!t.done && t.date < today));
  const done = habits.filter(isDoneToday).length;
  const week = focusByDay(sessions);
  const weekMinutes = week.reduce((sum, d) => sum + d.value, 0);
  const activeGoals = goals.filter((g) => g.status === "active").slice(0, 4);
  const activity = analytics?.recentActivity || [];

  async function toggle(id) {
    setBusyId(id);
    setActionError("");
    try {
      const updated = await checkInHabit(id);
      setData((prev) => ({ ...prev, habits: prev.habits.map((h) => (h._id === id ? updated : h)) }));
    } catch (err) {
      setActionError(err?.response?.data?.message || "Check-in failed");
    } finally {
      setBusyId(null);
    }
  }

  async function toggleTask(task) {
    setBusyId(task._id);
    setActionError("");
    try {
      const updated = await updateTask(task._id, { done: !task.done });
      setData((prev) => ({ ...prev, tasks: prev.tasks.map((t) => (t._id === task._id ? updated : t)) }));
    } catch (err) {
      setActionError(err?.response?.data?.message || "Couldn't update the task");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={`${greeting()}${user?.username ? `, ${user.username}` : ""}`}
        subtitle={new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
      >
        <Link to="/focus" className="btn-primary">Start focus</Link>
        <Link to="/journal" className="btn-outline">Write journal</Link>
      </PageHeader>

      <ErrorNote message={actionError} />

      <Stats
        items={[
          { label: "Done today", value: `${done}/${habits.length}` },
          { label: "Best current streak", value: `${analytics?.overview?.currentStreak ?? 0}d` },
          { label: "Focus, last 7 days", value: formatMinutes(weekMinutes) },
          { label: "Journal entries", value: analytics?.journalFrequency ?? 0 },
        ]}
      />

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Panel
          title="Today's to-do"
          className="lg:col-span-2"
          action={<Link to="/tasks" className="text-sm font-semibold text-accent">Add or manage</Link>}
        >
          {tasks === null ? (
            <p className="text-sm text-muted">Couldn't load tasks. Restart the backend and refresh.</p>
          ) : todayTasks.length === 0 ? (
            <p className="text-sm text-muted">No tasks for today.</p>
          ) : (
            <ul className="divide-y divide-line">
              {todayTasks.map((task) => (
                <TaskItem key={task._id} task={task} busy={busyId === task._id} onToggle={toggleTask} />
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Today's habits" action={<Link to="/habits" className="text-sm font-semibold text-accent">Manage</Link>}>
          {habits.length === 0 ? (
            <Empty icon={ListChecks} title="No habits yet" hint="Add your first habit to start a streak.">
              <Link to="/habits" className="btn-primary">Add a habit</Link>
            </Empty>
          ) : (
            <>
              <Progress value={(done / habits.length) * 100} label="Habits completed today" />
              <ul className="mt-3 divide-y divide-line">
                {habits.map((habit) => {
                  const checked = isDoneToday(habit);
                  return (
                    <li key={habit._id}>
                      <button
                        type="button"
                        aria-pressed={checked}
                        disabled={busyId === habit._id}
                        onClick={() => toggle(habit._id)}
                        className="flex w-full items-center gap-3 py-3 text-left disabled:opacity-50"
                      >
                        <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border ${checked ? "border-accent bg-accent text-on-accent" : "border-muted"}`}>
                          {checked && <Check size={15} />}
                        </span>
                        <span className={`min-w-0 flex-1 truncate text-sm ${checked ? "text-muted line-through" : "font-medium"}`}>{habit.title}</span>
                        <span className="text-xs text-muted">{habit.streak || 0}d streak</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </Panel>

        <Panel title="Focus this week" action={<span className="text-sm text-muted">{formatMinutes(weekMinutes)}</span>}>
          <Bars data={week} format={formatMinutes} />
        </Panel>

        <Panel title="Active goals" action={<Link to="/goals" className="text-sm font-semibold text-accent">All goals</Link>}>
          {activeGoals.length === 0 ? (
            <Empty title="No active goals" hint="Goals you're working on will show here." />
          ) : (
            <ul className="space-y-4">
              {activeGoals.map((goal) => (
                <li key={goal._id}>
                  <div className="mb-1.5 flex justify-between gap-3 text-sm">
                    <span className="truncate font-medium">{goal.title}</span>
                    <span className="tabular-nums text-muted">{goal.progress || 0}%</span>
                  </div>
                  <Progress value={goal.progress} label={goal.title} />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recent activity">
          {activity.length === 0 ? (
            <Empty title="Nothing yet" hint="Check in a habit or finish a focus session." />
          ) : (
            <ul className="divide-y divide-line">
              {activity.map((item, i) => (
                <li key={i} className="flex justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0">
                  <span className="min-w-0 truncate">{item.title}</span>
                  <span className="shrink-0 text-muted">{shortDate(item.date)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
