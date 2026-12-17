"use client";

import { useState } from "react";
import { GraduationCap, House, LogOut, Search, Users } from "lucide-react";
import { COMMUNITIES } from "@/lib/ozchat/data";
import type { IdeaCategory, PostKind } from "@/lib/ozchat/types";
import { OzChatProvider, useOzChat } from "./store";
import { AuthScreen } from "./AuthScreen";
import { Composer } from "./Composer";
import { HomeView } from "./HomeView";
import { CommunityView } from "./CommunityView";
import { ForumsView } from "./ForumsView";
import { Card, LogoPlaceholder, RoleBadge } from "./ui";

export interface ComposerRequest {
  kind: PostKind;
  category?: IdeaCategory;
}

type View = "home" | "community" | "forums";

const NAV: { id: View; label: string; icon: typeof House }[] = [
  { id: "home", label: "דף הבית", icon: House },
  { id: "community", label: "קהילת בית הספר", icon: Users },
  { id: "forums", label: "פורומים כיתתיים", icon: GraduationCap },
];

function Shell() {
  const { me, logout } = useOzChat();
  const [view, setView] = useState<View>("home");
  const [search, setSearch] = useState("");
  const [communityFilter, setCommunityFilter] = useState<string | null>(null);
  const [composer, setComposer] = useState<ComposerRequest | null>(null);

  if (!me) return <AuthScreen />;

  function pickCommunity(name: string) {
    setCommunityFilter((current) => (current === name ? null : name));
    setView("home");
  }

  return (
    <div className="min-h-screen bg-canvas text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
          <LogoPlaceholder />
          <span className="hidden text-xl font-extrabold text-brand sm:block">OzChat</span>
          <label className="relative mx-auto flex min-w-0 max-w-md flex-1 items-center">
            <Search size={16} className="pointer-events-none absolute start-3 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="חיפוש פוסטים, קהילות ושאלות"
              className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pe-4 ps-9 text-sm outline-none focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/20"
            />
          </label>
          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden flex-col items-end leading-tight sm:flex">
              <span className="text-sm font-semibold">{me.name}</span>
              <RoleBadge role={me.role} />
            </div>
            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-red-300 hover:text-red-600"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">התנתק</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-5 lg:flex-row lg:items-start lg:gap-6">
        <aside className="flex shrink-0 flex-col gap-4 lg:sticky lg:top-20 lg:w-64">
          <nav className="flex gap-1 overflow-x-auto rounded-xl bg-white p-1.5 ring-1 ring-slate-200 lg:flex-col" aria-label="ניווט ראשי">
            {NAV.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setView(id)}
                aria-current={view === id ? "page" : undefined}
                className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                  view === id ? "bg-brand text-white" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Icon size={18} /> {label}
              </button>
            ))}
          </nav>

          <Card className="hidden p-4 lg:block">
            <h2 className="mb-3 text-sm font-bold text-slate-900">קהילות מומלצות</h2>
            <ul className="flex flex-col gap-1">
              {COMMUNITIES.map((c) => (
                <li key={c.name}>
                  <button
                    type="button"
                    onClick={() => pickCommunity(c.name)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-start transition hover:bg-slate-50 ${
                      communityFilter === c.name ? "bg-brand/10" : ""
                    }`}
                  >
                    <span>
                      <span className="block text-sm font-semibold text-slate-800">r/{c.name}</span>
                      <span className="block text-xs text-slate-500">{c.description}</span>
                    </span>
                    <span className="ms-2 shrink-0 text-xs text-slate-400">{c.members}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </aside>

        <main className="min-w-0 flex-1">
          {view === "home" && (
            <HomeView
              search={search}
              communityFilter={communityFilter}
              clearCommunity={() => setCommunityFilter(null)}
              openComposer={setComposer}
            />
          )}
          {view === "community" && <CommunityView search={search} openComposer={setComposer} />}
          {view === "forums" && <ForumsView search={search} />}
        </main>
      </div>

      {composer && (
        <Composer initialKind={composer.kind} initialCategory={composer.category} onClose={() => setComposer(null)} />
      )}
    </div>
  );
}

export function OzChatApp() {
  return (
    <OzChatProvider>
      <Shell />
    </OzChatProvider>
  );
}
