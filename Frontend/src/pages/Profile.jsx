import { useState } from "react";
import { Download, Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext.jsx";
import { updateProfile } from "../services/Userservice.js";
import Modal from "../components/Modal.jsx";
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

export default function Profile() {
  const { user, refreshSession, logout, logoutAll, actionLoading } = useAuth();
  const { theme, setTheme, textSize, setTextSize } = useTheme();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  function open() {
    setError("");
    setForm({ username: user?.username || "", bio: user?.bio || "", timezone: user?.timezone || "UTC" });
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await updateProfile(form);
      setForm(null);
      await refreshSession();
    } catch (err) {
      setError(err?.response?.data?.message || "Couldn't update your profile");
    } finally {
      setSaving(false);
    }
  }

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

  const rows = [["Username", user?.username], ["Email", user?.email], ["Timezone", user?.timezone || "UTC"], ["Bio", user?.bio || "Not added yet"]];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title="Profile" subtitle="Your details, appearance, data and account">
        <button type="button" onClick={open} className="btn-primary">Edit profile</button>
      </PageHeader>

      <ErrorNote message={problem} />

      <ProfilePhoto />

      <dl className="card divide-y divide-line">
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-1 p-4 sm:grid-cols-[10rem_1fr] sm:p-5">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="break-words text-sm font-medium">{value}</dd>
          </div>
        ))}
      </dl>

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
          <button type="button" disabled={actionLoading} onClick={() => logout().catch(() => {})} className="btn-outline">Log out</button>
          <button type="button" disabled={actionLoading} onClick={() => logoutAll().catch(() => {})} className="btn-outline text-danger">Log out of all devices</button>
        </div>
      </Panel>

      {form && (
        <Modal title="Edit profile" onClose={() => setForm(null)}>
          <form onSubmit={save} className="space-y-4">
            <ErrorNote message={error} />
            <label className="block"><span className="label">Username</span><input autoFocus value={form.username} onChange={(e) => set("username", e.target.value)} className="input" /></label>
            <label className="block"><span className="label">Timezone</span><input value={form.timezone} onChange={(e) => set("timezone", e.target.value)} placeholder="e.g. Asia/Kolkata" className="input" /></label>
            <label className="block"><span className="label">Bio</span><textarea rows={3} value={form.bio} onChange={(e) => set("bio", e.target.value)} className="input" /></label>
            <button type="submit" disabled={saving} className="btn-primary w-full">{saving ? "Saving..." : "Save changes"}</button>
          </form>
        </Modal>
      )}
    </div>
  );
}