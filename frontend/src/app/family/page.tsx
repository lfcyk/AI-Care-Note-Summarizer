"use client";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays } from "lucide-react";
import { useMemo } from "react";
import FamilyCard from "@/components/familyCard";
import LanguageToggle from "@/components/languageToggle";
import { displayName, useMe } from "@/components/navbar";
import PageShell, { PageHeader } from "@/components/pageShell";
import { CardSkeletons, EmptyState, ErrorBox } from "@/components/states";
import api, { errorMessage } from "@/utils/api";
import { formatDay } from "@/utils/format";
import type { FamilySummary } from "@/utils/types";
import { useLanguage } from "@/utils/useLanguage";

export default function FamilyPage() {
  const [language, setLanguage] = useLanguage();
  const { data: me } = useMe();
  const summaries = useQuery<FamilySummary[]>({
    queryKey: ["family-summaries"],
    queryFn: async () => (await api.get("/api/family/carenotes/")).data,
    refetchInterval: 60_000,
  });

  // Group updates by day for a care-log style timeline.
  const days = useMemo(() => {
    const groups: { day: string; items: FamilySummary[] }[] = [];
    for (const s of summaries.data ?? []) {
      const day = formatDay(s.created_at);
      const last = groups[groups.length - 1];
      if (last?.day === day) last.items.push(s);
      else groups.push({ day, items: [s] });
    }
    return groups;
  }, [summaries.data]);

  return (
    <PageShell>
      <PageHeader
        eyebrow="Family portal"
        title={me ? `Hello, ${displayName(me).split(" ")[0]}` : "Care updates"}
        subtitle="Daily updates from the care team, summarized for you."
        actions={<LanguageToggle value={language} onChange={setLanguage} />}
      />

      {summaries.isPending ? (
        <CardSkeletons count={2} />
      ) : summaries.isError ? (
        <ErrorBox message={errorMessage(summaries.error, "Could not load updates.")} onRetry={() => summaries.refetch()} />
      ) : days.length === 0 ? (
        <EmptyState title="No updates yet" message="When the care team writes a note for you, its summary will appear here." />
      ) : (
        <div className="mx-auto w-full max-w-3xl space-y-10">
          {days.map(({ day, items }) => (
            <section key={day}>
              <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300">
                <CalendarDays size={16} className="text-brand-600 dark:text-brand-400" /> {day}
              </h2>
              <ol className="relative space-y-4 border-l-2 border-brand-100 pl-6 dark:border-brand-900/60">
                {items.map((s) => (
                  <li key={s.id} className="relative">
                    <span className="absolute -left-[31px] top-6 h-3 w-3 rounded-full border-2 border-white bg-brand-500 ring-4 ring-brand-100 dark:border-slate-950 dark:ring-brand-900/60" aria-hidden />
                    <FamilyCard summary={s} language={language} />
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
    </PageShell>
  );
}
