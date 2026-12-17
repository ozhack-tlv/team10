"use client";

import Image from "next/image";
import { useEffect, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, ChevronDown, EyeOff, GraduationCap, Inbox, ShieldCheck, Trash2, X } from "lucide-react";
import type { Post, Role } from "@/lib/ozchat/types";

export function matchesSearch(post: Post, search: string): boolean {
  const q = search.trim().toLowerCase();
  if (!q) return true;
  return [post.title, post.body, post.authorName].join(" ").toLowerCase().includes(q);
}

export type ArtName = "posts" | "communities" | "bell" | "classes" | "search" | "shield";

/** small flat pictures for empty states; they use the theme colors, so every theme gets its own */
export function Illustration({ name, className = "" }: { name: ArtName; className?: string }) {
  const brand = "var(--color-brand-bright)";
  const accent = "var(--color-accent)";
  const gold = "var(--color-gold)";
  const violet = "var(--color-violet)";
  const soft = "var(--color-slate-200)";
  const art: Record<ArtName, ReactNode> = {
    posts: (
      <>
        <circle cx="130" cy="24" r="13" fill={gold} />
        <rect x="20" y="28" width="88" height="54" rx="17" fill={brand} />
        <path d="M42 80 L36 102 L64 80Z" fill={brand} />
        <rect x="38" y="46" width="54" height="7" rx="3.5" fill="#fff" opacity=".9" />
        <rect x="38" y="60" width="34" height="7" rx="3.5" fill="#fff" opacity=".6" />
        <rect x="70" y="58" width="72" height="44" rx="15" fill={accent} />
        <path d="M122 100 L130 113 L136 100Z" fill={accent} />
        <rect x="86" y="72" width="42" height="6" rx="3" fill="#fff" opacity=".9" />
        <rect x="86" y="84" width="26" height="6" rx="3" fill="#fff" opacity=".6" />
      </>
    ),
    communities: (
      <>
        <path d="M38 78 L82 50 L120 78" stroke={soft} strokeWidth="3" strokeDasharray="5 6" fill="none" />
        <rect x="16" y="56" width="42" height="42" rx="14" fill={brand} />
        <rect x="58" y="22" width="46" height="46" rx="16" fill={accent} />
        <rect x="102" y="60" width="42" height="42" rx="14" fill={violet} />
        <circle cx="37" cy="77" r="8" fill="#fff" opacity=".9" />
        <circle cx="81" cy="45" r="9" fill="#fff" opacity=".9" />
        <circle cx="123" cy="81" r="8" fill="#fff" opacity=".9" />
        <circle cx="134" cy="28" r="9" fill={gold} />
      </>
    ),
    bell: (
      <>
        <rect x="76" y="12" width="8" height="12" rx="4" fill={brand} />
        <path d="M80 22c-19 0-31 14-31 33v14l-9 13h80l-9-13V55c0-19-12-33-31-33z" fill={brand} />
        <circle cx="80" cy="98" r="9" fill={accent} />
        <circle cx="30" cy="34" r="5" fill={gold} />
        <circle cx="132" cy="42" r="6" fill={gold} />
        <circle cx="120" cy="16" r="3.5" fill={violet} />
        <circle cx="38" cy="92" r="3.5" fill={violet} />
      </>
    ),
    classes: (
      <>
        <path d="M80 26 L138 52 L80 78 L22 52Z" fill={brand} />
        <path d="M48 66v20c0 9 15 16 32 16s32-7 32-16V66L80 82Z" fill={accent} />
        <rect x="132" y="54" width="5" height="32" rx="2.5" fill={gold} />
        <circle cx="134.5" cy="90" r="6.5" fill={gold} />
        <circle cx="26" cy="26" r="5" fill={violet} />
      </>
    ),
    search: (
      <>
        <circle cx="68" cy="54" r="31" fill={soft} />
        <circle cx="68" cy="54" r="31" stroke={brand} strokeWidth="11" fill="none" />
        <path d="M92 80 L122 108" stroke={accent} strokeWidth="13" strokeLinecap="round" />
        <circle cx="130" cy="30" r="7" fill={gold} />
        <circle cx="28" cy="96" r="5" fill={violet} />
        <path d="M54 50 Q62 40 74 44" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".8" />
      </>
    ),
    shield: (
      <>
        <path d="M80 16 L126 33 V62c0 25-19 42-46 50-27-8-46-25-46-50V33Z" fill={violet} />
        <path d="M58 64 l16 16 30-34" stroke="#fff" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <circle cx="136" cy="24" r="7" fill={gold} />
        <circle cx="24" cy="30" r="5" fill={brand} />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 160 120" aria-hidden className={className}>
      {art[name]}
    </svg>
  );
}

/** a friendly empty state: a picture or icon tile, a headline, an optional explanation and action */
export function EmptyState({
  children,
  icon,
  art,
  title,
  action,
}: {
  children?: ReactNode;
  icon?: ReactNode;
  art?: ArtName;
  title?: string;
  action?: ReactNode;
}) {
  return (
    <Card className="flex flex-col items-center gap-2 p-8 text-center sm:p-10">
      {art ? (
        <Illustration name={art} className="oz-float mb-1 h-28 w-auto" />
      ) : (
        <span className="mb-1 flex h-14 w-14 items-center justify-center rounded-2xl rounded-ss-3xl bg-brand/10 text-brand">
          {icon ?? <Inbox size={26} />}
        </span>
      )}
      {title && <h3 className="text-lg font-bold text-slate-900">{title}</h3>}
      {children && <div className="max-w-sm text-sm leading-relaxed text-slate-500">{children}</div>}
      {action && <div className="mt-2">{action}</div>}
    </Card>
  );
}

/** a shimmering placeholder block shown while data loads */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`oz-skeleton rounded-lg ${className}`} />;
}

/** placeholder shaped like a post card */
export function PostSkeleton() {
  return (
    <Card className="flex gap-3 p-4 sm:p-5">
      <Skeleton className="h-20 w-8 shrink-0" />
      <div className="flex flex-1 flex-col gap-3">
        <div className="flex items-center gap-2">
          <Skeleton className="h-7 w-7 rounded-full" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-16" />
        </div>
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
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

type ButtonVariant = "primary" | "secondary" | "accent" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-brand text-on-brand shadow-sm hover:bg-brand-dark",
  accent: "bg-accent text-on-accent shadow-sm hover:brightness-95",
  secondary: "border-2 border-slate-300 bg-surface text-slate-700 hover:border-brand/60 hover:text-brand",
  ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
  danger: "bg-danger text-white shadow-sm hover:brightness-110",
};
const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "min-h-8 gap-1.5 rounded-lg px-3 py-1 text-sm",
  md: "min-h-10 gap-2 rounded-xl px-4 py-2 text-sm",
  lg: "min-h-12 gap-2 rounded-xl px-5 py-3 text-base",
};

/** the one button style of OzChat: pick a variant and a size */
export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: { variant?: ButtonVariant; size?: ButtonSize } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      {...props}
      className={`oz-pop inline-flex items-center justify-center font-bold transition duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`}
    />
  );
}

/** the one input look: use it directly or as the class of an input/textarea */
export const inputClass =
  "w-full rounded-xl border-2 border-slate-200 bg-surface px-3.5 py-2.5 text-base text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand focus:ring-4 focus:ring-brand/15";

/** the same look, but compact: for inline reply and comment boxes */
export const inputSmClass =
  "w-full rounded-xl border-2 border-slate-200 bg-surface px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-brand focus:ring-4 focus:ring-brand/15";

export function Input({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputClass} ${className}`} />;
}

export function Textarea({ className = "", ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${inputClass} resize-none ${className}`} />;
}

/** a labelled form field (the label sits above the input) */
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-bold text-slate-800">{label}</span>
      {children}
      {hint && <span className="text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

type BadgeTone = "brand" | "ok" | "accent" | "slate" | "gold" | "violet" | "danger";
const BADGE_TONES: Record<BadgeTone, string> = {
  brand: "bg-brand/12 text-brand",
  ok: "bg-ok/12 text-emerald-700",
  accent: "bg-accent/12 text-accent-ink",
  slate: "bg-slate-100 text-slate-600",
  gold: "bg-gold/25 text-gold-ink",
  violet: "bg-violet/15 text-violet-ink",
  danger: "bg-red-50 text-red-700",
};

/** sticker-style badge: small, bold, rounded, usually with an icon */
export function Badge({ tone = "brand", children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold leading-5 ${BADGE_TONES[tone]}`}
    >
      {children}
    </span>
  );
}

/** a centered dialog over a dimmed page; Escape or a click outside closes it */
export function Modal({
  title,
  icon,
  tone = "brand",
  onClose,
  children,
}: {
  title: string;
  icon?: ReactNode;
  tone?: "brand" | "danger";
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  // rendered at the end of <body> so a card's hover styles or overflow never clip it
  return createPortal(
    <div
      className="oz-fade-in fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`oz-modal w-full max-w-md rounded-2xl border-2 bg-surface p-5 text-slate-900 shadow-2xl ${
          tone === "danger" ? "border-red-300" : "border-slate-200"
        }`}
      >
        <div className="mb-3 flex items-center gap-2.5">
          {icon && (
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                tone === "danger" ? "bg-red-50 text-red-700" : "bg-brand/10 text-brand"
              }`}
            >
              {icon}
            </span>
          )}
          <h2 className="flex-1 text-lg font-extrabold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגירה"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** trash button that opens a warning window before anything is deleted */
export function DeleteButton({ onConfirm, label = "מחק" }: { onConfirm: () => void; label?: string }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        aria-label={label}
        title={label}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold text-slate-500 transition hover:bg-red-50 hover:text-red-600"
      >
        <Trash2 size={14} />
      </button>
      {confirming && (
        <Modal title="אזהרה" tone="danger" icon={<AlertTriangle size={20} />} onClose={() => setConfirming(false)}>
          <p className="text-base font-semibold leading-relaxed text-slate-800">
            אתה עומד למחוק תוכן זה לצמיתות. פעולה זו אינה ניתנת לביטול. האם אתה בטוח?
          </p>
          <div className="mt-5 flex gap-2">
            <Button
              variant="danger"
              autoFocus
              className="flex-1"
              onClick={() => {
                setConfirming(false);
                onConfirm();
              }}
            >
              <Trash2 size={16} /> אשר מחיקה
            </Button>
            <Button variant="secondary" className="flex-1" onClick={() => setConfirming(false)}>
              ביטול
            </Button>
          </div>
        </Modal>
      )}
    </>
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

export function ModeratorBadge() {
  return (
    <Badge tone="violet">
      <ShieldCheck size={12} /> מודרטור
    </Badge>
  );
}

export function RoleBadge({ role }: { role: Role }) {
  return role === "teacher" ? (
    <Badge tone="gold">
      <GraduationCap size={12} /> מורה
    </Badge>
  ) : (
    <Badge tone="slate">תלמיד</Badge>
  );
}

export function AnonBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-anon px-2.5 py-0.5 text-xs font-bold leading-5 text-anon-fg">
      <EyeOff size={12} /> אנונימי
    </span>
  );
}

export function TeacherReplyBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-brand px-2.5 py-0.5 text-xs font-bold leading-5 text-on-brand">
      <GraduationCap size={12} /> תגובת מורה
    </span>
  );
}

/** the old name for a small colored tag; same look as Badge */
export function Pill({ children, tone = "brand" }: { children: ReactNode; tone?: "brand" | "ok" | "accent" | "slate" }) {
  return <Badge tone={tone}>{children}</Badge>;
}

// every person gets a color of their own, picked from their name
const AVATAR_COLORS: [string, string][] = [
  ["#0b8571", "#0fa68e"],
  ["#c2410c", "#f2762e"],
  ["#5b4bd6", "#8b7cf0"],
  ["#b01e54", "#e8478b"],
  ["#1f6fd6", "#4c9af5"],
  ["#15834f", "#3bbf82"],
  ["#8a5a00", "#c98a1e"],
  ["#4c3fd0", "#7a5af8"],
];

export function gradientFor(name: string): [string, string] {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

const AVATAR_SIZES = { sm: "h-7 w-7 text-xs", md: "h-9 w-9 text-sm", lg: "h-14 w-14 text-xl" };

export function Avatar({
  name,
  anonymous = false,
  size = "sm",
}: {
  name: string;
  anonymous?: boolean;
  size?: keyof typeof AVATAR_SIZES;
}) {
  const [from, to] = gradientFor(name);
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full font-bold shadow-sm ${AVATAR_SIZES[size]} ${
        anonymous ? "bg-anon text-anon-fg" : "text-white"
      }`}
      style={anonymous ? undefined : { backgroundImage: `linear-gradient(135deg, ${from}, ${to})` }}
      aria-hidden
    >
      {anonymous ? <EyeOff size={size === "lg" ? 22 : 14} /> : name.trim().charAt(0)}
    </span>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    // the "wing" corner: one larger radius on the leading corner, echoing the OzChat bird
    <div className={`rounded-2xl rounded-ss-[1.75rem] border border-slate-200 bg-surface shadow-card transition-[box-shadow,background-color,border-color,transform] duration-200 ${className}`}>
      {children}
    </div>
  );
}
