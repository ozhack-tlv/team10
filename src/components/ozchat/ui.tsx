import type { ReactNode } from "react";
import { EyeOff, GraduationCap } from "lucide-react";
import type { Role } from "@/lib/ozchat/types";

export function timeAgo(timestamp: number): string {
  const minutes = Math.max(0, Math.round((Date.now() - timestamp) / 60_000));
  if (minutes < 1) return "עכשיו";
  if (minutes < 60) return `לפני ${minutes} דקות`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours === 1 ? "לפני שעה" : `לפני ${hours} שעות`;
  const days = Math.round(hours / 24);
  return days === 1 ? "אתמול" : `לפני ${days} ימים`;
}

export function LogoPlaceholder({ large = false }: { large?: boolean }) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 font-semibold text-slate-400 ${
        large ? "h-20 w-52 text-base" : "h-10 w-28 text-xs"
      }`}
    >
      מקום ללוגו
    </div>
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
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-0.5 text-xs font-semibold text-white">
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
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
        anonymous ? "bg-slate-500" : "bg-brand"
      }`}
      aria-hidden
    >
      {anonymous ? <EyeOff size={14} /> : name.trim().charAt(0)}
    </span>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-slate-200 bg-white ${className}`}>{children}</div>;
}
