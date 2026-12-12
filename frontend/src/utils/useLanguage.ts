"use client";
import { useEffect, useState } from "react";
import type { Language } from "./types";

const KEY = "summary_language";

export function useLanguage() {
  const [language, setLanguage] = useState<Language>("both");

  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    if (saved === "en" || saved === "jp" || saved === "both") setLanguage(saved);
  }, []);

  const update = (value: Language) => {
    setLanguage(value);
    localStorage.setItem(KEY, value);
  };

  return [language, update] as const;
}
