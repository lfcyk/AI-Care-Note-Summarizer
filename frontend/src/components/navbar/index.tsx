"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import React from "react";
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

export default function Navbar() {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const { dark, toggleTheme } = useTheme()!;
  const { data: me } = useMe();
  const router = useRouter();
  const queryClient = useQueryClient();

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    queryClient.clear();
    router.replace("/login");
  };

  const displayName = me ? [me.first_name, me.last_name].filter(Boolean).join(" ") || me.username : "";

  return (
    <nav className={`fixed top-0 left-0 right-0 w-full flex items-center justify-between px-4 py-2 shadow z-40 ${dark ? "bg-gray-800" : "bg-white"}`}>
      <span className="font-bold text-lg">AI Care Note Summarizer</span>
      <div className="flex items-center gap-4">
        <button
          className={`flex items-center gap-1 px-2 py-1 rounded transition ${dark ? "bg-gray-700 hover:bg-gray-600" : "bg-gray-200 hover:bg-gray-300"}`}
          onClick={toggleTheme}
          aria-label="Toggle dark mode"
        >
          {dark ? (
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 1 0 9.79 9.79z" fill="#FBBF24"/></svg>
          ) : (
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="#FBBF24"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" stroke="#FBBF24" strokeWidth="2"/></svg>
          )}
          <span className="hidden sm:inline">{dark ? "Dark" : "Light"}</span>
        </button>
        <div className="relative">
          <button
            className={`flex items-center gap-2 rounded-full focus:outline-none`}
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Open user menu"
            aria-expanded={menuOpen}
          >
            <span className="hidden sm:inline text-sm">{displayName}</span>
            <span className={`w-9 h-9 rounded-full flex items-center justify-center ${dark ? "bg-gray-600" : "bg-gray-300"}`}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="4" fill="#888"/><path d="M4 20c0-2.21 3.58-4 8-4s8 1.79 8 4" fill="#888"/></svg>
            </span>
          </button>
          {menuOpen && (
            <div className={`absolute right-0 mt-2 w-48 rounded shadow-lg py-2 z-10 ${dark ? "bg-gray-700" : "bg-white"}`}>
              {me && (
                <div className="px-4 py-2 text-xs text-gray-400 border-b border-gray-200/20">
                  Signed in as {me.username} ({me.role})
                </div>
              )}
              <button className={`w-full text-left px-4 py-2 ${dark ? "hover:bg-gray-600" : "hover:bg-gray-100"}`} onClick={logout}>
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
