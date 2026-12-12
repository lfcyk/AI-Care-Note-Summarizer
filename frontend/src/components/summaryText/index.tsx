import { Sparkles } from "lucide-react";
import type { Language } from "@/utils/types";

export default function SummaryText({ en, jp, language }: { en: string | null; jp: string | null; language: Language }) {
  return (
    <div className="rounded-xl border border-brand-100 bg-brand-50/60 p-4 dark:border-brand-900/50 dark:bg-brand-950/30">
      <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-brand-700 dark:text-brand-400">
        <Sparkles size={13} /> AI summary
      </p>
      <div className="space-y-2 text-[15px] leading-relaxed text-slate-800 dark:text-slate-100">
        {language !== "jp" && en && <p lang="en">{en}</p>}
        {language === "both" && en && jp && <div className="h-px bg-brand-100 dark:bg-brand-900/50" />}
        {language !== "en" && jp && <p lang="ja">{jp}</p>}
      </div>
    </div>
  );
}
