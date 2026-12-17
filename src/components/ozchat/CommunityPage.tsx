"use client";

import type { CSSProperties } from "react";
import { ArrowRight, Check, Lock, Pencil, Users, X } from "lucide-react";
import { canPostIn, canViewCommunity, isLeader, useOzChat } from "./store";
import { useNav } from "./nav";
import { CommunityJoinButton } from "./CommunityJoinButton";
import { PostCard } from "./PostCard";
import { Badge, Button, Card, EmptyState, gradientFor, matchesSearch } from "./ui";
import { CommunityTile } from "./shell";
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

  const [from, to] = gradientFor(community.name);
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

      <Card className="overflow-hidden">
        <div className="relative h-28 sm:h-32" style={{ backgroundImage: `linear-gradient(135deg, ${from}, ${to})` }}>
          <span
            aria-hidden
            className="absolute inset-0 opacity-30"
            style={{ backgroundImage: "radial-gradient(circle at 85% 15%, white, transparent 55%)" }}
          />
        </div>
        <div className="relative flex flex-col gap-4 px-5 pb-5">
          <div className="-mt-10 flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <span className="rounded-3xl ring-4 ring-surface">
                <CommunityTile community={community} size={80} />
              </span>
              <div className="pt-12">
                <h2 className="font-display text-2xl font-extrabold leading-tight text-slate-900">
                  <bdi>Oz/{community.name}</bdi>
                </h2>
                <p className="flex items-center gap-1 text-sm font-semibold text-slate-500">
                  <Users size={14} /> {community.baseMembers + community.members.length} חברים
                </p>
              </div>
            </div>
            <span className="self-end"><CommunityJoinButton community={community} size="lg" /></span>
          </div>
          <p className="leading-relaxed text-slate-600">{community.description}</p>
          <div className="flex flex-wrap items-center gap-2">
            {community.category && <Badge tone="slate">{community.category}</Badge>}
            {community.restricted && (
              <Badge tone="gold">
                <Lock size={11} /> מבוקרת באישור מורה
              </Badge>
            )}
            {canPost && (
              <Button variant="accent" className="ms-auto" onClick={() => openComposer({ communityId: community.id, kind: "discussion" })}>
                <Pencil size={16} /> צור פוסט חדש
              </Button>
            )}
          </div>
          {!canPost && (
            <p className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600">
              <Lock size={14} /> בקהילה מבוקרת רק מורים יכולים לפרסם פוסטים חדשים. חברים מאושרים יכולים לקרוא ולהגיב.
            </p>
          )}
        </div>
      </Card>

      {leader && community.restricted && (
        <Card className="border-accent/40 p-4">
          <h3 className="mb-3 flex items-center gap-2 font-bold text-slate-900">
            בקשות הצטרפות
            <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-on-accent">{community.pending.length}</span>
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
                      className="flex items-center gap-1 rounded-lg bg-ok px-3 py-1.5 text-sm font-bold text-on-ok transition hover:brightness-95"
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
        <EmptyState art="shield" title="קהילה מבוקרת">
          הפוסטים גלויים רק לחברים מאושרים. בקשו להצטרף כדי לראות אותם.
        </EmptyState>
      ) : posts.length === 0 ? (
        <EmptyState art="posts" title="עדיין אין פוסטים בקהילה">
          {canPost ? "תהיו הראשונים לפרסם!" : "פוסטים חדשים יופיעו כאן."}
        </EmptyState>
      ) : (
        posts.map((p, i) => (
          <div key={p.id} className="oz-rise" style={{ "--i": Math.min(i, 8) } as CSSProperties}>
            <PostCard post={p} />
          </div>
        ))
      )}
    </div>
  );
}
