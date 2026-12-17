"use client";

import { useState } from "react";
import { BarChart3, Lightbulb } from "lucide-react";
import { myClasses, postScore, useOzChat } from "./store";
import { useNav } from "./nav";
import { PostCard } from "./PostCard";
import { Avatar, Card, EmptyState, Select, matchesSearch } from "./ui";
import type { ComposerRequest } from "./OzChatApp";

export function FeedView({
  search,
  openComposer,
}: {
  search: string;
  openComposer: (req: ComposerRequest) => void;
}) {
  const { state, me } = useOzChat();
  const { goSection } = useNav();
  const [sort, setSort] = useState<"new" | "hot">("new");

  // the feed shows posts from joined communities and from my classes
  const communityIds = new Set(
    state.communities.filter((c) => !!me && c.members.includes(me.id)).map((c) => c.id),
  );
  const classIds = new Set(myClasses(state.classes, me).map((k) => k.id));
  const joinedAnything = communityIds.size > 0 || classIds.size > 0;

  const posts = state.posts
    .filter((p) => (p.communityId && communityIds.has(p.communityId)) || (p.classId && classIds.has(p.classId)))
    .filter((p) => matchesSearch(p, search))
    .sort((a, b) => {
      if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
      return sort === "hot" ? postScore(b) - postScore(a) : b.createdAt - a.createdAt;
    });

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex items-center gap-3 p-3">
        <Avatar name={me?.name ?? ""} />
        <button
          type="button"
          onClick={() => openComposer({ kind: "discussion" })}
          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-start text-slate-500 transition hover:border-brand/50 hover:bg-surface"
        >
          צור פוסט חדש
        </button>
        <button
          type="button"
          onClick={() => openComposer({ kind: "idea" })}
          aria-label="רעיון חדש"
          title="רעיון חדש"
          className="hidden rounded-lg p-2.5 text-accent transition hover:bg-accent/10 sm:block"
        >
          <Lightbulb size={20} />
        </button>
        <button
          type="button"
          onClick={() => openComposer({ kind: "poll" })}
          aria-label="סקר חדש"
          title="סקר חדש"
          className="hidden rounded-lg p-2.5 text-brand transition hover:bg-brand/10 sm:block"
        >
          <BarChart3 size={20} />
        </button>
      </Card>

      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-slate-900">הפיד שלי</h2>
        <Select label="מיון הפיד" value={sort} onChange={(v) => setSort(v as "new" | "hot")}>
          <option value="new">הכי חדש</option>
          <option value="hot">הכי פופולרי</option>
        </Select>
      </div>

      {!joinedAnything ? (
        <Card className="flex flex-col items-center gap-3 p-8 text-center">
          <p className="text-slate-600">עדיין לא הצטרפתם לקהילות או לכיתות, ולכן הפיד ריק.</p>
          <button
            type="button"
            onClick={() => goSection("communities")}
            className="rounded-lg bg-brand px-5 py-2.5 font-semibold text-on-brand transition hover:bg-brand-dark"
          >
            גלו קהילות
          </button>
        </Card>
      ) : posts.length === 0 ? (
        <EmptyState>לא נמצאו פוסטים. נסו חיפוש אחר או צרו פוסט חדש.</EmptyState>
      ) : (
        posts.map((post) => <PostCard key={post.id} post={post} />)
      )}
    </div>
  );
}
