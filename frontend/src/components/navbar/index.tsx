"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, LogOut, Moon, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import React, { useEffect, useRef } from "react";
import { Logo } from "@/components/brand";
import api from "@/utils/api";
import { useTheme } from "@/utils/ThemeProvider";
import type { Me } from "@/utils/types";

export function useMe() {
  return useQuery<Me>({
    queryKey: ["me"],
    queryFn: async () => (await api.get("/auth/users/me/")).data,
    staleTime: 5 * 60 * 1000,
  });
}

export function displayName(user?: { first_name: string; last_name: string; username: string }) {
  if (!user) return "";
  return [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username;
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "?";
}

const ROLE_LABEL = { caregiver: "Caregiver", admin: "Administrator", family: "Family" };

export default function Navbar() {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { dark, toggleTheme } = useTheme()!;
  const { data: me } = useMe();
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    queryClient.clear();
    router.replace("/login");
  };

  const name = displayName(me);

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-slate-200/80 bg-white/80 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/80">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Open user menu"
              aria-expanded={menuOpen}
              className="flex items-center gap-2.5 rounded-xl py-1 pl-1 pr-2 transition hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-800 dark:bg-brand-900/60 dark:text-brand-200">
                {initials(name)}
              </span>
              <span className="hidden flex-col items-start leading-tight sm:flex">
                <span className="text-sm font-medium">{name || "…"}</span>
                {me && <span className="text-[11px] text-slate-500 dark:text-slate-400">{ROLE_LABEL[me.role]}</span>}
              </span>
              <ChevronDown size={16} className="text-slate-400" />
            </button>
            {menuOpen && (
              <div className="card absolute right-0 mt-2 w-56 overflow-hidden p-1.5 shadow-lg">
                {me && (
                  <div className="px-3 py-2">
                    <p className="text-sm font-medium">{name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">@{me.username}</p>
                  </div>
                )}
                <div className="my-1 h-px bg-slate-100 dark:bg-slate-800" />
                <button
                  onClick={logout}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  <LogOut size={16} /> Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
