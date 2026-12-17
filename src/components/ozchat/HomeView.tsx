"use client";

import { useState } from "react";
import { BarChart3, Clock, Flame, Lightbulb, X } from "lucide-react";
import type { Post } from "@/lib/ozchat/types";
import { postScore, useOzChat } from "./store";
import { PostCard } from "./PostCard";
import { Avatar, Card } from "./ui";
import type { ComposerRequest } from "./OzChatApp";

export function matchesSearch(post: Post, search: string): boolean {
  const q = search.trim().toLowerCase();
  if (!q) return true;
  return [post.title, post.body, post.community, post.authorName, post.category ?? ""]
    .join(" ")
    .toLowerCase()
    .includes(q);
}

export function EmptyState({ children }: { children: string }) {
  return (
    <Card className="p-8 text-center text-slate-500">
      <p>{children}</p>
    </Card>
  );
}

export function HomeView({
  search,
  communityFilter,
  clearCommunity,
  openComposer,
}: {
  search: string;
  communityFilter: string | null;
  clearCommunity: () => void;
  openComposer: (req: ComposerRequest) => void;
}) {
  const { state, me } = useOzChat();
  // "new" by default so a freshly created post is visible at the top of the feed
  const [sort, setSort] = useState<"hot" | "new">("new");

  const posts = state.posts
    .filter((p) => !p.forumId)
    .filter((p) => !communityFilter || p.community === communityFilter)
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
          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-start text-slate-500 transition hover:border-brand/50 hover:bg-white"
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

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ["new", "חדש", Clock],
            ["hot", "פופולרי", Flame],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSort(id)}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
              sort === id ? "bg-brand text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-brand/40"
            }`}
          >
            <Icon size={15} /> {label}
          </button>
        ))}
        {communityFilter && (
          <button
            type="button"
            onClick={clearCommunity}
            className="flex items-center gap-1.5 rounded-full bg-brand/10 px-3.5 py-1.5 text-sm font-semibold text-brand"
          >
            r/{communityFilter} <X size={14} />
          </button>
        )}
      </div>

      {posts.length === 0 ? (
        <EmptyState>לא נמצאו פוסטים. נסו חיפוש אחר או צרו פוסט חדש.</EmptyState>
      ) : (
        posts.map((post) => <PostCard key={post.id} post={post} />)
      )}
    </div>
  );
}
