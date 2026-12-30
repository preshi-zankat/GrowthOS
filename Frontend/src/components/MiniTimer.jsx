import { Pause, Play, X } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { clock, useFocusTimer } from "../context/focusStore.js";

/** Slim timer bar shown at the top of every page except Focus. */
export default function MiniTimer() {
  const timer = useFocusTimer();
  const { pathname } = useLocation();
  if (pathname === "/focus" || (timer.status === "idle" && !timer.finished)) return null;

  return (
    <div className="card sticky top-[4.5rem] z-20 mb-4 flex items-center justify-between gap-2 border-accent p-2 shadow-md lg:top-[7.5rem]">
      <Link to="/focus" className="flex flex-1 items-center gap-3 px-2">
        <span className="text-sm text-muted">{timer.finished ? "Session done" : timer.phase === "break" ? "Break" : "Focus"}</span>
        <span className="font-bold tabular-nums">{timer.finished ? "Open" : clock(timer.left)}</span>
      </Link>
      {timer.finished ? (
        <button type="button" className="icon-btn" onClick={timer.dismiss} aria-label="Close notification">
          <X size={16} />
        </button>
      ) : (
        <button type="button" className="icon-btn" onClick={timer.status === "running" ? timer.pause : timer.start} aria-label={timer.status === "running" ? "Pause timer" : "Resume timer"}>
          {timer.status === "running" ? <Pause size={16} /> : <Play size={16} />}
        </button>
      )}
    </div>
  );
}