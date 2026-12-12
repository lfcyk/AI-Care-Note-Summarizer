import { CircleCheck, LoaderCircle, TriangleAlert } from "lucide-react";
import type { SummaryStatus } from "@/utils/types";

const STYLES = {
  pending: "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-400/20",
  done: "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-400/20",
  failed: "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-950/40 dark:text-red-300 dark:ring-red-400/20",
};
const LABELS = { pending: "Summarizing", done: "Summarized", failed: "Failed" };
const ICONS = {
  pending: <LoaderCircle size={12} className="animate-spin" />,
  done: <CircleCheck size={12} />,
  failed: <TriangleAlert size={12} />,
};

export default function StatusBadge({ status }: { status: SummaryStatus }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${STYLES[status]}`}>
      {ICONS[status]} {LABELS[status]}
    </span>
  );
}
