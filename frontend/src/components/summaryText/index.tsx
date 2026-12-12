import type { Language } from "@/utils/types";

export default function SummaryText({ en, jp, language }: { en: string | null; jp: string | null; language: Language }) {
  return (
    <div className="flex flex-col gap-1">
      {language !== "jp" && en && <p className="font-semibold" lang="en">{en}</p>}
      {language !== "en" && jp && <p className="font-semibold" lang="ja">{jp}</p>}
    </div>
  );
}
