import { useEffect, useRef, useState } from "react";
import { Clock3, Lightbulb, List, Maximize2, Minimize2, Plus, Save, Search, SquareCheck, Trash2 } from "lucide-react";
import { useResource } from "../hooks/useResource.js";
import { useAuth } from "../context/AuthContext.jsx";
import { getJournalEntries, createJournalEntry, updateJournalEntry, deleteJournalEntry } from "../services/Journalservice.js";
import { localKey, shortDate } from "../utils/dates.js";
import { readStore, writeStore } from "../utils/storage.js";
import { Confirm, ErrorNote, PageHeader } from "../components/ui.jsx";
import PageSkeleton from "../components/PageSkeleton.jsx";
import DatePicker from "../components/DatePicker.jsx";

const moods = {
  happy: "😊", excited: "🤩", motivated: "🔥", confident: "😎", grateful: "🙏", loved: "🥰", calm: "😌", reflective: "🤔",
  neutral: "😐", tired: "😴", bored: "🥱", confused: "😕", anxious: "😟", stressed: "😣", sad: "😢", angry: "😠",
};
const customFaces = ["✨", "🥳", "💪", "🌈", "🌧️", "🤯", "😇", "🤗", "😤", "🫠"];
// Custom moods are stored as "emoji name", for example "🥳 party".
const faceOf = (mood = "") => moods[mood] || mood.split(" ")[0];
const nameOf = (mood = "") => (moods[mood] ? mood : mood.split(" ").slice(1).join(" ") || mood);
const prompts = [
  "What went well today?",
  "What was difficult, and what did I learn?",
  "Three things I am grateful for:",
  "What will I focus on tomorrow?",
  "Something I want to remember:",
];
const styles = ["ruled", "grid", "dotted", "plain"];
const tints = ["white", "cream", "mint", "rose"];
const fonts = {
  handwriting: { fontFamily: "'Caveat Variable', cursive", sizes: [20, 24, 28] },
  serif: { fontFamily: "'Lora Variable', Georgia, serif", sizes: [15, 17, 20] },
  simple: { fontFamily: "var(--font-sans)", sizes: [15, 17, 20] },
};
const sizes = ["small", "medium", "large"];

const blank = () => ({ title: "", content: "", mood: "reflective", tags: "", date: localKey(new Date()) });
const toForm = (entry) => ({
  title: entry.title || "",
  content: entry.content,
  mood: entry.mood,
  tags: (entry.tags || []).join(", "),
  date: localKey(entry.entryDate || entry.createdAt),
});

export default function Journal() {
  const { user } = useAuth();
  const { data: entries, setData, loading, error, reload } = useResource(getJournalEntries, []);
  // Unsaved text is kept in this browser, per account and per page, until you save or discard it.
  const draftKey = (id) => `journal-draft:${user?.email}:${id || "new"}`;

  const [openId, setOpenId] = useState(null);
  const [form, setForm] = useState(() => readStore(draftKey(null)) || blank());
  const [dirty, setDirty] = useState(() => Boolean(readStore(draftKey(null))));
  const [look, setLook] = useState(() => ({ style: "ruled", tint: "cream", font: "handwriting", size: "medium", ...readStore("journal-look") }));
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [full, setFull] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const textRef = useRef(null);
  const moodKey = `journal-moods:${user?.email}`;
  const [myMoods, setMyMoods] = useState(() => readStore(moodKey) || []);
  const [newMood, setNewMood] = useState(null);

  const font = fonts[look.font] || fonts.handwriting;
  const fontSize = font.sizes[Math.max(0, sizes.indexOf(look.size))];
  const rule = Math.round(fontSize * (look.font === "handwriting" ? 1.5 : 1.9));

  // Grow the textarea with the text so the ruled lines stay aligned.
  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [form.content, look, full, loading]);

  useEffect(() => {
    if (!full) return undefined;
    const onKey = (e) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [full]);

  if (loading) return <PageSkeleton />;

  const update = (changes) => {
    const next = { ...form, ...changes };
    setForm(next);
    setDirty(true);
    setStatus("");
    writeStore(draftKey(openId), next);
  };

  const changeLook = (changes) => {
    const next = { ...look, ...changes };
    setLook(next);
    writeStore("journal-look", next);
  };

  function open(entry) {
    const id = entry?._id || null;
    const draft = readStore(draftKey(id));
    setOpenId(id);
    setForm(draft || (entry ? toForm(entry) : blank()));
    setDirty(Boolean(draft));
    setProblem("");
    setStatus("");
  }

  function discard() {
    writeStore(draftKey(openId), null);
    const entry = entries.find((e) => e._id === openId);
    setForm(entry ? toForm(entry) : blank());
    setDirty(false);
    setProblem("");
  }

  // Adds text on a new line at the end of the page.
  const insert = (text) => {
    const gap = form.content && !form.content.endsWith("\n") ? "\n" : "";
    update({ content: `${form.content}${gap}${text}` });
    requestAnimationFrame(() => textRef.current?.focus());
  };

  async function save() {
    if (saving) return;
    if (!form.content.trim()) return setProblem("Write something before saving");
    setSaving(true);
    setProblem("");
    const original = entries.find((e) => e._id === openId);
    const payload = {
      title: form.title.trim() || "Daily reflection",
      content: form.content,
      mood: form.mood,
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
    };
    // Only send the date when it was actually changed, so the original time is kept.
    const previousDate = original ? toForm(original).date : localKey(new Date());
    if (form.date && form.date !== previousDate) payload.entryDate = new Date(`${form.date}T12:00:00`).toISOString();

    try {
      const saved = openId ? await updateJournalEntry(openId, payload) : await createJournalEntry(payload);
      writeStore(draftKey(openId), null);
      setData((prev) =>
        [saved, ...prev.filter((e) => e._id !== saved._id)].sort((a, b) => new Date(b.entryDate) - new Date(a.entryDate))
      );
      setOpenId(saved._id);
      setForm(toForm(saved));
      setDirty(false);
      setStatus("Saved");
    } catch (err) {
      setProblem(err?.response?.data?.message || "Couldn't save the entry. Your text is still here.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    try {
      await deleteJournalEntry(openId);
      writeStore(draftKey(openId), null);
      setData((prev) => prev.filter((e) => e._id !== openId));
      open(null);
    } catch (err) {
      setProblem(err?.response?.data?.message || "Couldn't delete the entry");
    }
    setConfirmDelete(false);
  }

  const onKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      save();
    }
  };

  const needle = query.trim().toLowerCase();
  const found = entries.filter((e) =>
    `${e.title} ${e.content} ${e.mood} ${(e.tags || []).join(" ")}`.toLowerCase().includes(needle)
  );
  // Includes moods used on saved pages, so they also show up on another device.
  const custom = [...new Set([...myMoods, ...entries.map((e) => e.mood), form.mood])].filter((m) => m && !moods[m]);
  const removable = myMoods.includes(form.mood) && !entries.some((e) => e.mood === form.mood);

  function saveMoods(list) {
    setMyMoods(list);
    writeStore(moodKey, list.length ? list : null);
  }

  function addMood() {
    const name = newMood.name.trim().replace(/\s+/g, " ").toLowerCase();
    if (!name) return;
    const mood = moods[name] ? name : custom.find((m) => nameOf(m) === name) || `${newMood.face} ${name}`;
    if (!moods[mood] && !myMoods.includes(mood)) saveMoods([...myMoods, mood]);
    update({ mood });
    setNewMood(null);
  }

  function removeMood() {
    saveMoods(myMoods.filter((m) => m !== form.mood));
    update({ mood: "reflective" });
  }

  const words = form.content.trim() ? form.content.trim().split(/\s+/).length : 0;

  const picker = (label, key, options) => (
    <label className="flex items-center gap-1.5 text-xs text-muted">
      {label}
      <select value={look[key]} onChange={(e) => changeLook({ [key]: e.target.value })} className="input w-auto py-1.5 capitalize">
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );

  return (
    <div className="space-y-5">
      <PageHeader title="Journal" subtitle="Your private notebook. Write as much as you like.">
        <button type="button" onClick={() => open(null)} className="btn-primary"><Plus size={16} /> New page</button>
      </PageHeader>
      <ErrorNote message={error} onRetry={reload} />

      <div className="grid items-start gap-5 lg:grid-cols-[16rem_1fr]">
        {/* Notebook */}
        <section
          onKeyDown={onKeyDown}
          aria-label="Notebook page"
          className={`min-w-0 lg:col-start-2 lg:row-start-1 ${full ? "fixed inset-0 z-40 overflow-y-auto bg-bg p-3 sm:p-6" : ""}`}
        >
          <div className={full ? "mx-auto max-w-4xl" : ""}>
            <div className="card flex flex-wrap items-center gap-2 rounded-b-none p-2">
              {picker("Paper", "style", styles)}
              {picker("Colour", "tint", tints)}
              {picker("Font", "font", Object.keys(fonts))}
              {picker("Size", "size", sizes)}
              <div className="ml-auto flex gap-1">
                <button type="button" title="Add bullet" aria-label="Add bullet" onClick={() => insert("• ")} className="icon-btn"><List size={17} /></button>
                <button type="button" title="Add checkbox" aria-label="Add checkbox" onClick={() => insert("☐ ")} className="icon-btn"><SquareCheck size={17} /></button>
                <button type="button" title="Add time" aria-label="Add time" onClick={() => insert(`${new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })} - `)} className="icon-btn"><Clock3 size={17} /></button>
                <button type="button" title="Full screen" aria-label={full ? "Exit full screen" : "Full screen"} onClick={() => setFull(!full)} className="icon-btn">
                  {full ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
                </button>
              </div>
            </div>

            <div
              className="paper border-x border-line shadow-md"
              data-style={look.style}
              data-tint={look.tint}
              style={{ "--rule": `${rule}px`, fontFamily: font.fontFamily }}
            >
              <div className="border-l-2 border-[#dc4c64]/50 ml-4 px-3 pb-6 pt-5 sm:ml-12 sm:px-6">
                <div className="flex flex-wrap items-center gap-3 font-sans">
                  <DatePicker label="Date" clearable={false} value={form.date} onChange={(date) => update({ date })} className="!w-auto bg-transparent py-1.5" />
                </div>

                <div className="mt-4 font-sans">
                  <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Mood">
                    {[...Object.keys(moods), ...custom].map((mood) => (
                      <button type="button" key={mood} title={nameOf(mood)} aria-label={nameOf(mood)} aria-pressed={form.mood === mood} onClick={() => update({ mood })} className={`h-9 w-9 rounded text-lg ${form.mood === mood ? "bg-soft ring-2 ring-accent" : "opacity-60 hover:opacity-100"}`}>
                        {faceOf(mood)}
                      </button>
                    ))}
                    <button type="button" aria-expanded={Boolean(newMood)} onClick={() => setNewMood(newMood ? null : { face: customFaces[0], name: "" })} className="chip ml-1 flex items-center gap-1 normal-case">
                      <Plus size={14} /> Custom
                    </button>
                  </div>
                  <p className="mt-2 text-sm text-muted">
                    Feeling <span className="font-semibold capitalize">{nameOf(form.mood)}</span>
                    {removable && <button type="button" onClick={removeMood} className="ml-3 text-danger underline">Remove this mood</button>}
                  </p>

                  {newMood && (
                    <div className="card mt-2 space-y-3 p-3">
                      <div className="flex flex-wrap gap-1" role="group" aria-label="Choose an emoji">
                        {customFaces.map((face) => (
                          <button type="button" key={face} aria-label={`Emoji ${face}`} aria-pressed={newMood.face === face} onClick={() => setNewMood({ ...newMood, face })} className={`h-9 w-9 rounded text-lg ${newMood.face === face ? "bg-soft ring-2 ring-accent" : ""}`}>
                            {face}
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          autoFocus
                          aria-label="Mood name"
                          maxLength={20}
                          value={newMood.name}
                          onChange={(e) => setNewMood({ ...newMood, name: e.target.value })}
                          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addMood(); } }}
                          placeholder="Your mood, e.g. hopeful"
                          className="input"
                        />
                        <button type="button" onClick={addMood} disabled={!newMood.name.trim()} className="btn-primary">Add</button>
                      </div>
                    </div>
                  )}
                </div>

                <input
                  aria-label="Title"
                  value={form.title}
                  onChange={(e) => update({ title: e.target.value })}
                  placeholder="Give this page a title..."
                  className="mt-4 w-full bg-transparent text-2xl font-bold outline-none placeholder:text-muted sm:text-3xl"
                />
                <textarea
                  ref={textRef}
                  aria-label="Journal text"
                  value={form.content}
                  onChange={(e) => update({ content: e.target.value })}
                  placeholder="Dear diary..."
                  className={`paper-text mt-3 block w-full resize-none overflow-hidden outline-none placeholder:text-muted ${full ? "min-h-[70vh]" : "min-h-[55vh]"}`}
                  style={{ fontSize }}
                />
                <input
                  aria-label="Tags, separated by commas"
                  value={form.tags}
                  onChange={(e) => update({ tags: e.target.value })}
                  placeholder="Tags: study, family, ideas"
                  className="mt-4 w-full border-t border-line bg-transparent pt-3 font-sans text-base outline-none placeholder:text-muted sm:text-sm"
                />
              </div>
            </div>

            <div className="card space-y-3 rounded-t-none p-3">
              <div className="flex items-center gap-2 overflow-x-auto">
                <Lightbulb size={16} className="shrink-0 text-muted" />
                {prompts.map((p) => (
                  <button type="button" key={p} onClick={() => insert(`${p}\n`)} className="chip shrink-0 normal-case">{p}</button>
                ))}
              </div>
              <ErrorNote message={problem} />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p role="status" className="text-xs text-muted">
                  {words} {words === 1 ? "word" : "words"} · {dirty ? "Unsaved, draft kept on this device" : status || (openId ? "Saved page" : "New page")}
                </p>
                <div className="flex gap-2">
                  {openId && <button type="button" aria-label="Delete page" onClick={() => setConfirmDelete(true)} className="icon-btn"><Trash2 size={16} /></button>}
                  {dirty && <button type="button" onClick={discard} className="btn-outline">Discard</button>}
                  <button type="button" disabled={saving || !dirty} onClick={save} className="btn-primary"><Save size={16} /> {saving ? "Saving..." : "Save page"}</button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Index of pages */}
        <aside className="card min-w-0 lg:sticky lg:top-36 lg:col-start-1 lg:row-start-1">
          <div className="relative border-b border-line p-3">
            <Search size={15} className="pointer-events-none absolute left-6 top-1/2 -translate-y-1/2 text-muted" />
            <input aria-label="Search pages" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search pages" className="input pl-9" />
          </div>
          {found.length === 0 ? (
            <p className="p-4 text-sm text-muted">{entries.length ? "No matching pages." : "Your saved pages will appear here."}</p>
          ) : (
            <ul className="max-h-[32rem] divide-y divide-line overflow-y-auto">
              {found.map((entry) => (
                <li key={entry._id}>
                  <button type="button" aria-current={openId === entry._id} onClick={() => open(entry)} className={`w-full px-4 py-3 text-left hover:bg-subtle ${openId === entry._id ? "bg-soft" : ""}`}>
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      <span aria-hidden="true">{faceOf(entry.mood)}</span>
                      <span className="truncate">{entry.title || "Daily reflection"}</span>
                    </span>
                    <span className="mt-0.5 block text-xs text-muted">{shortDate(entry.entryDate || entry.createdAt)}</span>
                    <span className="mt-1 block truncate text-xs text-muted">{entry.content}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      {confirmDelete && (
        <Confirm title="Delete page?" message="This journal page will be removed." onConfirm={remove} onClose={() => setConfirmDelete(false)} />
      )}
    </div>
  );
}