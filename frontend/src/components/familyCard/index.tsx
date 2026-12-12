"use client";
import SummaryText from "@/components/summaryText";
import { formatDate } from "@/utils/format";
import { useTheme } from "@/utils/ThemeProvider";
import type { FamilySummary, Language } from "@/utils/types";

export default function FamilyCard({ summary, language }: { summary: FamilySummary; language: Language }) {
  const { dark } = useTheme()!;
  return (
    <article className={`${dark ? "bg-gray-800 text-white border-gray-700" : "bg-white text-black border-gray-100"} rounded-lg shadow p-4 flex flex-col gap-3 border`}>
      <span className="text-sm font-medium text-gray-500">{summary.patient_name || "Your family member"}</span>
      <SummaryText en={summary.summary_en} jp={summary.summary_jp} language={language} />
      <footer className="flex justify-between text-xs text-gray-400 mt-auto pt-2">
        <span>From {summary.author}</span>
        <span>{formatDate(summary.created_at)}</span>
      </footer>
    </article>
  );
}
