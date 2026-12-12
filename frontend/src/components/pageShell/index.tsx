"use client";
import Navbar from "@/components/navbar";
import { useTheme } from "@/utils/ThemeProvider";
import type { ReactNode } from "react";

export default function PageShell({ children }: { children: ReactNode }) {
  const { dark } = useTheme()!;
  return (
    <div className={`font-sans min-h-screen pt-20 pb-20 px-4 sm:px-10 ${dark ? "bg-gray-900 text-white" : "bg-gray-50 text-black"}`}>
      <Navbar />
      <main className="max-w-6xl mx-auto flex flex-col gap-6">{children}</main>
    </div>
  );
}
