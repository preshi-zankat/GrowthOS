import { ArrowRight, BarChart3, BookOpen, Check, GraduationCap, ListChecks, Sparkles, Timer } from "lucide-react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { getAccessToken } from "../services/api.js";
import Brand from "../components/Brand.jsx";
import ThemeToggle from "../components/ThemeToggle.jsx";
import { Progress } from "../components/ui.jsx";

const features = [
  { icon: ListChecks, title: "Habits", desc: "Check in daily and watch your streaks build." },
  { icon: GraduationCap, title: "Goals and skills", desc: "Set targets, log hours and see how far you've come." },
  { icon: BookOpen, title: "Journal", desc: "Write short reflections and tag your mood." },
  { icon: Timer, title: "Focus timer", desc: "Run 25, 50 or custom minute sessions." },
  { icon: BarChart3, title: "Analytics", desc: "See your week in charts built from your own data." },
  { icon: Sparkles, title: "AI coach", desc: "Ask questions and get guidance on your routine." },
];

const sample = [
  ["Morning reading", true],
  ["Workout", true],
  ["Python practice", false],
];

export default function Home() {
  const { isAuthenticated, loading, message } = useAuth();

  // Signed-in users go straight to their dashboard.
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  // A saved token means a returning user, so don't flash the sign-in buttons while checking it.
  if (loading && getAccessToken()) {
    return <div className="flex min-h-screen items-center justify-center text-muted">Opening your dashboard...</div>;
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <Brand />
          <nav className="flex items-center gap-2">
            <ThemeToggle />
            <Link to="/login" className="btn-outline">Sign in</Link>
            <Link to="/register" className="btn-primary hidden sm:inline-flex">Get started</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        {message && <p role="status" className="mt-6 rounded bg-soft px-4 py-3 text-sm">{message}</p>}

        <section className="grid items-center gap-10 py-12 lg:grid-cols-2 lg:py-20">
          <div>
            <h1 className="text-4xl font-bold leading-[1.1] sm:text-5xl">
              Small steps, <span className="text-accent">measured daily.</span>
            </h1>
            <p className="mt-5 max-w-lg text-base text-muted sm:text-lg">
              GrowthOS keeps your habits, goals, skills, journal and focus sessions in one workspace.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/register" className="btn-primary min-h-12 px-6">
                Create free account <ArrowRight size={16} />
              </Link>
              <Link to="/login" className="btn-outline min-h-12 px-6">I have an account</Link>
            </div>
          </div>

          <div className="card p-5 shadow-xl sm:p-6" aria-label="Sample preview">
            <div className="flex items-center justify-between">
              <p className="font-semibold">Today</p>
              <span className="tag">Sample preview</span>
            </div>
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {sample.map(([name, done]) => (
                <li key={name} className="flex items-center gap-3 py-3 text-sm">
                  <span className={`flex h-5 w-5 items-center justify-center rounded-sm border ${done ? "border-accent bg-accent text-on-accent" : "border-line"}`}>
                    {done && <Check size={13} />}
                  </span>
                  <span className={done ? "text-muted line-through" : "font-medium"}>{name}</span>
                </li>
              ))}
            </ul>
            <p className="mb-2 mt-5 text-sm text-muted">Daily progress: 2 of 3</p>
            <Progress value={67} label="Sample progress" />
          </div>
        </section>

        <section className="pb-14">
          <h2 className="text-2xl font-bold sm:text-3xl">What's inside</h2>
          <div className="card mt-6 grid gap-px overflow-hidden bg-line sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="bg-surface p-6">
                <Icon size={22} className="text-accent" />
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-1.5 text-sm text-muted">{desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-line py-6 text-center text-sm text-muted">© {new Date().getFullYear()} GrowthOS</footer>
    </div>
  );
}