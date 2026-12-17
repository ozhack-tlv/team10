"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  Bell,
  Check,
  ChevronDown,
  Compass,
  CornerDownLeft,
  FileText,
  Filter,
  Flag,
  GraduationCap,
  House,
  LogOut,
  MessageSquare,
  Plus,
  Search,
  Users,
  X,
} from "lucide-react";
import type { Community } from "@/lib/ozchat/types";
import { myClasses, useOzChat } from "./store";
import { useNotifications } from "./notifications";
import { THEMES, useTheme } from "./ThemeSwitcher";
import { describe } from "./NotificationsView";
import { ClassRequestButtons } from "./ClassesView";
import type { NavApi, Section } from "./nav";
import { Avatar, Card, Logo, ModeratorBadge, RoleBadge, gradientFor, timeAgo } from "./ui";

// The app shell: top bar, community rail (desktop/tablet), side panel (wide screens),
// search palette, profile menu and the bottom tab bar (phones).

export const NAV: { id: Section; label: string; icon: typeof House }[] = [
  { id: "feed", label: "פיד", icon: House },
  { id: "communities", label: "קהילות", icon: Users },
  { id: "classes", label: "כיתות", icon: GraduationCap },
  { id: "activity", label: "פוסטים", icon: FileText },
  { id: "notifications", label: "התראות", icon: Bell },
];

/** notifications plus, for moderators, the reports waiting for them */
function useUnread(): number {
  const { items } = useNotifications();
  const { me, state } = useOzChat();
  return items.length + (me?.isModerator ? state.reports.length : 0);
}

function CountBadge({ count, className = "" }: { count: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <span
      className={`min-w-5 rounded-full bg-danger px-1.5 text-center text-[11px] font-bold leading-5 text-white shadow ring-2 ring-surface ${className}`}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

/** a community as a colored tile, like a server icon */
export function CommunityTile({ community, size = 44 }: { community: Community; size?: number }) {
  const [from, to] = gradientFor(community.name);
  return (
    <span
      className="flex shrink-0 items-center justify-center font-bold text-white"
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.32,
        backgroundImage: `linear-gradient(135deg, ${from}, ${to})`,
        fontSize: size * 0.42,
      }}
      aria-hidden
    >
      {community.emoji ?? community.name.trim().charAt(0)}
    </span>
  );
}

// ------------------------------------------------------------------ community rail

export function Rail({
  section,
  communityId,
  nav,
}: {
  section: Section;
  communityId: string | null;
  nav: NavApi;
}) {
  const { state, me } = useOzChat();
  const unread = useUnread();
  const mine = state.communities.filter((c) => !!me && (c.members.includes(me.id) || c.creatorId === me.id));

  return (
    <aside
      aria-label="ניווט ראשי"
      className="sticky top-16 hidden h-[calc(100vh-4rem)] w-[4.75rem] shrink-0 flex-col items-center gap-1 overflow-y-auto py-4 md:flex"
    >
      <nav className="flex flex-col items-center gap-1">
        {NAV.map(({ id, label, icon: Icon }) => {
          const active = section === id && !communityId;
          return (
            <button
              key={id}
              type="button"
              onClick={() => nav.goSection(id)}
              aria-current={active ? "page" : undefined}
              aria-label={id === "notifications" && unread > 0 ? `${label}, ${unread} חדשות` : label}
              className={`oz-pop relative flex w-16 flex-col items-center gap-0.5 rounded-2xl py-2 text-[11px] font-bold transition duration-150 ${
                active ? "bg-brand text-on-brand shadow-sm" : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon size={20} />
              {label}
              {id === "notifications" && <CountBadge count={unread} className="absolute -top-1 end-1" />}
            </button>
          );
        })}
      </nav>

      <span className="my-2 h-0.5 w-8 rounded-full bg-slate-200" />

      <ul className="flex flex-col items-center gap-2.5">
        {mine.map((c) => {
          const active = section === "communities" && communityId === c.id;
          return (
            <li key={c.id} className="relative flex items-center">
              {/* the pill that marks the open community, like Discord */}
              <span
                aria-hidden
                className={`absolute -end-[0.9rem] w-1 rounded-full bg-brand transition-all duration-200 ${
                  active ? "h-8" : "h-0"
                }`}
              />
              <button
                type="button"
                onClick={() => nav.goCommunity(c.id)}
                title={`Oz/${c.name}`}
                aria-label={`Oz/${c.name}`}
                aria-current={active ? "page" : undefined}
                className={`oz-pop rounded-2xl transition duration-150 hover:-translate-y-0.5 hover:shadow-card-hover ${
                  active ? "ring-2 ring-brand ring-offset-2 ring-offset-canvas" : ""
                }`}
              >
                <CommunityTile community={c} />
              </button>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={() => nav.goSection("communities")}
            title="גלו קהילות"
            aria-label="גלו קהילות"
            className="oz-pop flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 text-slate-500 transition hover:border-brand hover:bg-brand/10 hover:text-brand"
          >
            <Compass size={20} />
          </button>
        </li>
      </ul>
    </aside>
  );
}

// ------------------------------------------------------------------ side panel (wide screens)

export function SidePanel({ section, communityId, nav }: { section: Section; communityId: string | null; nav: NavApi }) {
  const { state, me } = useOzChat();
  if (!me) return null;

  const myPosts = state.posts.filter((p) => p.authorId === me.id).length;
  const myCommunities = state.communities.filter((c) => c.members.includes(me.id)).length;
  const openCommunity =
    section === "communities" && communityId ? state.communities.find((c) => c.id === communityId) : undefined;
  const discover = state.communities
    .filter((c) => !c.members.includes(me.id) && c.id !== communityId)
    .sort((a, b) => b.baseMembers + b.members.length - (a.baseMembers + a.members.length))
    .slice(0, 4);

  return (
    <aside className="sticky top-20 hidden h-fit w-72 shrink-0 flex-col gap-4 py-5 xl:flex">
      <Card className="overflow-hidden">
        <div className="h-16 bg-gradient-to-br from-brand to-brand-bright opacity-90" />
        <div className="-mt-8 flex flex-col gap-3 px-4 pb-4">
          <span className="relative z-10 w-fit rounded-full ring-4 ring-surface">
            <Avatar name={me.name} size="lg" />
          </span>
          <div>
            <p className="text-lg font-extrabold leading-tight text-slate-900">{me.name}</p>
            <span className="mt-1 flex flex-wrap items-center gap-1">
              <RoleBadge role={me.role} />
              {me.isModerator && <ModeratorBadge />}
            </span>
          </div>
          <dl className="grid grid-cols-3 gap-2 text-center">
            {(
              [
                ["פוסטים", myPosts],
                ["קהילות", myCommunities],
                ["כיתות", myClasses(state.classes, me).length],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="rounded-xl bg-slate-50 py-2">
                <dd className="text-lg font-extrabold text-slate-900">{value}</dd>
                <dt className="text-xs font-semibold text-slate-500">{label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </Card>

      {openCommunity && (
        <Card className="p-4">
          <h3 className="mb-2 text-sm font-extrabold text-slate-900">על הקהילה</h3>
          <p className="text-sm leading-relaxed text-slate-600">{openCommunity.description}</p>
          <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Users size={14} /> {openCommunity.baseMembers + openCommunity.members.length} חברים
          </p>
        </Card>
      )}

      {discover.length > 0 && (
        <Card className="p-4">
          <h3 className="mb-3 flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
            <Compass size={15} className="text-brand" /> קהילות לגלות
          </h3>
          <ul className="flex flex-col gap-1">
            {discover.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => nav.goCommunity(c.id)}
                  className="flex w-full items-center gap-3 rounded-xl p-1.5 text-start transition hover:bg-slate-100"
                >
                  <CommunityTile community={c} size={36} />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-bold text-slate-900">
                      <bdi>Oz/{c.name}</bdi>
                    </span>
                    <span className="text-xs text-slate-500">{c.baseMembers + c.members.length} חברים</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </aside>
  );
}

// ------------------------------------------------------------------ search palette

interface PaletteItem {
  key: string;
  group: string;
  label: string;
  sub?: string;
  icon: ReactNode;
  run: () => void;
}

export function SearchPalette({
  nav,
  search,
  setSearch,
  onClose,
}: {
  nav: NavApi;
  search: string;
  setSearch: (value: string) => void;
  onClose: () => void;
}) {
  const { state, me } = useOzChat();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();
    const go = (fn: () => void) => () => {
      fn();
      onClose();
    };
    const list: PaletteItem[] = [];

    if (!q) {
      for (const n of NAV) {
        list.push({ key: `s:${n.id}`, group: "ניווט מהיר", label: n.label, icon: <n.icon size={16} />, run: go(() => nav.goSection(n.id)) });
      }
      return list;
    }

    list.push({
      key: "filter",
      group: "בעמוד הנוכחי",
      label: `סנן את העמוד לפי "${query.trim()}"`,
      icon: <Filter size={16} />,
      run: go(() => setSearch(query.trim())),
    });
    for (const c of state.communities.filter((c) => `${c.name} ${c.description}`.toLowerCase().includes(q)).slice(0, 5)) {
      list.push({
        key: `c:${c.id}`,
        group: "קהילות",
        label: `Oz/${c.name}`,
        sub: c.description,
        icon: <CommunityTile community={c} size={28} />,
        run: go(() => nav.goCommunity(c.id)),
      });
    }
    for (const k of myClasses(state.classes, me).filter((k) => `${k.name} ${k.teacherName}`.toLowerCase().includes(q)).slice(0, 4)) {
      list.push({
        key: `k:${k.id}`,
        group: "כיתות",
        label: k.name,
        sub: `המורה: ${k.teacherName}`,
        icon: <GraduationCap size={16} />,
        run: go(() => nav.goClass(k.id)),
      });
    }
    for (const p of state.posts.filter((p) => `${p.title} ${p.body}`.toLowerCase().includes(q)).slice(0, 6)) {
      list.push({
        key: `p:${p.id}`,
        group: "פוסטים",
        label: p.title,
        sub: p.anonymous ? "אנונימי" : p.authorName,
        icon: <MessageSquare size={16} />,
        run: go(() => nav.goPost(p.id)),
      });
    }
    return list;
  }, [query, state, me, nav, onClose, setSearch]);

  const active = Math.min(index, Math.max(0, items.length - 1));

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndex((active + 1) % Math.max(1, items.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndex((active - 1 + items.length) % Math.max(1, items.length));
    } else if (e.key === "Enter") {
      e.preventDefault();
      items[active]?.run();
    } else if (e.key === "Escape") {
      onClose();
    }
  }

  let lastGroup = "";
  return createPortal(
    <div
      className="oz-fade-in fixed inset-0 z-[80] flex items-start justify-center bg-black/50 p-4 pt-[10vh] backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="חיפוש"
        className="oz-modal flex max-h-[70vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl rounded-ss-[1.75rem] border border-slate-200 bg-surface shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-4">
          <Search size={18} className="shrink-0 text-slate-400" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIndex(0);
            }}
            onKeyDown={onKey}
            autoFocus
            placeholder="חיפוש קהילות, כיתות ופוסטים..."
            aria-label="חיפוש"
            className="min-w-0 flex-1 bg-transparent py-4 text-base text-slate-900 outline-none placeholder:text-slate-400"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="flex shrink-0 items-center gap-1 rounded-full bg-brand/10 px-2.5 py-1 text-xs font-bold text-brand"
            >
              מסנן: {search} <X size={12} />
            </button>
          )}
          <kbd className="hidden shrink-0 rounded-md border border-slate-300 px-1.5 text-xs font-semibold text-slate-500 sm:block">Esc</kbd>
        </div>
        <ul ref={listRef} role="listbox" className="overflow-y-auto p-2">
          {items.map((item, i) => {
            const header = item.group !== lastGroup ? item.group : null;
            lastGroup = item.group;
            return (
              <li key={item.key} role="presentation">
                {header && <p className="px-3 pb-1 pt-2 text-xs font-extrabold text-slate-500">{header}</p>}
                <button
                  type="button"
                  role="option"
                  aria-selected={i === active}
                  onMouseMove={() => setIndex(i)}
                  onClick={item.run}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start transition-colors ${
                    i === active ? "bg-brand/10" : ""
                  }`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center text-slate-500">{item.icon}</span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-bold text-slate-900">
                      <bdi>{item.label}</bdi>
                    </span>
                    {item.sub && <span className="truncate text-xs text-slate-500">{item.sub}</span>}
                  </span>
                  {i === active && <CornerDownLeft size={14} className="shrink-0 text-slate-400" />}
                </button>
              </li>
            );
          })}
          {query.trim() && items.length === 1 && (
            <li className="px-3 py-6 text-center text-sm text-slate-500">לא נמצאו קהילות, כיתות או פוסטים מתאימים.</li>
          )}
        </ul>
      </div>
    </div>,
    document.body,
  );
}

// ------------------------------------------------------------------ profile menu

function ProfileMenu({ nav, onSignOut }: { nav: NavApi; onSignOut: () => void }) {
  const { me } = useOzChat();
  const { theme, choose } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!me) return null;
  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="תפריט משתמש"
        className="flex items-center gap-2 rounded-full border border-slate-200 bg-surface py-1 pe-2.5 ps-1 transition hover:border-brand/50 hover:shadow-card"
      >
        <Avatar name={me.name} size="md" />
        <span className="hidden max-w-28 truncate text-sm font-bold text-slate-800 sm:block">{me.name}</span>
        <ChevronDown size={14} className={`text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="oz-fade-in absolute end-0 top-full z-50 mt-2 w-72 rounded-2xl rounded-ss-[1.75rem] border border-slate-200 bg-surface p-3 shadow-card-hover"
        >
          <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
            <Avatar name={me.name} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-base font-extrabold text-slate-900">{me.name}</p>
              <span className="mt-1 flex flex-wrap items-center gap-1">
                <RoleBadge role={me.role} />
                {me.isModerator && <ModeratorBadge />}
              </span>
            </div>
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              nav.goSection("activity");
            }}
            className="mt-2 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-100"
          >
            <FileText size={17} className="text-brand" /> הפעילות שלי
          </button>

          <p className="px-3 pb-1.5 pt-3 text-xs font-extrabold text-slate-500">ערכת נושא</p>
          <div className="grid grid-cols-2 gap-1.5">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                role="menuitemradio"
                aria-checked={theme === t.id}
                onClick={() => choose(t.id)}
                className={`flex items-center gap-2 rounded-xl border-2 px-2.5 py-2 text-xs font-bold transition ${
                  theme === t.id ? "border-brand bg-brand/10 text-brand" : "border-slate-200 text-slate-700 hover:border-slate-300"
                }`}
              >
                <span className="h-4 w-4 shrink-0 rounded-full ring-2 ring-slate-200" style={{ background: t.swatch }} />
                <span className="flex-1 text-start">{t.label}</span>
                {theme === t.id && <Check size={13} />}
              </button>
            ))}
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={onSignOut}
            className="mt-3 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-50"
          >
            <LogOut size={17} /> התנתק
          </button>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ notification bell

function BellMenu({ nav }: { nav: NavApi }) {
  const { items, dismiss, dismissAll } = useNotifications();
  const { me, state } = useOzChat();
  const unread = useUnread();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const reports = me?.isModerator ? state.reports.length : 0;
  const latest = items.slice(0, 5);

  return (
    <div ref={ref} className="relative hidden shrink-0 md:block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={unread > 0 ? `התראות, ${unread} חדשות` : "התראות"}
        className="oz-pop relative flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-surface text-slate-600 transition hover:border-brand/50 hover:text-brand hover:shadow-card"
      >
        <Bell size={19} />
        <CountBadge count={unread} className="absolute -end-1 -top-1" />
      </button>

      {open && (
        <div
          role="menu"
          className="oz-fade-in absolute end-0 top-full z-50 mt-2 w-96 max-w-[calc(100vw-2rem)] rounded-2xl rounded-ss-[1.75rem] border border-slate-200 bg-surface p-2 shadow-card-hover"
        >
          <div className="flex items-center justify-between px-3 py-2">
            <h3 className="text-base font-extrabold text-slate-900">התראות</h3>
            {items.length > 0 && (
              <button type="button" onClick={dismissAll} className="text-xs font-bold text-slate-500 hover:text-brand">
                נקה הכל
              </button>
            )}
          </div>

          {reports > 0 && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                nav.goSection("notifications");
              }}
              className="mb-1 flex w-full items-center gap-3 rounded-xl bg-accent/10 px-3 py-2.5 text-start text-sm font-bold text-accent-ink transition hover:bg-accent/15"
            >
              <Flag size={16} /> {reports} דיווחים ממתינים לטיפול
            </button>
          )}

          {latest.length === 0 && reports === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-slate-500">אין התראות חדשות</p>
          ) : (
            <ul className="flex max-h-96 flex-col overflow-y-auto">
              {latest.map((item) => {
                const { icon: Icon, title } = describe(item);
                const go = () => {
                  setOpen(false);
                  if (item.kind === "classRequest") return;
                  dismiss(item);
                  if (item.kind === "community") nav.goCommunity(item.communityId);
                  else if (item.kind === "classDecision") nav.goClass(item.classId);
                  else nav.goPost(item.postId, item.commentId);
                };
                return (
                  <li key={item.id} className="rounded-xl px-3 py-2.5 transition hover:bg-slate-50">
                    <div className="flex items-start gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
                        <Icon size={16} />
                      </span>
                      <button type="button" onClick={go} className="min-w-0 flex-1 text-start">
                        <span className="line-clamp-2 text-sm font-bold text-slate-900">
                          <bdi>{title}</bdi>
                        </span>
                        <span className="text-xs text-slate-500">{timeAgo(item.at)}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => dismiss(item)}
                        aria-label="הסר"
                        className="rounded-full p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                      >
                        <X size={15} />
                      </button>
                    </div>
                    {item.kind === "classRequest" && (
                      <div className="ms-12 mt-2">
                        <ClassRequestButtons classId={item.classId} userId={item.userId} />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              nav.goSection("notifications");
            }}
            className="mt-1 w-full rounded-xl py-2.5 text-center text-sm font-bold text-brand transition hover:bg-brand/10"
          >
            צפה בכל ההתראות
          </button>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ top bar

export function TopBar({
  nav,
  search,
  setSearch,
  onSearch,
  onSignOut,
}: {
  nav: NavApi;
  search: string;
  setSearch: (value: string) => void;
  onSearch: () => void;
  onSignOut: () => void;
}) {
  return (
    <header className="sticky top-0 z-40 h-16 border-b border-slate-200 bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1280px] items-center gap-3 px-3 md:px-4">
        <button
          type="button"
          onClick={() => nav.goSection("feed")}
          aria-label="OzChat, חזרה לפיד"
          className="flex shrink-0 items-center gap-2.5 rounded-xl transition hover:opacity-80"
        >
          <Logo />
          <span className="hidden font-display text-2xl font-extrabold text-brand sm:block" style={{ fontFamily: "var(--font-display)" }}>
            OzChat
          </span>
        </button>

        <button
          type="button"
          onClick={onSearch}
          aria-label="חיפוש"
          className="mx-auto flex h-11 min-w-0 max-w-xl flex-1 items-center gap-2.5 rounded-full border border-slate-200 bg-slate-50 px-4 text-sm text-slate-500 transition hover:border-brand/50 hover:bg-surface hover:shadow-card"
        >
          <Search size={16} className="shrink-0" />
          <span className="min-w-0 flex-1 truncate text-start">חיפוש קהילות, כיתות ופוסטים</span>
          <kbd className="hidden shrink-0 rounded-md border border-slate-300 px-1.5 text-xs font-semibold lg:block" dir="ltr">
            Ctrl K
          </kbd>
        </button>

        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            title="ניקוי הסינון"
            className="shrink-0 items-center gap-1 rounded-full bg-brand/10 px-3 py-1.5 text-xs font-bold text-brand flex max-w-[7rem] md:max-w-[12rem]"
          >
            <Filter size={12} className="shrink-0" /> <span className="truncate">{search}</span> <X size={12} className="shrink-0" />
          </button>
        )}

        <BellMenu nav={nav} />
        <ProfileMenu nav={nav} onSignOut={onSignOut} />
      </div>
    </header>
  );
}

// ------------------------------------------------------------------ phone tab bar

export function BottomBar({
  section,
  nav,
  onCreate,
}: {
  section: Section;
  nav: NavApi;
  onCreate: () => void;
}) {
  const unread = useUnread();
  const tabs = NAV.filter((n) => n.id !== "activity");
  const tab = ({ id, label, icon: Icon }: (typeof NAV)[number]) => (
    <button
      key={id}
      type="button"
      onClick={() => nav.goSection(id)}
      aria-current={section === id ? "page" : undefined}
      aria-label={id === "notifications" && unread > 0 ? `${label}, ${unread} חדשות` : label}
      className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-bold transition-colors ${
        section === id ? "text-brand" : "text-slate-500"
      }`}
    >
      <span className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${section === id ? "bg-brand/12" : ""}`}>
        <Icon size={20} />
      </span>
      {label}
      {id === "notifications" && <CountBadge count={unread} className="absolute end-[22%] top-0.5" />}
    </button>
  );

  return (
    <nav
      aria-label="ניווט ראשי"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      {tab(tabs[0])}
      {tab(tabs[1])}
      <button
        type="button"
        onClick={onCreate}
        aria-label="יצירת פוסט חדש"
        className="oz-pop relative -mt-6 flex flex-col items-center"
      >
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-on-accent shadow-card-hover ring-4 ring-surface">
          <Plus size={26} strokeWidth={2.6} />
        </span>
      </button>
      {tab(tabs[2])}
      {tab(tabs[3])}
    </nav>
  );
}
