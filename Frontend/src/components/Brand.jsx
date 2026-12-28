import { TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";

export default function Brand({ to = "/" }) {
  return (
    <Link to={to} className="flex items-center gap-2 text-lg font-bold tracking-tight">
      <span className="flex h-8 w-8 items-center justify-center rounded bg-accent text-on-accent">
        <TrendingUp size={18} />
      </span>
      GrowthOS
    </Link>
  );
}
