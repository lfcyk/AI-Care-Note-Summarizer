"use client";
import { Languages } from "lucide-react";
import type { Language } from "@/utils/types";

const OPTIONS: { value: Language; label: string }[] = [
  { value: "en", label: "EN" },
  { value: "jp", label: "日本語" },
  { value: "both", label: "Both" },
];

export default function LanguageToggle({ value, onChange }: { value: Language; onChange: (v: Language) => void }) {
  return (
    <div role="group" aria-label="Summary language" className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
      <Languages size={16} className="mx-1.5 text-slate-400" aria-hidden />
      {OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            value === opt.value
              ? "bg-brand-600 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
