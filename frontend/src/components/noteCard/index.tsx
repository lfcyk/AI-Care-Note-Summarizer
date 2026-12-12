"use client";
import { FileText, RefreshCw, Trash2, Users } from "lucide-react";
import { initials } from "@/components/navbar";
import StatusBadge from "@/components/statusBadge";
import SummaryText from "@/components/summaryText";
import { formatDate } from "@/utils/format";
import type { CareNote, Language } from "@/utils/types";

interface NoteCardProps {
  note: CareNote;
  language: Language;
  onRegenerate: () => void;
  onDelete: () => void;
  busy?: boolean;
}

export default function NoteCard({ note, language, onRegenerate, onDelete, busy }: NoteCardProps) {
  const patient = note.patient_name || "Unnamed patient";
  return (
    <article className="card flex flex-col gap-4 p-5 transition hover:shadow-md">
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sm font-semibold text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
            {initials(patient)}
          </span>
          <div className="min-w-0">
            <h3 className="truncate font-semibold">{patient}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{formatDate(note.created_at)}<span className="block">by {note.author}</span></p>
          </div>
        </div>
        <StatusBadge status={note.summary_status} />
      </header>

      {note.summary_status === "done" ? (
        <SummaryText en={note.summary_en} jp={note.summary_jp} language={language} />
      ) : note.summary_status === "pending" ? (
        <div className="space-y-2 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
          <div className="h-3 w-full animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
          <div className="h-3 w-3/4 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
        </div>
      ) : (
        <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
          The summary couldn&apos;t be generated. Try regenerating it.
        </p>
      )}

      <details className="group text-sm">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100">
          <FileText size={14} /> <span className="group-open:hidden">Show original note</span>
          <span className="hidden group-open:inline">Hide original note</span>
        </summary>
        <p className="mt-2 whitespace-pre-wrap rounded-xl border border-dashed border-slate-200 p-3 text-slate-700 dark:border-slate-700 dark:text-slate-300">{note.text}</p>
      </details>

      <footer className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        <span className="flex min-w-0 items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <Users size={14} className="shrink-0" />
          <span className="truncate">{note.family_name ? `Shared with ${note.family_name}` : "Not shared yet"}</span>
        </span>
        <div className="flex shrink-0 gap-1">
          <button onClick={onRegenerate} disabled={busy || note.summary_status === "pending"} className="btn-ghost" title="Regenerate summary">
            <RefreshCw size={14} /> Regenerate
          </button>
          <button onClick={onDelete} disabled={busy} className="btn-ghost hover:!bg-red-50 hover:!text-red-600 dark:hover:!bg-red-950/40" aria-label="Delete note" title="Delete note">
            <Trash2 size={14} />
          </button>
        </div>
      </footer>
    </article>
  );
}
