"use client";
import SummaryText from "@/components/summaryText";
import { formatDate } from "@/utils/format";
import { useTheme } from "@/utils/ThemeProvider";
import type { CareNote, Language } from "@/utils/types";

interface NoteCardProps {
  note: CareNote;
  language: Language;
  onRegenerate: () => void;
  onDelete: () => void;
  busy?: boolean;
}

const STATUS_STYLES = {
  pending: "bg-yellow-100 text-yellow-800",
  done: "bg-green-100 text-green-800",
  failed: "bg-red-100 text-red-800",
};
const STATUS_LABELS = { pending: "Summarizing…", done: "Summary ready", failed: "Summary failed" };

export default function NoteCard({ note, language, onRegenerate, onDelete, busy }: NoteCardProps) {
  const { dark } = useTheme()!;
  return (
    <article className={`${dark ? "bg-gray-800 text-white border-gray-700" : "bg-white text-black border-gray-100"} rounded-lg shadow p-4 flex flex-col gap-3 border`}>
      <header className="flex justify-between items-start gap-2 text-xs text-gray-400">
        <div className="flex flex-col">
          <span className="text-sm font-medium text-gray-500">{note.patient_name || "Unnamed patient"}</span>
          {note.family_name && <span>For family: {note.family_name}</span>}
        </div>
        <span className={`px-2 py-0.5 rounded-full whitespace-nowrap ${STATUS_STYLES[note.summary_status]}`}>
          {STATUS_LABELS[note.summary_status]}
        </span>
      </header>

      {note.summary_status === "done" && <SummaryText en={note.summary_en} jp={note.summary_jp} language={language} />}

      <details className="text-sm">
        <summary className="cursor-pointer text-gray-500">Original note</summary>
        <p className={`mt-1 whitespace-pre-wrap ${dark ? "text-gray-300" : "text-gray-700"}`}>{note.text}</p>
      </details>

      <footer className="flex justify-between items-center text-xs text-gray-400 mt-auto pt-2">
        <span>
          {note.author} · {formatDate(note.created_at)}
        </span>
        <div className="flex gap-3">
          <button onClick={onRegenerate} disabled={busy || note.summary_status === "pending"} className="text-blue-500 hover:underline disabled:opacity-40 disabled:no-underline">
            Regenerate
          </button>
          <button onClick={onDelete} disabled={busy} className="text-red-500 hover:underline disabled:opacity-40">
            Delete
          </button>
        </div>
      </footer>
    </article>
  );
}
