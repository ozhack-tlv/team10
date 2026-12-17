"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { ChevronDown, GraduationCap, KeyRound, ShieldCheck, UserRound } from "lucide-react";
import type { Role } from "@/lib/ozchat/types";
import { useOzChat } from "./store";
import { Logo } from "./ui";

const inputClass =
  "w-full rounded-lg border-2 border-slate-300 bg-surface px-3.5 py-3 text-base font-medium text-slate-900 outline-none transition placeholder:font-normal placeholder:text-slate-500 focus:border-brand focus:ring-4 focus:ring-brand/20";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-bold text-slate-800">{label}</span>
      {children}
    </label>
  );
}

export function AuthScreen() {
  const { login, register, loginDemo } = useOzChat();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("student");
  const [asModerator, setAsModerator] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const needsCode = role === "teacher" || asModerator;
    if (mode === "signup" && needsCode && !code.trim()) {
      setError("נא להזין קוד הרשאה");
      setBusy(false);
      return;
    }
    const result =
      mode === "login"
        ? await login(email, password)
        : await register({ name, email, password, role, asModerator: needsCode, code: needsCode ? code : "" });
    // on success the screen is replaced by the app, so only failures need handling here
    setError(result);
    setBusy(false);
  }

  function switchMode(next: "login" | "signup") {
    setMode(next);
    setError(null);
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-10 text-slate-900">
      <div className="mb-6 flex flex-col items-center gap-2">
        <Logo large />
        <h1 className="text-4xl font-extrabold text-slate-900">OzChat</h1>
        <p className="text-center text-base font-medium text-slate-600">הקהילה של בית הספר, שבה לכל קול יש מקום</p>
      </div>

      <div className="w-full max-w-md rounded-2xl border border-slate-300 bg-surface p-6 shadow-md">
        <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-200 p-1">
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
              aria-pressed={mode === id}
              className={`rounded-lg py-2.5 text-base font-bold transition ${
                mode === id ? "bg-surface text-brand shadow" : "text-slate-700 hover:text-slate-900"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          {mode === "signup" && (
            <>
              <Field label="שם משתמש">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="איך יקראו לך בקהילה?"
                  autoComplete="nickname"
                  className={inputClass}
                />
              </Field>
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-bold text-slate-800">סוג החשבון</span>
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
                      className={`flex items-center justify-center gap-2 rounded-lg border-2 py-3 text-base font-bold transition ${
                        role === id
                          ? "border-brand bg-brand text-white"
                          : "border-slate-300 bg-surface text-slate-700 hover:border-brand/60"
                      }`}
                    >
                      <Icon size={18} /> {label}
                    </button>
                  ))}
                </div>
              </div>
              {role === "student" && (
                <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border-2 border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-brand/50">
                  <input
                    type="checkbox"
                    checked={asModerator}
                    onChange={(e) => setAsModerator(e.target.checked)}
                    className="h-4 w-4 accent-brand"
                  />
                  <ShieldCheck size={16} className="text-brand" />
                  הירשם כמנחה / מודרטור (דורש קוד)
                </label>
              )}
              {(role === "teacher" || asModerator) && (
                <Field label="קוד הרשאה">
                  <input
                    type="password"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder={role === "teacher" ? "קוד הרשאה למורים" : "קוד הרשאה למודרטורים"}
                    autoComplete="off"
                    required
                    dir="ltr"
                    className={`${inputClass} text-start`}
                  />
                  <span className="text-xs font-medium text-slate-600">
                    {role === "teacher" ? "כל מורה הוא גם מודרטור." : "מודרטורים יכולים למחוק תוכן ולטפל בדיווחים."}
                  </span>
                </Field>
              )}
            </>
          )}
          <Field label="אימייל">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              autoComplete="email"
              dir="ltr"
              className={`${inputClass} text-start`}
            />
          </Field>
          <Field label={mode === "signup" ? "סיסמה (לפחות 6 תווים)" : "סיסמה"}>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              dir="ltr"
              className={`${inputClass} text-start`}
            />
          </Field>
          {error && (
            <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-700">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-brand py-3 text-lg font-extrabold text-white shadow transition hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60"
          >
            {busy ? "רגע..." : mode === "login" ? "התחברות" : "יצירת חשבון"}
          </button>
        </form>

        {mode === "login" && <UpgradeSection />}

        <div className="my-5 flex items-center gap-3 text-sm font-semibold text-slate-600">
          <span className="h-px flex-1 bg-slate-300" />
          התחברות מהירה לדמו
          <span className="h-px flex-1 bg-slate-300" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => loginDemo("student")}
            className="flex items-center justify-center gap-2 rounded-lg border-2 border-slate-300 py-2.5 text-base font-bold text-slate-800 transition hover:border-brand hover:text-brand"
          >
            <UserRound size={16} /> דמו כתלמיד
          </button>
          <button
            type="button"
            onClick={() => loginDemo("teacher")}
            className="flex items-center justify-center gap-2 rounded-lg border-2 border-slate-300 py-2.5 text-base font-bold text-slate-800 transition hover:border-brand hover:text-brand"
          >
            <GraduationCap size={16} /> דמו כמורה
          </button>
        </div>
      </div>
    </div>
  );
}

/** lets an existing student account become a moderator with the permission code */
function UpgradeSection() {
  const { upgradeModerator } = useOzChat();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [result, setResult] = useState<{ error?: string; message?: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!email.trim()) return setResult({ error: "נא להזין אימייל" });
    if (!code.trim()) return setResult({ error: "נא להזין קוד הרשאה" });
    setBusy(true);
    const answer = await upgradeModerator(email, code);
    setResult(answer);
    if (!answer.error) setCode("");
    setBusy(false);
  }

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-3.5 py-3 text-sm font-bold text-slate-700 transition hover:text-brand"
      >
        <ShieldCheck size={16} className="text-brand" />
        <span className="flex-1 text-start">שדרג חשבון תלמיד קיים למודרטור</span>
        <ChevronDown size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <form onSubmit={submit} className="oz-fade-in flex flex-col gap-3 px-3.5 pb-4" noValidate>
          <Field label="אימייל של החשבון">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              dir="ltr"
              className={`${inputClass} text-start`}
            />
          </Field>
          <Field label="קוד הרשאה">
            <input
              type="password"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              autoComplete="off"
              dir="ltr"
              className={`${inputClass} text-start`}
            />
          </Field>
          {result?.error && (
            <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-700">
              {result.error}
            </p>
          )}
          {result?.message && (
            <p role="status" className="rounded-lg border border-ok/40 bg-ok/10 px-3 py-2.5 text-sm font-semibold text-emerald-700">
              {result.message}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="flex items-center justify-center gap-2 rounded-lg border-2 border-brand py-2.5 font-bold text-brand transition hover:bg-brand hover:text-white disabled:opacity-60"
          >
            <KeyRound size={16} /> {busy ? "רגע..." : "שדרג למודרטור"}
          </button>
        </form>
      )}
    </div>
  );
}
