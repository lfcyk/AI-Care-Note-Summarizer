"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleCheck, ClipboardList, Clock, Plus, Search, Users, X } from "lucide-react";
import React, { useMemo, useState } from "react";
import LanguageToggle from "@/components/languageToggle";
import { displayName, useMe } from "@/components/navbar";
import NoteCard from "@/components/noteCard";
import PageShell, { PageHeader } from "@/components/pageShell";
import { CardSkeletons, EmptyState, ErrorBox } from "@/components/states";
import api, { errorMessage } from "@/utils/api";
import type { CareNote, FamilyMember } from "@/utils/types";
import { useLanguage } from "@/utils/useLanguage";

const EMPTY_FORM = { patient_name: "", family: "", text: "" };

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function StatCard({ icon: Icon, label, value, tone }: { icon: typeof ClipboardList; label: string; value: number | string; tone: string }) {
  return (
    <div className="card flex items-center gap-4 p-4">
      <span className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}>
        <Icon size={20} />
      </span>
      <div>
        <p className="text-2xl font-semibold tabular-nums leading-none">{value}</p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{label}</p>
      </div>
    </div>
  );
}

export default function CaregiverPage() {
  const [language, setLanguage] = useLanguage();
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [search, setSearch] = useState("");
  const queryClient = useQueryClient();
  const { data: me } = useMe();

  const notes = useQuery<CareNote[]>({
    queryKey: ["notes"],
    queryFn: async () => (await api.get("/api/carenotes/")).data,
    // Poll while any summary is still being generated.
    refetchInterval: (query) => (query.state.data?.some((n) => n.summary_status === "pending") ? 3000 : false),
  });

  const familyMembers = useQuery<FamilyMember[]>({
    queryKey: ["family-members"],
    queryFn: async () => (await api.get("/api/family-members/")).data,
    enabled: showModal,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["notes"] });

  const createNote = useMutation({
    mutationFn: async () =>
      api.post("/api/carenotes/", {
        text: form.text,
        patient_name: form.patient_name || null,
        family: form.family ? Number(form.family) : null,
      }),
    onSuccess: () => {
      setForm(EMPTY_FORM);
      setShowModal(false);
      invalidate();
    },
  });

  const regenerate = useMutation({
    mutationFn: async (id: number) => api.post(`/api/carenotes/${id}/regenerate_summary/`),
    onSuccess: invalidate,
  });

  const deleteNote = useMutation({
    mutationFn: async (id: number) => api.delete(`/api/carenotes/${id}/`),
    onSuccess: invalidate,
  });

  const stats = useMemo(() => {
    const list = notes.data ?? [];
    const today = new Date().toDateString();
    return {
      today: list.filter((n) => new Date(n.created_at).toDateString() === today).length,
      done: list.filter((n) => n.summary_status === "done").length,
      pending: list.filter((n) => n.summary_status !== "done").length,
      shared: list.filter((n) => n.family).length,
    };
  }, [notes.data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return notes.data ?? [];
    return (notes.data ?? []).filter((n) =>
      [n.patient_name, n.text, n.family_name, n.summary_en, n.summary_jp].some((v) => v?.toLowerCase().includes(q)),
    );
  }, [notes.data, search]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const closeModal = () => {
    setShowModal(false);
    createNote.reset();
  };

  const actionError = regenerate.error || deleteNote.error;
  const newNoteButton = (
    <button className="btn-primary" onClick={() => setShowModal(true)}>
      <Plus size={18} /> New note
    </button>
  );

  return (
    <PageShell>
      <PageHeader
        eyebrow="Caregiver dashboard"
        title={me ? `${greeting()}, ${displayName(me).split(" ")[0]}` : greeting()}
        subtitle="Log today's observations. Summaries are written for families automatically."
        actions={newNoteButton}
      />

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Overview">
        <StatCard icon={ClipboardList} label="Notes today" value={notes.data ? stats.today : "–"} tone="bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300" />
        <StatCard icon={CircleCheck} label="Summaries ready" value={notes.data ? stats.done : "–"} tone="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300" />
        <StatCard icon={Clock} label="Pending or failed" value={notes.data ? stats.pending : "–"} tone="bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300" />
        <StatCard icon={Users} label="Shared with families" value={notes.data ? stats.shared : "–"} tone="bg-brand-50 text-brand-700 dark:bg-brand-950/50 dark:text-brand-300" />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search patients or notes" className="input pl-10" aria-label="Search notes" />
        </div>
        <LanguageToggle value={language} onChange={setLanguage} />
      </div>

      {actionError && <ErrorBox message={errorMessage(actionError)} />}

      {notes.isPending ? (
        <CardSkeletons />
      ) : notes.isError ? (
        <ErrorBox message={errorMessage(notes.error, "Could not load notes.")} onRetry={() => notes.refetch()} />
      ) : notes.data.length === 0 ? (
        <EmptyState title="No care notes yet" message="Write your first note and a summary will be prepared for the family in English and Japanese." action={newNoteButton} />
      ) : filtered.length === 0 ? (
        <EmptyState title="No matches" message={`Nothing matches “${search}”.`} />
      ) : (
        <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              language={language}
              busy={(regenerate.isPending && regenerate.variables === note.id) || (deleteNote.isPending && deleteNote.variables === note.id)}
              onRegenerate={() => regenerate.mutate(note.id)}
              onDelete={() => {
                if (window.confirm("Delete this note? This can't be undone.")) deleteNote.mutate(note.id);
              }}
            />
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" onClick={closeModal}>
          <div role="dialog" aria-modal="true" aria-labelledby="new-note-title" className="card relative w-full max-w-lg p-0 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5 dark:border-slate-800">
              <div>
                <h2 id="new-note-title" className="text-lg font-semibold">New care note</h2>
                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">An English and Japanese summary is generated automatically.</p>
              </div>
              <button className="btn-ghost -mr-2 -mt-1 p-2" onClick={closeModal} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createNote.mutate();
              }}
              className="space-y-4 px-6 py-5"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium">
                  Patient name
                  <input name="patient_name" value={form.patient_name} onChange={handleChange} className="input mt-1.5" placeholder="e.g. Tanaka-san" />
                </label>
                <label className="block text-sm font-medium">
                  Share with
                  <select name="family" value={form.family} onChange={handleChange} className="input mt-1.5">
                    <option value="">Don&apos;t share yet</option>
                    {familyMembers.data?.map((m) => (
                      <option key={m.id} value={m.id}>
                        {displayName(m)}
                      </option>
                    ))}
                  </select>
                  {familyMembers.isError && <span className="mt-1 block text-xs font-normal text-red-500">Could not load family members.</span>}
                </label>
              </div>
              <label className="block text-sm font-medium">
                Observations
                <textarea
                  name="text"
                  value={form.text}
                  onChange={handleChange}
                  className="input mt-1.5 resize-y"
                  rows={6}
                  required
                  placeholder="Meals, medication, mood, sleep, activities, anything the family should know…"
                />
              </label>
              {createNote.isError && <ErrorBox message={errorMessage(createNote.error, "Could not save the note.")} />}
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={closeModal} className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
                  Cancel
                </button>
                <button type="submit" disabled={createNote.isPending} className="btn-primary">
                  {createNote.isPending ? "Saving…" : "Save note"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PageShell>
  );
}
