"use client";

import { ArrowRight, Check, Lock, Pencil, X } from "lucide-react";
import { canPostIn, canViewCommunity, isLeader, useOzChat } from "./store";
import { useNav } from "./nav";
import { CommunityJoinButton } from "./CommunityJoinButton";
import { PostCard } from "./PostCard";
import { Card, EmptyState, Pill, matchesSearch } from "./ui";
import type { ComposerRequest } from "./OzChatApp";

export function CommunityPage({
  communityId,
  search,
  openComposer,
}: {
  communityId: string;
  search: string;
  openComposer: (req: ComposerRequest) => void;
}) {
  const { state, me, resolveRequest } = useOzChat();
  const { goSection } = useNav();
  const community = state.communities.find((c) => c.id === communityId);

  const back = (
    <button
      type="button"
      onClick={() => goSection("communities")}
      className="flex w-fit items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-brand"
    >
      <ArrowRight size={16} /> כל הקהילות
    </button>
  );

  if (!community) {
    return (
      <div className="flex flex-col gap-4">
        {back}
        <EmptyState>הקהילה לא נמצאה.</EmptyState>
      </div>
    );
  }

  const canPost = canPostIn(community, me);
  const canView = canViewCommunity(community, me);
  const leader = isLeader(community, me);
  const posts = state.posts
    .filter((p) => p.communityId === community.id)
    .filter((p) => matchesSearch(p, search))
    .sort((a, b) => (!!a.pinned !== !!b.pinned ? (a.pinned ? -1 : 1) : b.createdAt - a.createdAt));

  return (
    <div className="flex flex-col gap-4">
      {back}

      <Card className="flex flex-col gap-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/10 text-3xl">
              {community.emoji ?? "💬"}
            </span>
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">
                <bdi>Oz/{community.name}</bdi>
              </h2>
              <p className="text-sm text-slate-500">{community.baseMembers + community.members.length} חברים</p>
            </div>
          </div>
          <CommunityJoinButton community={community} size="lg" />
        </div>
        <p className="text-slate-600">{community.description}</p>
        <div className="flex flex-wrap items-center gap-2">
          {community.category && <Pill tone="slate">{community.category}</Pill>}
          {community.restricted && (
            <Pill tone="accent">
              <Lock size={11} /> מבוקרת באישור מורה
            </Pill>
          )}
          {canPost && (
            <button
              type="button"
              onClick={() => openComposer({ communityId: community.id, kind: "discussion" })}
              className="ms-auto flex items-center gap-2 rounded-lg bg-accent px-5 py-2 font-bold text-white transition hover:brightness-95"
            >
              <Pencil size={16} /> צור פוסט חדש
            </button>
          )}
        </div>
        {!canPost && (
          <p className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
            <Lock size={14} /> בקהילה מבוקרת רק מורים יכולים לפרסם פוסטים חדשים. חברים מאושרים יכולים לקרוא ולהגיב.
          </p>
        )}
      </Card>

      {leader && community.restricted && (
        <Card className="border-accent/40 p-4">
          <h3 className="mb-3 flex items-center gap-2 font-bold text-slate-900">
            בקשות הצטרפות
            <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">{community.pending.length}</span>
          </h3>
          {community.pending.length === 0 ? (
            <p className="text-sm text-slate-500">אין בקשות ממתינות.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {community.pending.map((request) => (
                <li key={request.userId} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2">
                  <span className="font-semibold text-slate-800">{request.name}</span>
                  <span className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => resolveRequest(community.id, request.userId, true)}
                      className="flex items-center gap-1 rounded-lg bg-ok px-3 py-1.5 text-sm font-bold text-white transition hover:brightness-95"
                    >
                      <Check size={14} /> אשר
                    </button>
                    <button
                      type="button"
                      onClick={() => resolveRequest(community.id, request.userId, false)}
                      className="flex items-center gap-1 rounded-lg border border-slate-200 bg-surface px-3 py-1.5 text-sm font-bold text-slate-600 transition hover:border-red-300 hover:text-red-600"
                    >
                      <X size={14} /> דחה
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {!canView ? (
        <EmptyState>זו קהילה מבוקרת. הפוסטים גלויים רק לחברים מאושרים, בקשו להצטרף כדי לראות אותם.</EmptyState>
      ) : posts.length === 0 ? (
        <EmptyState>
          {canPost ? "עדיין אין פוסטים בקהילה. תהיו הראשונים לפרסם!" : "עדיין אין פוסטים בקהילה."}
        </EmptyState>
      ) : (
        posts.map((p) => <PostCard key={p.id} post={p} />)
      )}
    </div>
  );
}
