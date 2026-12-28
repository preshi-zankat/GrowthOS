import { Check } from "lucide-react";
import Brand from "./Brand.jsx";
import ThemeToggle from "./ThemeToggle.jsx";

const points = [
  "Daily habit check-ins and streaks",
  "Goals and skills with visible progress",
  "Focus timer, journal and AI coach",
];

export default function AuthLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="hidden w-[42%] flex-col justify-center gap-8 bg-[#1f4fe0] p-12 text-white lg:flex dark:bg-[#3b4252]">
        <h2 className="max-w-sm text-4xl font-bold leading-tight">Your progress, in one clear place.</h2>
        <ul className="space-y-4">
          {points.map((point) => (
            <li key={point} className="flex items-center gap-3">
              <span className="flex h-6 w-6 items-center justify-center rounded-sm bg-white/20">
                <Check size={15} />
              </span>
              {point}
            </li>
          ))}
        </ul>
      </aside>
      <div className="flex flex-1 flex-col">
        <div className="flex items-center justify-between p-4 sm:px-8">
          <Brand />
          <ThemeToggle />
        </div>
        <main className="flex flex-1 items-center justify-center px-4 pb-12 pt-4">
          <div className="card w-full max-w-md p-6 sm:p-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
