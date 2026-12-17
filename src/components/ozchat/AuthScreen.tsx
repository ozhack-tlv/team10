"use client";

import { useState, type FormEvent } from "react";
import { GraduationCap, UserRound } from "lucide-react";
import type { Role } from "@/lib/ozchat/types";
import { useOzChat } from "./store";
import { LogoPlaceholder } from "./ui";

const inputClass =
  "w-full rounded-lg border border-slate-200 px-3 py-2.5 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";

export function AuthScreen() {
  const { login, register, loginDemo } = useOzChat();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("student");
  const [error, setError] = useState<string | null>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    const result =
      mode === "login" ? login(email, password) : register({ name, email, password, role });
    setError(result);
  }

  function switchMode(next: "login" | "signup") {
    setMode(next);
    setError(null);
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-10">
      <div className="mb-6 flex flex-col items-center gap-3">
        <LogoPlaceholder large />
        <h1 className="text-3xl font-extrabold text-slate-900">OzChat</h1>
        <p className="text-center text-slate-500">הקהילה של בית הספר, שבה לכל קול יש מקום</p>
      </div>

      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 grid grid-cols-2 rounded-lg bg-slate-100 p-1">
          {(
            [
              ["login", "התחברות"],
              ["signup", "יצירת חשבון"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => switchMode(id)}
              className={`rounded-md py-2 text-sm font-semibold transition ${
                mode === id ? "bg-white text-brand shadow-sm" : "text-slate-500"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="flex flex-col gap-3">
          {mode === "signup" && (
            <>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="שם משתמש"
                autoComplete="nickname"
                className={inputClass}
              />
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ["student", "תלמיד", UserRound],
                    ["teacher", "מורה", GraduationCap],
                  ] as const
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setRole(id)}
                    aria-pressed={role === id}
                    className={`flex items-center justify-center gap-2 rounded-lg border py-2.5 font-semibold transition ${
                      role === id
                        ? "border-brand bg-brand/10 text-brand"
                        : "border-slate-200 text-slate-600 hover:border-brand/40"
                    }`}
                  >
                    <Icon size={18} /> {label}
                  </button>
                ))}
              </div>
            </>
          )}
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="אימייל"
            autoComplete="email"
            dir="ltr"
            className={`${inputClass} text-start`}
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="סיסמה"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            dir="ltr"
            className={`${inputClass} text-start`}
          />
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
          <button
            type="submit"
            className="rounded-lg bg-brand py-2.5 font-bold text-white transition hover:bg-brand-dark"
          >
            {mode === "login" ? "התחברות" : "יצירת חשבון"}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <span className="h-px flex-1 bg-slate-200" />
          התחברות מהירה לדמו
          <span className="h-px flex-1 bg-slate-200" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => loginDemo("student")}
            className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-brand hover:text-brand"
          >
            <UserRound size={16} /> דמו כתלמיד
          </button>
          <button
            type="button"
            onClick={() => loginDemo("teacher")}
            className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-brand hover:text-brand"
          >
            <GraduationCap size={16} /> דמו כמורה
          </button>
        </div>
      </div>
    </div>
  );
}
