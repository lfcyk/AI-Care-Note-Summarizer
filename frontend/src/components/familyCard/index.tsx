import { Stethoscope } from "lucide-react";
import SummaryText from "@/components/summaryText";
import { formatTime } from "@/utils/format";
import type { FamilySummary, Language } from "@/utils/types";

export default function FamilyCard({ summary, language }: { summary: FamilySummary; language: Language }) {
  return (
    <article className="card space-y-3 p-5">
      <header className="flex items-center justify-between gap-3 text-sm">
        <span className="font-semibold">{summary.patient_name || "Your family member"}</span>
        <span className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <Stethoscope size={14} /> {summary.author} · {formatTime(summary.created_at)}
        </span>
      </header>
      <SummaryText en={summary.summary_en} jp={summary.summary_jp} language={language} />
    </article>
  );
}
