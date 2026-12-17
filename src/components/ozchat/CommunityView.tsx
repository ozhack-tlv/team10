"use client";

import { useState } from "react";
import { BarChart3, Check, Lightbulb, Plus } from "lucide-react";
import { CLUBS, IDEA_CATEGORIES } from "@/lib/ozchat/data";
import type { IdeaCategory } from "@/lib/ozchat/types";
import { postScore, useOzChat } from "./store";
import { PostCard } from "./PostCard";
import { EmptyState, matchesSearch } from "./HomeView";
import { Card } from "./ui";
import type { ComposerRequest } from "./OzChatApp";

type Tab = "ideas" | "clubs" | "polls";

const TABS: { id: Tab; label: string }[] = [
  { id: "ideas", label: "רעיונות והצעות" },
  { id: "clubs", label: "חוגים וקהילות עניין" },
  { id: "polls", label: "סקרים פעילים" },
];

export function CommunityView({
  search,
  openComposer,
}: {
  search: string;
  openComposer: (req: ComposerRequest) => void;
}) {
  const { state, me, toggleClub } = useOzChat();
  const [tab, setTab] = useState<Tab>("ideas");
  const [category, setCategory] = useState<IdeaCategory | "all">("all");

  const ideas = state.posts
    .filter((p) => p.kind === "idea" && !p.forumId)
    .filter((p) => category === "all" || p.category === category)
    .filter((p) => matchesSearch(p, search))
    .sort((a, b) => postScore(b) - postScore(a));

  const polls = state.posts
    .filter((p) => p.kind === "poll")
    .filter((p) => matchesSearch(p, search))
    .sort((a, b) => b.createdAt - a.createdAt);

  const q = search.trim().toLowerCase();
  const clubs = CLUBS.filter((c) => !q || `${c.name} ${c.description}`.toLowerCase().includes(q));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-1 rounded-xl bg-white p-1 ring-1 ring-slate-200">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex-1 rounded-lg px-2 py-2 text-sm font-semibold transition ${
              tab === id ? "bg-brand text-white" : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "ideas" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {(["all", ...IDEA_CATEGORIES] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                    category === c
                      ? "bg-brand/10 text-brand ring-1 ring-brand"
                      : "bg-white text-slate-600 ring-1 ring-slate-200"
                  }`}
                >
                  {c === "all" ? "הכל" : c}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => openComposer({ kind: "idea", category: category === "all" ? undefined : category })}
              className="flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-bold text-white transition hover:brightness-95"
            >
              <Lightbulb size={16} /> הציעו רעיון
            </button>
          </div>
          {ideas.length === 0 ? (
            <EmptyState>אין עדיין רעיונות בקטגוריה הזו. תהיו הראשונים להציע!</EmptyState>
          ) : (
            ideas.map((p) => <PostCard key={p.id} post={p} />)
          )}
        </>
      )}

      {tab === "clubs" && (
        <div className="grid gap-4 sm:grid-cols-2">
          {clubs.map((club) => {
            const members = state.clubMembers[club.id] ?? [];
            const joined = !!me && members.includes(me.id);
            return (
              <Card key={club.id} className="flex flex-col gap-3 p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand/10 text-2xl">
                    {club.emoji}
                  </span>
                  <div>
                    <h3 className="font-bold text-slate-900">{club.name}</h3>
                    <p className="text-xs text-slate-500">{club.baseMembers + members.length} חברים</p>
                  </div>
                </div>
                <p className="flex-1 text-sm leading-relaxed text-slate-600">{club.description}</p>
                <button
                  type="button"
                  onClick={() => toggleClub(club.id)}
                  aria-pressed={joined}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-bold transition ${
                    joined
                      ? "bg-ok/10 text-emerald-700 hover:bg-ok/20"
                      : "bg-brand text-white hover:bg-brand-dark"
                  }`}
                >
                  {joined ? (
                    <>
                      <Check size={16} /> חבר
                    </>
                  ) : (
                    <>
                      <Plus size={16} /> הצטרף
                    </>
                  )}
                </button>
              </Card>
            );
          })}
          {clubs.length === 0 && <EmptyState>לא נמצאו חוגים שמתאימים לחיפוש.</EmptyState>}
        </div>
      )}

      {tab === "polls" && (
        <>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => openComposer({ kind: "poll" })}
              className="flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-dark"
            >
              <BarChart3 size={16} /> צרו סקר
            </button>
          </div>
          {polls.length === 0 ? (
            <EmptyState>אין סקרים פעילים כרגע.</EmptyState>
          ) : (
            polls.map((p) => <PostCard key={p.id} post={p} />)
          )}
        </>
      )}
    </div>
  );
}
