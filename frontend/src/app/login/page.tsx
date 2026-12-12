"use client";

import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { useTheme } from "@/utils/ThemeProvider";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();
  const { dark } = useTheme()!;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Login failed.");
        return;
      }
      router.replace(data.redirectTo);
      router.refresh();
    } catch {
      setError("Could not reach the server.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = `w-full px-3 py-2 border rounded focus:outline-none focus:ring focus:border-blue-300 ${dark ? "bg-gray-700 border-gray-600" : "bg-white"}`;

  return (
    <div className={`flex min-h-screen items-center justify-center p-4 ${dark ? "bg-gray-900 text-white" : "bg-gray-50 text-black"}`}>
      <form onSubmit={handleSubmit} className={`${dark ? "bg-gray-800" : "bg-white"} p-8 rounded shadow-md w-full max-w-sm`}>
        <div className="flex flex-col items-center mb-4">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M12 21s-6.716-5.373-9.293-8.293A5.978 5.978 0 0 1 2 8.5C2 5.462 4.462 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.538 3 22 5.462 22 8.5c0 1.61-.613 3.117-1.707 4.207C18.716 15.627 12 21 12 21z" fill="#EF4444"/>
          </svg>
        </div>
        <h1 className="text-2xl font-bold mb-1 text-center">AI Care Note Summarizer</h1>
        <p className="text-sm text-gray-500 text-center mb-6">Sign in as a caregiver or family member</p>
        {error && <div className="mb-4 text-red-500 text-sm" role="alert">{error}</div>}
        <div className="mb-4">
          <label htmlFor="username" className="block mb-1 font-medium">Username</label>
          <input id="username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} className={inputClass} required />
        </div>
        <div className="mb-6">
          <label htmlFor="password" className="block mb-1 font-medium">Password</label>
          <input type="password" id="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} required />
        </div>
        <button type="submit" disabled={submitting} className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition disabled:opacity-50">
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
