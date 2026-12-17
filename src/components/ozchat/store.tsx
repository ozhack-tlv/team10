"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { runAction } from "@/app/ozchat/actions";
import type { ActionInput, ActionResult } from "@/lib/ozchat/actions";
import type {
  Account,
  AppState,
  ClassRoom,
  Comment,
  Community,
  LessonChoice,
  Poll,
  Post,
  PostKind,
  Role,
  Snapshot,
} from "@/lib/ozchat/types";
import { Logo, PostSkeleton } from "./ui";

export function postScore(post: Post): number {
  return post.baseScore + Object.values(post.votes).reduce<number>((sum, v) => sum + v, 0);
}

export function commentScore(comment: Comment): number {
  return comment.baseScore + Object.values(comment.votes).reduce<number>((sum, v) => sum + v, 0);
}

export function pollCount(poll: Poll, optionId: string): number {
  const base = poll.options.find((o) => o.id === optionId)?.votes ?? 0;
  return base + Object.values(poll.votedBy).filter((id) => id === optionId).length;
}

/** classes a user is part of (a student's classes, or a teacher's led classes) */
export function myClasses(classes: ClassRoom[], me: Account | null): ClassRoom[] {
  if (!me) return [];
  return classes.filter((k) => k.teacherId === me.id || k.members.includes(me.id));
}

/** moderators may delete anything; everyone else only what they wrote */
export function canDelete(me: Account | null, authorId: string | null | undefined): boolean {
  return !!me && (me.isModerator || (!!authorId && authorId === me.id));
}

export function isLeader(community: Community, me: Account | null): boolean {
  return !!me && me.role === "teacher" && community.creatorId === me.id;
}

/** who may create posts inside a community */
export function canPostIn(community: Community, me: Account | null): boolean {
  if (!me) return false;
  return !community.restricted || me.role === "teacher";
}

/** restricted communities hide their posts from students who are not approved members */
export function canViewCommunity(community: Community, me: Account | null): boolean {
  if (!me) return false;
  return !community.restricted || me.role === "teacher" || community.members.includes(me.id);
}

export interface NewPostInput {
  kind: PostKind;
  communityId?: string;
  classId?: string;
  title: string;
  body: string;
  anonymous: boolean;
  pollOptions?: string[];
}

export interface NewCommunityInput {
  name: string;
  description: string;
  category?: string;
  restricted: boolean;
}

/** every change is saved on the server; the ones that return a value tell the form what happened */
interface Actions {
  register: (input: {
    name: string;
    email: string;
    password: string;
    role: Role;
    asModerator: boolean;
    code: string;
  }) => Promise<string | null>;
  /** returns { error } or { message } for the login screen */
  upgradeModerator: (email: string, code: string) => Promise<{ error?: string; message?: string }>;
  login: (email: string, password: string) => Promise<string | null>;
  loginDemo: (role: Role) => Promise<void>;
  logout: () => Promise<void>;
  votePost: (postId: string, dir: 1 | -1) => void;
  addPost: (input: NewPostInput) => Promise<void>;
  deletePost: (postId: string) => void;
  reportPost: (postId: string, reason: string) => Promise<string | null>;
  resolveReport: (reportId: string, accept: boolean) => void;
  votePoll: (postId: string, optionId: string) => void;
  addComment: (postId: string, text: string, anonymous: boolean, parentId?: string | null) => Promise<void>;
  voteComment: (postId: string, commentId: string, dir: 1 | -1) => void;
  deleteComment: (postId: string, commentId: string) => void;
  toggleMeToo: (postId: string) => void;
  createCommunity: (input: NewCommunityInput) => Promise<{ error: string } | { id: string }>;
  toggleMembership: (communityId: string) => void;
  resolveRequest: (communityId: string, userId: string, approve: boolean) => void;
  requestClass: (classId: string) => void;
  resolveClassRequest: (classId: string, userId: string, approve: boolean) => void;
  removeFromClass: (classId: string, userId: string) => void;
  createClass: (name: string) => Promise<string | null>;
  voteLesson: (classId: string, choice: LessonChoice) => void;
}

interface Ctx extends Actions {
  state: AppState;
  me: Account | null;
}

const EMPTY_STATE: AppState = {
  posts: [],
  reports: [],
  communities: [],
  classes: [],
  classDecisions: [],
  lessonVotes: {},
};
const POLL_MS = 5000;

const OzChatContext = createContext<Ctx | null>(null);

export function useOzChat(): Ctx {
  const ctx = useContext(OzChatContext);
  if (!ctx) throw new Error("useOzChat must be used inside <OzChatProvider>");
  return ctx;
}

/** toggles a user's vote in a votes map the same way the server does */
function toggled(votes: Record<string, 1 | -1>, userId: string, dir: 1 | -1): Record<string, 1 | -1> {
  const next = { ...votes };
  if (next[userId] === dir) delete next[userId];
  else next[userId] = dir;
  return next;
}

export function OzChatProvider({ children }: { children: ReactNode }) {
  // null until the first answer from the server arrives
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const inflight = useRef(0);
  const version = useRef(0);

  // a snapshot without state means the server failed: keep what we already show
  const apply = useCallback((next: Snapshot) => {
    if (next.me !== null && next.state === null) return;
    setSnap(next);
  }, []);

  const refresh = useCallback(
    async (initial = false) => {
      const startedAt = version.current;
      try {
        const response = await fetch("/api/ozchat/state", { cache: "no-store" });
        if (!response.ok) throw new Error("state request failed");
        const next = (await response.json()) as Snapshot;
        // if the user changed something meanwhile, that change's own answer is newer
        if (version.current !== startedAt || inflight.current > 0) return;
        apply(next);
        setLoadFailed(false);
      } catch {
        if (initial) setLoadFailed(true);
      }
    },
    [apply],
  );

  useEffect(() => {
    // first load: ask the server who is logged in and what they can see
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh(true);
  }, [refresh]);

  // pick up what other people did: poll while the tab is visible
  const loggedIn = !!snap?.me;
  useEffect(() => {
    if (!loggedIn) return;
    const tick = () => {
      if (document.visibilityState === "visible" && inflight.current === 0) void refresh();
    };
    const timer = window.setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [loggedIn, refresh]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const run = useCallback(
    async (input: ActionInput): Promise<ActionResult> => {
      inflight.current += 1;
      version.current += 1;
      try {
        const result = await runAction(input);
        // while newer changes are still on their way, an older answer would show stale numbers for a moment
        // (the server handles changes in order, so the last answer holds everything). Login and logout always apply.
        const authChange = input.type === "register" || input.type === "login" || input.type === "loginDemo" || input.type === "logout" || input.type === "upgradeModerator";
        if (authChange || inflight.current <= 1) apply(result.snapshot);
        const formHandles = input.type === "register" || input.type === "login" || input.type === "upgradeModerator";
        if (!formHandles && (result.error || result.message)) setNotice(result.error ?? result.message ?? null);
        return result;
      } catch {
        const error = "אין חיבור לשרת, נסו שוב";
        setNotice(error);
        return { error, snapshot: { me: null, state: null } };
      } finally {
        inflight.current -= 1;
        version.current += 1;
      }
    },
    [apply],
  );

  /** shows the change immediately; the server's answer replaces it a moment later */
  const optimistic = useCallback((fn: (state: AppState, me: Account) => AppState) => {
    setSnap((prev) => (prev?.me && prev.state ? { ...prev, state: fn(prev.state, prev.me) } : prev));
  }, []);

  const actions = useMemo<Actions>(() => {
    const mapPost = (state: AppState, postId: string, fn: (p: Post) => Post): AppState => ({
      ...state,
      posts: state.posts.map((p) => (p.id === postId ? fn(p) : p)),
    });

    return {
      register: async (input) => (await run({ type: "register", ...input })).error ?? null,
      login: async (email, password) => (await run({ type: "login", email, password })).error ?? null,
      upgradeModerator: async (email, code) => {
        const result = await run({ type: "upgradeModerator", email, code });
        return { error: result.error, message: result.message };
      },
      loginDemo: async (role) => {
        await run({ type: "loginDemo", role });
      },
      logout: async () => {
        await run({ type: "logout" });
      },

      votePost: (postId, dir) => {
        optimistic((s, me) => mapPost(s, postId, (p) => ({ ...p, votes: toggled(p.votes, me.id, dir) })));
        void run({ type: "votePost", postId, dir });
      },
      addPost: async (input) => {
        await run({ type: "addPost", ...input });
      },
      deletePost: (postId) => {
        optimistic((s, me) =>
          canDelete(me, s.posts.find((p) => p.id === postId)?.authorId)
            ? { ...s, posts: s.posts.filter((p) => p.id !== postId), reports: s.reports.filter((r) => r.postId !== postId) }
            : s,
        );
        void run({ type: "deletePost", postId });
      },
      reportPost: async (postId, reason) => (await run({ type: "reportPost", postId, reason })).error ?? null,
      resolveReport: (reportId, accept) => {
        optimistic((s) => {
          const report = s.reports.find((r) => r.id === reportId);
          if (!report) return s;
          return accept
            ? { ...s, posts: s.posts.filter((p) => p.id !== report.postId), reports: s.reports.filter((r) => r.postId !== report.postId) }
            : { ...s, reports: s.reports.filter((r) => r.id !== reportId) };
        });
        void run({ type: "resolveReport", reportId, accept });
      },
      votePoll: (postId, optionId) => {
        optimistic((s, me) =>
          mapPost(s, postId, (p) =>
            p.poll ? { ...p, poll: { ...p.poll, votedBy: { ...p.poll.votedBy, [me.id]: optionId } } } : p,
          ),
        );
        void run({ type: "votePoll", postId, optionId });
      },

      addComment: async (postId, text, anonymous, parentId = null) => {
        await run({ type: "addComment", postId, text, anonymous, parentId });
      },
      voteComment: (postId, commentId, dir) => {
        optimistic((s, me) =>
          mapPost(s, postId, (p) => ({
            ...p,
            comments: p.comments.map((c) =>
              c.id === commentId ? { ...c, votes: toggled(c.votes, me.id, dir) } : c,
            ),
          })),
        );
        void run({ type: "voteComment", commentId, dir });
      },
      deleteComment: (postId, commentId) => {
        optimistic((s, me) =>
          mapPost(s, postId, (p) => {
            const target = p.comments.find((c) => c.id === commentId);
            if (!target || !canDelete(me, target.authorId)) return p;
            // remove the comment together with every reply beneath it
            const removed = new Set([commentId]);
            let grew = true;
            while (grew) {
              grew = false;
              for (const c of p.comments) {
                if (c.parentId && removed.has(c.parentId) && !removed.has(c.id)) {
                  removed.add(c.id);
                  grew = true;
                }
              }
            }
            return { ...p, comments: p.comments.filter((c) => !removed.has(c.id)) };
          }),
        );
        void run({ type: "deleteComment", commentId });
      },
      toggleMeToo: (postId) => {
        optimistic((s, me) =>
          mapPost(s, postId, (p) => ({
            ...p,
            meToo: p.meToo.includes(me.id) ? p.meToo.filter((id) => id !== me.id) : [...p.meToo, me.id],
          })),
        );
        void run({ type: "toggleMeToo", postId });
      },

      createCommunity: async (input) => {
        const result = await run({ type: "createCommunity", ...input });
        return result.error || !result.id ? { error: result.error ?? "משהו השתבש" } : { id: result.id };
      },
      toggleMembership: (communityId) => {
        void run({ type: "toggleMembership", communityId });
      },
      resolveRequest: (communityId, userId, approve) => {
        void run({ type: "resolveRequest", communityId, userId, approve });
      },

      requestClass: (classId) => {
        // shows "pending" at once, so the button can't be pressed twice
        optimistic((s, me) => ({
          ...s,
          classes: s.classes.map((k) =>
            k.id === classId && !k.pending.some((r) => r.userId === me.id)
              ? { ...k, pending: [...k.pending, { userId: me.id, name: me.name, at: Date.now() }] }
              : k,
          ),
        }));
        void run({ type: "requestClass", classId });
      },
      resolveClassRequest: (classId, userId, approve) => {
        optimistic((s) => ({
          ...s,
          classes: s.classes.map((k) =>
            k.id === classId
              ? {
                  ...k,
                  pending: k.pending.filter((r) => r.userId !== userId),
                  members: approve && !k.members.includes(userId) ? [...k.members, userId] : k.members,
                }
              : k,
          ),
        }));
        void run({ type: "resolveClassRequest", classId, userId, approve });
      },
      removeFromClass: (classId, userId) => {
        optimistic((s) => ({
          ...s,
          classes: s.classes.map((k) =>
            k.id === classId
              ? {
                  ...k,
                  members: k.members.filter((id) => id !== userId),
                  roster: k.roster.filter((r) => r.userId !== userId),
                }
              : k,
          ),
        }));
        void run({ type: "removeFromClass", classId, userId });
      },
      createClass: async (name) => (await run({ type: "createClass", name })).id ?? null,
      voteLesson: (classId, choice) => {
        optimistic((s, me) => ({
          ...s,
          lessonVotes: { ...s.lessonVotes, [classId]: { ...s.lessonVotes[classId], [me.id]: choice } },
        }));
        void run({ type: "voteLesson", classId, choice });
      },
    };
  }, [run, optimistic]);

  if (!snap) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas text-slate-600">
        <Logo large />
        {loadFailed ? (
          <>
            <p className="font-semibold">לא הצלחנו להתחבר לשרת.</p>
            <button
              type="button"
              onClick={() => {
                setLoadFailed(false);
                void refresh(true);
              }}
              className="rounded-lg bg-brand px-5 py-2 font-bold text-on-brand hover:bg-brand-dark"
            >
              ניסיון חוזר
            </button>
          </>
        ) : (
          <div className="flex w-full max-w-xl flex-col gap-3 px-4" role="status" aria-label="טוען את OzChat">
            <PostSkeleton />
            <PostSkeleton />
          </div>
        )}
      </div>
    );
  }

  return (
    <OzChatContext.Provider value={{ state: snap.state ?? EMPTY_STATE, me: snap.me, ...actions }}>
      {children}
      {notice && (
        <div
          role="status"
          className="oz-toast fixed bottom-24 start-1/2 z-[90] md:bottom-4 -translate-x-1/2 rounded-xl bg-anon px-4 py-2.5 text-sm font-semibold text-anon-fg shadow-lg rtl:translate-x-1/2"
        >
          {notice}
        </div>
      )}
    </OzChatContext.Provider>
  );
}
