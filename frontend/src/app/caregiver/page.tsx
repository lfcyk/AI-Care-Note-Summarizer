"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import LanguageToggle from "@/components/languageToggle";
import NoteCard from "@/components/noteCard";
import PageShell from "@/components/pageShell";
import { EmptyState, ErrorBox, Spinner } from "@/components/states";
import api, { errorMessage } from "@/utils/api";
import { useTheme } from "@/utils/ThemeProvider";
import type { CareNote, FamilyMember } from "@/utils/types";
import { useLanguage } from "@/utils/useLanguage";

const EMPTY_FORM = { patient_name: "", family: "", text: "" };

export default function CaregiverPage() {
  const { dark } = useTheme()!;
  const [language, setLanguage] = useLanguage();
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const queryClient = useQueryClient();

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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const closeModal = () => {
    setShowModal(false);
    createNote.reset();
  };

  const actionError = regenerate.error || deleteNote.error;
  const inputClass = `border rounded px-3 py-2 focus:outline-none focus:ring focus:border-blue-300 ${dark ? "bg-gray-700 border-gray-600" : "bg-white"}`;

  return (
    <PageShell>
      <div className="flex flex-wrap items-center justify-between gap-4 mt-4">
        <h1 className="text-2xl font-semibold">Care notes</h1>
        <div className="flex items-center gap-3">
          <LanguageToggle value={language} onChange={setLanguage} />
          <button className="bg-blue-600 text-white px-4 py-2 rounded shadow hover:bg-blue-700 transition" onClick={() => setShowModal(true)}>
            New note
          </button>
        </div>
      </div>

      {actionError && <ErrorBox message={errorMessage(actionError)} />}

      {notes.isPending ? (
        <Spinner label="Loading notes…" />
      ) : notes.isError ? (
        <ErrorBox message={errorMessage(notes.error, "Could not load notes.")} onRetry={() => notes.refetch()} />
      ) : notes.data.length === 0 ? (
        <EmptyState message="No notes yet. Create your first note to generate a summary for the family." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
          {notes.data.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              language={language}
              busy={(regenerate.isPending && regenerate.variables === note.id) || (deleteNote.isPending && deleteNote.variables === note.id)}
              onRegenerate={() => regenerate.mutate(note.id)}
              onDelete={() => {
                if (window.confirm("Delete this note?")) deleteNote.mutate(note.id);
              }}
            />
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={closeModal}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-note-title"
            className={`${dark ? "bg-gray-800 text-white" : "bg-white text-black"} rounded-lg shadow-lg p-8 w-full max-w-md relative`}
            onClick={(e) => e.stopPropagation()}
          >
            <button className="absolute top-2 right-3 text-gray-400 hover:text-gray-600 text-2xl" onClick={closeModal} aria-label="Close">
              &times;
            </button>
            <h2 id="new-note-title" className="text-xl font-bold mb-4 text-center">New care note</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createNote.mutate();
              }}
              className="flex flex-col gap-4"
            >
              <label className="flex flex-col gap-1 text-sm">
                Patient name
                <input name="patient_name" value={form.patient_name} onChange={handleChange} className={inputClass} placeholder="e.g. Tanaka-san" />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Share with family member
                <select name="family" value={form.family} onChange={handleChange} className={inputClass}>
                  <option value="">Don&apos;t share yet</option>
                  {familyMembers.data?.map((m) => (
                    <option key={m.id} value={m.id}>
                      {[m.first_name, m.last_name].filter(Boolean).join(" ") || m.username}
                    </option>
                  ))}
                </select>
                {familyMembers.isError && <span className="text-red-500 text-xs">Could not load family members.</span>}
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Note
                <textarea
                  name="text"
                  value={form.text}
                  onChange={handleChange}
                  className={inputClass}
                  rows={5}
                  required
                  placeholder="How was the patient today? Meals, medication, mood, activities…"
                />
              </label>
              {createNote.isError && <p className="text-red-500 text-sm">{errorMessage(createNote.error, "Could not save the note.")}</p>}
              <button type="submit" disabled={createNote.isPending} className="bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition disabled:opacity-50">
                {createNote.isPending ? "Saving…" : "Save note"}
              </button>
              <p className="text-xs text-gray-400 text-center">An English and Japanese summary is generated automatically.</p>
            </form>
          </div>
        </div>
      )}
    </PageShell>
  );
}
