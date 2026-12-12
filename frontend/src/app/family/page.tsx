"use client";
import { useQuery } from "@tanstack/react-query";
import FamilyCard from "@/components/familyCard";
import LanguageToggle from "@/components/languageToggle";
import PageShell from "@/components/pageShell";
import { EmptyState, ErrorBox, Spinner } from "@/components/states";
import api, { errorMessage } from "@/utils/api";
import type { FamilySummary } from "@/utils/types";
import { useLanguage } from "@/utils/useLanguage";

export default function FamilyPage() {
  const [language, setLanguage] = useLanguage();
  const summaries = useQuery<FamilySummary[]>({
    queryKey: ["family-summaries"],
    queryFn: async () => (await api.get("/api/family/carenotes/")).data,
    refetchInterval: 60_000,
  });

  return (
    <PageShell>
      <div className="flex flex-wrap items-center justify-between gap-4 mt-4">
        <h1 className="text-2xl font-semibold">Care updates</h1>
        <LanguageToggle value={language} onChange={setLanguage} />
      </div>

      {summaries.isPending ? (
        <Spinner label="Loading updates…" />
      ) : summaries.isError ? (
        <ErrorBox message={errorMessage(summaries.error, "Could not load updates.")} onRetry={() => summaries.refetch()} />
      ) : summaries.data.length === 0 ? (
        <EmptyState message="No updates yet. Summaries from the care team will appear here." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
          {summaries.data.map((s) => (
            <FamilyCard key={s.id} summary={s} language={language} />
          ))}
        </div>
      )}
    </PageShell>
  );
}
