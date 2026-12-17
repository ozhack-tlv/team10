"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { Comment } from "@/lib/ozchat/types";
import { useOzChat } from "./store";

// Notifications are worked out in the browser from the shared data:
// replies to my comments, comments on my posts, new posts in communities I created,
// requests to join classes I teach, and the answers to my own class requests.
// What the user dismissed is remembered in localStorage (per account, per browser).

export type Notification =
  | {
      id: string;
      kind: "reply" | "comment";
      at: number;
      postId: string;
      postTitle: string;
      commentId: string;
      who: string;
      text: string;
    }
  | {
      id: string;
      kind: "community";
      at: number;
      communityId: string;
      communityName: string;
      count: number;
    }
  | {
      id: string;
      kind: "classRequest";
      at: number;
      classId: string;
      className: string;
      userId: string;
      who: string;
    }
  | {
      id: string;
      kind: "classDecision";
      at: number;
      classId: string;
      className: string;
      approved: boolean;
    };

interface Saved {
  /** community posts before this time are not "new" (set when the record is first created) */
  since: number;
  /** dismissed reply/comment notification ids */
  dismissed: string[];
  /** communityId -> newest post time the user has already seen */
  seen: Record<string, number>;
}

interface NotificationsApi {
  items: Notification[];
  dismiss: (item: Notification) => void;
  dismissAll: () => void;
}

const NotificationsContext = createContext<NotificationsApi | null>(null);

export function useNotifications(): NotificationsApi {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error("useNotifications must be used inside <NotificationsProvider>");
  return ctx;
}

const WEEK = 7 * 24 * 60 * 60 * 1000;
const storageKey = (userId: string) => `ozchat-notifications:${userId}`;

function load(userId: string): Saved {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (raw) {
      const parsed = JSON.parse(raw) as Saved;
      if (typeof parsed.since === "number" && Array.isArray(parsed.dismissed)) {
        return { since: parsed.since, dismissed: parsed.dismissed, seen: parsed.seen ?? {} };
      }
    }
  } catch {
    // unreadable storage: start fresh
  }
  // a first visit shows the past week's community activity
  return { since: Date.now() - WEEK, dismissed: [], seen: {} };
}

/** render once per logged-in user (give it key={me.id}) */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { state, me } = useOzChat();
  const userId = me?.id ?? "";
  // this component only renders in the browser, after the server data arrived
  const [saved, setSaved] = useState<Saved>(() => load(userId));

  const persist = useCallback(
    (next: Saved) => {
      setSaved(next);
      try {
        localStorage.setItem(storageKey(userId), JSON.stringify(next));
      } catch {
        // storage blocked: dismissals last until the page reloads
      }
    },
    [userId],
  );

  const items = useMemo<Notification[]>(() => {
    if (!me) return [];
    const dismissed = new Set(saved.dismissed);
    const list: Notification[] = [];

    for (const post of state.posts) {
      const byId = new Map<string, Comment>(post.comments.map((c) => [c.id, c]));
      for (const c of post.comments) {
        // never notify about my own activity
        if (c.authorId === me.id) continue;
        const parent = c.parentId ? byId.get(c.parentId) : undefined;
        const kind = parent?.authorId === me.id ? "reply" : post.authorId === me.id ? "comment" : null;
        if (!kind) continue;
        const id = `${kind}:${c.id}`;
        if (dismissed.has(id)) continue;
        list.push({
          id,
          kind,
          at: c.createdAt,
          postId: post.id,
          postTitle: post.title,
          commentId: c.id,
          who: c.authorName,
          text: c.text,
        });
      }
    }

    // one summary per community I created, only when it has new posts from others
    for (const community of state.communities) {
      if (community.creatorId !== me.id) continue;
      const seenUntil = saved.seen[community.id] ?? saved.since;
      const fresh = state.posts.filter(
        (p) => p.communityId === community.id && p.authorId !== me.id && p.createdAt > seenUntil,
      );
      if (fresh.length === 0) continue;
      list.push({
        id: `community:${community.id}`,
        kind: "community",
        at: Math.max(...fresh.map((p) => p.createdAt)),
        communityId: community.id,
        communityName: community.name,
        count: fresh.length,
      });
    }

    // students asking to join a class I teach (gone once I answer)
    for (const room of state.classes) {
      if (room.teacherId !== me.id) continue;
      for (const r of room.pending) {
        const id = `class-request:${room.id}:${r.userId}:${r.at ?? 0}`;
        if (dismissed.has(id)) continue;
        list.push({ id, kind: "classRequest", at: r.at ?? 0, classId: room.id, className: room.name, userId: r.userId, who: r.name });
      }
    }

    // the teacher's answers to my requests
    for (const d of state.classDecisions) {
      const id = `class-decision:${d.id}`;
      if (dismissed.has(id)) continue;
      list.push({ id, kind: "classDecision", at: d.at, classId: d.classId, className: d.className, approved: d.approved });
    }

    return list.sort((a, b) => b.at - a.at);
  }, [state, me, saved]);

  const markAll = useCallback(
    (targets: Notification[]) => {
      const next: Saved = { ...saved, dismissed: [...saved.dismissed], seen: { ...saved.seen } };
      for (const item of targets) {
        // a community summary returns once newer posts arrive
        if (item.kind === "community") next.seen[item.communityId] = item.at;
        else next.dismissed.push(item.id);
      }
      persist(next);
    },
    [saved, persist],
  );

  const api = useMemo<NotificationsApi>(
    () => ({
      items,
      dismiss: (item) => markAll([item]),
      dismissAll: () => markAll(items),
    }),
    [items, markAll],
  );

  return <NotificationsContext.Provider value={api}>{children}</NotificationsContext.Provider>;
}
