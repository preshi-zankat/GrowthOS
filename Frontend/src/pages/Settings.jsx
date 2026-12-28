import { useState } from "react";
import { Link } from "react-router-dom";
import { Download, Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext.jsx";
import { getHabits } from "../services/Habitservice.js";
import { getGoals } from "../services/Goalservice.js";
import { getSkills } from "../services/Skillservice.js";
import { getJournalEntries } from "../services/Journalservice.js";
import { getFocusSessions } from "../services/Focusservice.js";
import { getTasks } from "../services/Taskservice.js";
import { getChats } from "../services/Chatservice.js";
import { localKey } from "../utils/dates.js";
import { ErrorNote, PageHeader, Panel } from "../components/ui.jsx";
import ProfilePhoto from "../components/ProfilePhoto.jsx";
import AccentPicker from "../components/AccentPicker.jsx";

const themes = [["light", "Light", Sun], ["dark", "Dark", Moon], ["system", "System", Monitor]];

export default function Settings() {
  const { theme, setTheme, textSize, setTextSize } = useTheme();
  const { logout, logoutAll, actionLoading } = useAuth();
  const [busy, setBusy] = useState("");
  const [problem, setProblem] = useState("");

  async function run(name, task, fallback) {
    setBusy(name);
    setProblem("");
    try {
      await task();
    } catch (err) {
      setProblem(err?.response?.data?.message || fallback);
    } finally {
      setBusy("");
    }
  }

  const download = () =>
    run("export", async () => {
      const [habits, goals, skills, journals, focusSessions, tasks, chats] = await Promise.all([
        getHabits(), getGoals(), getSkills(), getJournalEntries(), getFocusSessions(), getTasks(), getChats(),
      ]);
      const data = { exportedAt: new Date().toISOString(), habits, goals, skills, journals, focusSessions, tasks, chats };
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `growthos-data-${localKey(new Date())}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "Couldn't prepare your data. Please try again.");

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title="Settings" subtitle="Your photo, appearance, data and account" />
      <ErrorNote message={problem} />

      <ProfilePhoto />

      <Panel title="Appearance">
        <div className="space-y-5">
          <div>
            <span className="label">Theme</span>
            <div className="grid grid-cols-3 gap-2">
              {themes.map(([value, label, Icon]) => (
                <button type="button" key={value} aria-pressed={theme === value} onClick={() => setTheme(value)} className={`btn min-h-14 px-2 ${theme === value ? "border-accent bg-soft" : "border-line"}`}>
                  <Icon size={18} /> {label}
                </button>
              ))}
            </div>
          </div>
          <AccentPicker />
          <div>
            <span className="label">Text size</span>
            <div className="flex flex-wrap gap-2">
              {["small", "default", "large"].map((size) => (
                <button type="button" key={size} aria-pressed={textSize === size} onClick={() => setTextSize(size)} className={`chip ${textSize === size ? "chip-on" : ""}`}>{size}</button>
              ))}
            </div>
          </div>
        </div>
      </Panel>

      <Panel title="Your data">
        <p className="mb-3 text-sm text-muted">Download your habits, goals, journal, tasks, focus sessions and AI chats as one file. Keep it private.</p>
        <button type="button" disabled={Boolean(busy)} onClick={download} className="btn-outline">
          <Download size={16} /> {busy === "export" ? "Preparing..." : "Download my data"}
        </button>
      </Panel>

      <Panel title="Account">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link to="/profile" className="btn-outline">Edit profile</Link>
          <button type="button" disabled={actionLoading} onClick={() => logout().catch(() => {})} className="btn-outline">Log out</button>
          <button type="button" disabled={actionLoading} onClick={() => logoutAll().catch(() => {})} className="btn-outline text-danger">Log out of all devices</button>
        </div>
      </Panel>
    </div>
  );
}