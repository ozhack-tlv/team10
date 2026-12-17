"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { ChevronDown, EyeOff, GraduationCap, Trash2 } from "lucide-react";
import type { Post, Role } from "@/lib/ozchat/types";

export function matchesSearch(post: Post, search: string): boolean {
  const q = search.trim().toLowerCase();
  if (!q) return true;
  return [post.title, post.body, post.authorName].join(" ").toLowerCase().includes(q);
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <Card className="p-8 text-center text-slate-500">
      <p>{children}</p>
    </Card>
  );
}

/** a native dropdown with the OzChat look; pass <option>/<optgroup> children */
export function Select({
  value,
  onChange,
  label,
  children,
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`relative inline-flex min-w-0 items-center ${className}`}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className="w-full cursor-pointer appearance-none truncate rounded-xl border border-slate-200 bg-surface py-2 pe-9 ps-3 text-sm font-semibold text-slate-700 shadow-card outline-none transition hover:border-brand/50 focus:border-brand focus:ring-2 focus:ring-brand/20"
      >
        {children}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute end-3 text-slate-400" />
    </label>
  );
}

/** trash button that asks "are you sure?" inline before deleting */
export function DeleteButton({ onConfirm, label = "מחק" }: { onConfirm: () => void; label?: string }) {
  const [confirming, setConfirming] = useState(false);
  if (confirming) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
        למחוק?
        <button type="button" onClick={onConfirm} className="rounded bg-red-600 px-2 py-0.5 text-white hover:bg-red-700">
          כן, מחק
        </button>
        <button type="button" onClick={() => setConfirming(false)} className="text-slate-500 hover:text-slate-800">
          ביטול
        </button>
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      aria-label={label}
      title={label}
      className="inline-flex items-center gap-1 rounded-full p-1.5 text-xs font-semibold text-slate-400 transition hover:bg-red-50 hover:text-red-600"
    >
      <Trash2 size={14} />
    </button>
  );
}

export function timeAgo(timestamp: number): string {
  const minutes = Math.max(0, Math.round((Date.now() - timestamp) / 60_000));
  if (minutes < 1) return "עכשיו";
  if (minutes < 60) return `לפני ${minutes} דקות`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours === 1 ? "לפני שעה" : `לפני ${hours} שעות`;
  const days = Math.round(hours / 24);
  return days === 1 ? "אתמול" : `לפני ${days} ימים`;
}

export function Logo({ large = false }: { large?: boolean }) {
  return (
    <Image
      src="/brand/logo.png"
      alt="OzChat"
      width={421}
      height={368}
      priority
      className={`shrink-0 ${large ? "h-28 w-auto" : "h-10 w-auto"}`}
    />
  );
}

export function RoleBadge({ role }: { role: Role }) {
  return role === "teacher" ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-xs font-semibold text-brand">
      <GraduationCap size={12} /> מורה
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
      תלמיד
    </span>
  );
}

export function AnonBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-anon px-2 py-0.5 text-xs font-semibold text-anon-fg">
      <EyeOff size={12} /> אנונימי
    </span>
  );
}

export function TeacherReplyBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white">
      <GraduationCap size={12} /> תגובת מורה
    </span>
  );
}

export function Pill({ children, tone = "brand" }: { children: ReactNode; tone?: "brand" | "ok" | "accent" | "slate" }) {
  const tones = {
    brand: "bg-brand/10 text-brand",
    ok: "bg-ok/10 text-emerald-700",
    accent: "bg-accent/15 text-amber-700",
    slate: "bg-slate-100 text-slate-600",
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function Avatar({ name, anonymous = false }: { name: string; anonymous?: boolean }) {
  return (
    <span
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
        anonymous ? "bg-anon text-anon-fg" : "bg-brand text-white"
      }`}
      aria-hidden
    >
      {anonymous ? <EyeOff size={14} /> : name.trim().charAt(0)}
    </span>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-slate-200 bg-surface shadow-card transition-[box-shadow,background-color,border-color] duration-200 ${className}`}>
      {children}
    </div>
  );
}
