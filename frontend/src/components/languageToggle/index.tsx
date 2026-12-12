"use client";
import { useTheme } from "@/utils/ThemeProvider";
import type { Language } from "@/utils/types";

const OPTIONS: { value: Language; label: string }[] = [
  { value: "en", label: "English" },
  { value: "jp", label: "日本語" },
  { value: "both", label: "Both" },
];

export default function LanguageToggle({ value, onChange }: { value: Language; onChange: (v: Language) => void }) {
  const { dark } = useTheme()!;
  return (
    <div role="group" aria-label="Summary language" className={`inline-flex rounded overflow-hidden border ${dark ? "border-gray-600" : "border-gray-300"}`}>
      {OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
          className={`px-3 py-1 text-sm transition ${
            value === opt.value ? "bg-blue-600 text-white" : dark ? "bg-gray-800 hover:bg-gray-700" : "bg-white hover:bg-gray-100"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
