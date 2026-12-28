import { useEffect, useRef, useState } from "react";
import {
  BarChart3, BookOpen, CalendarCheck, Check, Copy, Flame, Search,
  ArrowLeft, ArrowUp, PanelLeft, SquarePen, Sparkles, Timer, Trash2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { clock, useFocusTimer } from "../context/focusStore.js";
import { useResource } from "../hooks/useResource.js";
import { getChats, askCoach, deleteChat } from "../services/Chatservice.js";
import { useAuth } from "../context/AuthContext.jsx";
import { shortDate } from "../utils/dates.js";
import { readStore, writeStore } from "../utils/storage.js";
import { Confirm, ErrorNote } from "../components/ui.jsx";
import PageSkeleton from "../components/PageSkeleton.jsx";
import Modal from "../components/Modal.jsx";

const prompts = [
  { icon: CalendarCheck, title: "Plan my day", text: "Suggest today's plan." },
  { icon: BarChart3, title: "Review habits", text: "Analyze my habits." },
  { icon: Flame, title: "Build discipline", text: "How can I become more disciplined?" },
  { icon: BookOpen, title: "Journal summary", text: "Summarize my journal." },
];

const loadChats = () => getChats().then((chats) => [...chats].reverse());

/* Renders the common Markdown in AI replies (headings, lists, bold, code) without raw HTML. */
function inline(text) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) return <code key={i} className="rounded-sm bg-subtle px-1">{part.slice(1, -1)}</code>;
    return part;
  });
}

function Reply({ text = "" }) {
  return (
    <div className="space-y-2 break-words text-sm leading-6">
      {text.split("\n").map((line, i) => {
        const heading = line.match(/^#{1,6}\s+(.*)/);
        const bullet = line.match(/^(\s*)[*\-•]\s+(.*)/);
        const numbered = line.match(/^\s*(\d+)\.\s+(.*)/);
        if (!line.trim() || /^-{3,}$/.test(line.trim())) return null;
        if (heading) return <h3 key={i} className="pt-2 text-base font-semibold">{inline(heading[1])}</h3>;
        if (bullet || numbered) {
          return (
            <div key={i} className={`flex gap-2 ${bullet?.[1].length > 1 ? "pl-5" : ""}`}>
              <span className="shrink-0 font-semibold text-accent">{numbered ? `${numbered[1]}.` : "•"}</span>
              <span className="min-w-0">{inline(numbered ? numbered[2] : bullet[2])}</span>
            </div>
          );
        }
        return <p key={i}>{inline(line)}</p>;
      })}
    </div>
  );
}

function Avatar() {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-accent text-on-accent">
      <Sparkles size={16} />
    </span>
  );
}

function HistoryList({ chats, onPick, onDeleteAll }) {
  const [query, setQuery] = useState("");
  const found = [...chats].reverse().filter((c) => c.question.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative pb-3">
        <Search size={15} className="pointer-events-none absolute left-3 top-3 text-muted" />
        <input aria-label="Search history" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search history" className="input pl-9" />
      </div>
      {found.length === 0 ? (
        <p className="text-sm text-muted">{chats.length ? "No matching questions." : "Your past questions will appear here."}</p>
      ) : (
        <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto">
          {found.map((chat) => (
            <li key={chat._id}>
              <button type="button" onClick={() => onPick(chat._id)} className="w-full rounded px-3 py-2 text-left hover:bg-subtle">
                <span className="block truncate text-sm font-medium">{chat.question}</span>
                {chat.createdAt && <span className="block text-xs text-muted">{shortDate(chat.createdAt)}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {chats.length > 0 && (
        <button type="button" onClick={onDeleteAll} className="btn-outline mt-3 text-danger">
          <Trash2 size={15} /> Delete all history
        </button>
      )}
    </div>
  );
}

export default function AICoach() {
  const { data: chats, setData, loading, error, reload } = useResource(loadChats, []);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState("");
  const [problem, setProblem] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);
  const { user } = useAuth();
  // Chats cleared from the screen. They stay saved and remain listed in History.
  const clearedKey = `coach-cleared:${user?.email}`;
  const [cleared, setCleared] = useState(() => readStore(clearedKey) || []);
  const visible = chats.filter((c) => !cleared.includes(c._id));
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const [sidebar, setSidebar] = useState(() => readStore("coach-sidebar") !== "closed");
  const timer = useFocusTimer();

  // Show the start of a new answer rather than its last line.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const last = list.querySelector("[data-chat]:last-of-type");
    list.scrollTop = pending || !last ? list.scrollHeight : last.offsetTop - 16;
  }, [visible.length, pending, loading]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  if (loading) return <PageSkeleton />;

  async function send(question) {
    const text = question.trim();
    if (!text || pending) return;
    setPending(text);
    setInput("");
    setProblem("");
    try {
      const chat = await askCoach(text);
      setData((prev) => [...prev, chat]);
    } catch (err) {
      setProblem(err?.response?.data?.message || "Couldn't send your message");
      setInput(text);
    } finally {
      setPending("");
    }
  }

  async function copy(chat) {
    try {
      await navigator.clipboard.writeText(chat.response);
      setCopiedId(chat._id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setProblem("Couldn't copy. Select the text and copy it manually.");
    }
  }

  async function remove() {
    setDeleting(true);
    try {
      await deleteChat(toDelete._id);
      setData((prev) => prev.filter((c) => c._id !== toDelete._id));
    } catch (err) {
      setProblem(err?.response?.data?.message || "Couldn't delete the chat");
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  }

  function saveCleared(ids) {
    setCleared(ids);
    writeStore(clearedKey, ids.length ? ids : null);
  }

  function clearScreen() {
    saveCleared(chats.map((c) => c._id));
    setProblem("");
    setInput("");
  }

  async function removeAll() {
    setDeleting(true);
    setProblem("");
    const results = await Promise.allSettled(chats.map((c) => deleteChat(c._id)));
    const failed = chats.filter((_, i) => results[i].status === "rejected");
    setData(failed);
    if (failed.length) setProblem("Some chats couldn't be deleted. Please try again.");
    else saveCleared([]);
    setDeleting(false);
    setConfirmAll(false);
  }

  function jumpTo(id) {
    saveCleared(cleared.filter((x) => x !== id));
    setHistoryOpen(false);
    setTimeout(() => document.getElementById(`chat-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  }

  function toggleSidebar() {
    // Small screens show history in a pop-up, large screens in the side panel.
    if (!window.matchMedia("(min-width: 1024px)").matches) return setHistoryOpen(true);
    writeStore("coach-sidebar", sidebar ? "closed" : null);
    setSidebar(!sidebar);
  }

  function newChat() {
    clearScreen();
    setHistoryOpen(false);
    inputRef.current?.focus();
  }

  function onKeyDown(e) {
    // Enter sends, Shift+Enter adds a line. Skip while an IME is composing (e.g. Hindi typing).
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(input);
    }
  }

  const question = "ml-auto w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-3xl bg-subtle px-5 py-3 text-base leading-7 sm:text-sm sm:leading-6";
  const empty = visible.length === 0 && !pending;
  const newChatButton = (
    <button type="button" onClick={newChat} disabled={Boolean(pending)} className="btn-outline mb-3 w-full justify-start">
      <SquarePen size={16} /> New chat
    </button>
  );

  const composer = (
    <div className="mx-auto w-full max-w-3xl space-y-2">
      <ErrorNote message={problem} />
      <form
        onSubmit={(e) => { e.preventDefault(); send(input); }}
        className="flex items-end gap-2 rounded-[1.75rem] border border-line bg-surface p-2 pl-4 shadow-lg focus-within:border-accent"
      >
        <textarea
          ref={inputRef}
          rows={1}
          aria-label="Your question"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Ask your coach anything..."
          className="min-w-0 flex-1 resize-none bg-transparent py-2 text-base outline-none placeholder:text-muted"
        />
        <button type="submit" aria-label="Send" disabled={Boolean(pending) || !input.trim()} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent hover:bg-accent-hover disabled:opacity-40">
          <ArrowUp size={20} />
        </button>
      </form>
      <p className="text-center text-xs text-muted">
        Your recent habits, goals and journal entries are sent to Google Gemini. AI replies can be wrong.
      </p>
    </div>
  );

  return (
    <div className="fixed inset-0 z-40 flex bg-bg">
      {sidebar && (
        <aside className="hidden w-72 shrink-0 flex-col border-r border-line bg-surface p-3 lg:flex">
          <Link to="/dashboard" className="mb-3 flex items-center gap-2 rounded px-3 py-2 text-sm font-semibold hover:bg-subtle">
            <ArrowLeft size={16} /> Back to GrowthOS
          </Link>
          {newChatButton}
          <HistoryList chats={chats} onPick={jumpTo} onDeleteAll={() => setConfirmAll(true)} />
        </aside>
      )}

      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 px-3 py-2 sm:px-4">
          <Link to="/dashboard" aria-label="Back to GrowthOS" className={`icon-btn ${sidebar ? "lg:hidden" : ""}`}>
            <ArrowLeft size={18} />
          </Link>
          <button type="button" onClick={toggleSidebar} aria-label="History" title="History" className="icon-btn">
            <PanelLeft size={18} />
          </button>
          <h1 className="min-w-0 flex-1 truncate px-1 font-semibold">AI Coach</h1>
          {(timer.status !== "idle" || timer.finished) && (
            <Link to="/focus" className="chip flex items-center gap-1 normal-case tabular-nums">
              <Timer size={14} /> {timer.finished ? "Done" : clock(timer.left)}
            </Link>
          )}
          <button type="button" onClick={newChat} disabled={Boolean(pending) || !visible.length} aria-label="New chat" title="New chat" className="icon-btn">
            <SquarePen size={18} />
          </button>
        </header>

        <ErrorNote message={error} onRetry={reload} />

        {empty ? (
          <div className="flex-1 overflow-y-auto">
            <div className="flex min-h-full flex-col items-center justify-center gap-6 p-4">
              <div className="text-center">
                <h2 className="text-2xl font-bold sm:text-3xl">How can I help today{user?.username ? `, ${user.username}` : ""}?</h2>
              </div>
              {composer}
              <div className="flex max-w-3xl flex-wrap justify-center gap-2">
                {prompts.map(({ icon: Icon, title, text }) => (
                  <button type="button" key={title} onClick={() => send(text)} className="flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm hover:border-accent">
                    <Icon size={16} className="text-accent" /> {title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            <div ref={listRef} aria-live="polite" className="relative flex-1 overflow-y-auto">
              <div className="mx-auto max-w-3xl space-y-8 px-4 py-6">
                {visible.map((chat) => (
                  <article key={chat._id} id={`chat-${chat._id}`} data-chat className="space-y-6">
                    <p className={question}>{chat.question}</p>
                    <div className="flex items-start gap-3">
                      <Avatar />
                      <div className="min-w-0 flex-1">
                        <div className="pt-1 [&>div]:text-base [&>div]:leading-7 sm:[&>div]:text-[0.95rem]"><Reply text={chat.response} /></div>
                        <div className="mt-2 flex items-center gap-1 text-xs text-muted">
                          <button type="button" onClick={() => copy(chat)} className="flex items-center gap-1 rounded px-2 py-1.5 hover:bg-subtle">
                            {copiedId === chat._id ? <Check size={13} /> : <Copy size={13} />}
                            {copiedId === chat._id ? "Copied" : "Copy"}
                          </button>
                          <button type="button" onClick={() => setToDelete(chat)} className="flex items-center gap-1 rounded px-2 py-1.5 hover:bg-subtle">
                            <Trash2 size={13} /> Delete
                          </button>
                          {chat.createdAt && <span className="ml-1">{shortDate(chat.createdAt)}</span>}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}

                {pending && (
                  <div className="space-y-6">
                    <p className={question}>{pending}</p>
                    <div className="flex items-center gap-3">
                      <Avatar />
                      <div className="flex gap-1.5" role="status" aria-label="Coach is thinking">
                        {[0, 150, 300].map((delay) => (
                          <span key={delay} className="h-2 w-2 animate-bounce rounded-full bg-accent" style={{ animationDelay: `${delay}ms` }} />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-1">{composer}</div>
          </>
        )}
      </section>

      {historyOpen && (
        <Modal title="History" onClose={() => setHistoryOpen(false)}>
          <div className="flex max-h-[60dvh] flex-col">{newChatButton}<HistoryList chats={chats} onPick={jumpTo} onDeleteAll={() => { setHistoryOpen(false); setConfirmAll(true); }} /></div>
        </Modal>
      )}
      {confirmAll && (
        <Confirm title="Delete all history?" message="Every question and answer will be permanently removed." busy={deleting} onConfirm={removeAll} onClose={() => setConfirmAll(false)} />
      )}
      {toDelete && (
        <Confirm title="Delete chat?" message="This question and its answer will be removed." busy={deleting} onConfirm={remove} onClose={() => setToDelete(null)} />
      )}
    </div>
  );
}