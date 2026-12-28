import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import {
  BarChart3, BookOpen, GraduationCap, LayoutGrid, ListChecks, ListTodo, LogOut, MoreHorizontal,
  Settings2, Sparkles, Target, Timer, User,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import FocusProvider from "../context/FocusProvider.jsx";
import MiniTimer from "./MiniTimer.jsx";
import Brand from "./Brand.jsx";
import Modal from "./Modal.jsx";
import ThemeToggle from "./ThemeToggle.jsx";

const links = [
  { label: "Today", to: "/dashboard", icon: LayoutGrid },
  { label: "To-do", to: "/tasks", icon: ListTodo },
  { label: "Habits", to: "/habits", icon: ListChecks },
  { label: "Goals", to: "/goals", icon: Target },
  { label: "Skills", to: "/skills", icon: GraduationCap },
  { label: "Journal", to: "/journal", icon: BookOpen },
  { label: "Focus", to: "/focus", icon: Timer },
  { label: "Analytics", to: "/analytics", icon: BarChart3 },
  { label: "AI Coach", to: "/ai-coach", icon: Sparkles },
];

const mobileMain = ["/dashboard", "/tasks", "/habits", "/journal"];
const moreLinks = [
  ...links.filter((l) => !mobileMain.includes(l.to)),
  { label: "Profile", to: "/profile", icon: User },
  { label: "Settings", to: "/settings", icon: Settings2 },
];

const tab = "flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-medium";

export default function ProtectedLayout() {
  const { user, logout, actionLoading } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);
  const signOut = () => logout().catch(() => {});

  return (
    <FocusProvider>
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
          <Brand to="/dashboard" />
          <div className="flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <Link to="/settings" aria-label="Settings" className="icon-btn hidden lg:inline-flex">
              <Settings2 size={18} />
            </Link>
            <Link
              to="/profile"
              aria-label="Profile"
              className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-soft text-xs font-bold uppercase"
            >
              {user?.photoUrl ? (
                <img src={user.photoUrl} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
              ) : (
                (user?.username || "U").trim().slice(0, 2)
              )}
            </Link>
            <button type="button" onClick={signOut} disabled={actionLoading} aria-label="Log out" className="icon-btn">
              <LogOut size={18} />
            </button>
          </div>
        </div>
        <nav aria-label="Main" className="mx-auto hidden max-w-6xl gap-1 px-4 sm:px-6 lg:flex">
          {links.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `-mb-px flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium ${
                  isActive ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink"
                }`
              }
            >
              <Icon size={16} /> {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12 lg:pt-8">
        <MiniTimer />
        <Outlet />
      </main>

      <nav
        aria-label="Mobile"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {links.filter((l) => mobileMain.includes(l.to)).map(({ label, to, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `${tab} ${isActive ? "text-accent" : "text-muted"}`}>
            <Icon size={20} /> {label}
          </NavLink>
        ))}
        <button type="button" onClick={() => setMoreOpen(true)} className={`${tab} text-muted`}>
          <MoreHorizontal size={20} /> More
        </button>
      </nav>

      {moreOpen && (
        <Modal title="More" onClose={() => setMoreOpen(false)}>
          <div className="grid grid-cols-2 gap-2">
            {moreLinks.map(({ label, to, icon: Icon }) => (
              <Link key={to} to={to} onClick={() => setMoreOpen(false)} className="btn-outline justify-start">
                <Icon size={18} /> {label}
              </Link>
            ))}
          </div>
        </Modal>
      )}
    </div>
    </FocusProvider>
  );
}
