import { useResource } from "../hooks/useResource.js";
import { getHabits } from "../services/Habitservice.js";
import { getGoals } from "../services/Goalservice.js";
import { getSkills } from "../services/Skillservice.js";
import { getJournalEntries } from "../services/Journalservice.js";
import { getFocusSessions } from "../services/Focusservice.js";
import { dayKey, focusByDay, formatMinutes, lastDayKeys, weekday } from "../utils/dates.js";
import { Bars, Empty, ErrorNote, PageHeader, Panel, Progress, Stats } from "../components/ui.jsx";
import PageSkeleton from "../components/PageSkeleton.jsx";

async function loadAll() {
  const [habits, goals, skills, journals, sessions] = await Promise.all([
    getHabits(), getGoals(), getSkills(), getJournalEntries(), getFocusSessions(),
  ]);
  return { habits, goals, skills, journals, sessions };
}

const average = (list) => (list.length ? Math.round(list.reduce((s, x) => s + (x.progress || 0), 0) / list.length) : 0);

export default function Analytics() {
  const { data, loading, error, reload } = useResource(loadAll, null);

  if (loading) return <PageSkeleton />;
  if (!data) return <ErrorNote message={error} onRetry={reload} />;

  const { habits, goals, skills, journals, sessions } = data;
  const doneSets = habits.map((h) => new Set((h.completedDates || []).map(dayKey)));
  const countOn = (key) => doneSets.filter((set) => set.has(key)).length;
  const focus = focusByDay(sessions);
  const checkIns = lastDayKeys(7).map((key) => ({ label: weekday(key), value: countOn(key) }));
  const history = lastDayKeys(84);
  const moods = Object.entries(
    journals.reduce((acc, e) => ({ ...acc, [e.mood]: (acc[e.mood] || 0) + 1 }), {})
  ).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-5">
      <PageHeader title="Analytics" subtitle="Built from your own check-ins and sessions">
        <button type="button" onClick={reload} className="btn-outline">Refresh</button>
      </PageHeader>
      <ErrorNote message={error} />

      <Stats items={[
        { label: "Check-ins, last 7 days", value: checkIns.reduce((s, d) => s + d.value, 0) },
        { label: "Focus, last 7 days", value: formatMinutes(focus.reduce((s, d) => s + d.value, 0)) },
        { label: "Goal progress", value: `${average(goals)}%` },
        { label: "Skill progress", value: `${average(skills)}%` },
      ]} />

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Habit check-ins per day"><Bars data={checkIns} /></Panel>
        <Panel title="Focus time per day"><Bars data={focus} format={formatMinutes} /></Panel>

        <Panel title="Consistency, last 12 weeks">
          {habits.length === 0 ? (
            <Empty title="No habits yet" hint="Darker squares mean more habits completed that day." />
          ) : (
            <>
              <div className="grid grid-flow-col grid-rows-7 gap-1">
                {history.map((key) => {
                  const ratio = countOn(key) / habits.length;
                  return (
                    <span key={key} title={`${key}: ${countOn(key)} done`} className="relative aspect-square overflow-hidden rounded-sm bg-subtle">
                      {ratio > 0 && <span className="absolute inset-0 bg-accent" style={{ opacity: 0.3 + ratio * 0.7 }} />}
                    </span>
                  );
                })}
              </div>
              <p className="mt-3 text-xs text-muted">Darker squares mean more habits completed that day.</p>
            </>
          )}
        </Panel>

        <Panel title="Journal moods">
          {moods.length === 0 ? (
            <Empty title="No entries yet" hint="Your mood mix appears after you write." />
          ) : (
            <ul className="space-y-3">
              {moods.map(([mood, count]) => (
                <li key={mood}>
                  <div className="mb-1 flex justify-between text-sm"><span className="capitalize">{mood}</span><span className="text-muted">{count}</span></div>
                  <Progress value={(count / journals.length) * 100} label={mood} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
