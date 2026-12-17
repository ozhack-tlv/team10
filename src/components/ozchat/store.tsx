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
import {
  DEMO_STUDENT_ID,
  DEMO_TEACHER_ID,
  STORAGE_KEY,
  demoAccounts,
  joinDefaults,
  makeSeed,
  uid,
} from "@/lib/ozchat/data";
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
} from "@/lib/ozchat/types";
import { Logo } from "./ui";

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

interface Actions {
  register: (input: { name: string; email: string; password: string; role: Role }) => string | null;
  login: (email: string, password: string) => string | null;
  loginDemo: (role: Role) => void;
  logout: () => void;
  votePost: (postId: string, dir: 1 | -1) => void;
  addPost: (input: NewPostInput) => void;
  deletePost: (postId: string) => void;
  votePoll: (postId: string, optionId: string) => void;
  addComment: (postId: string, text: string, anonymous: boolean, parentId?: string | null) => void;
  voteComment: (postId: string, commentId: string, dir: 1 | -1) => void;
  deleteComment: (postId: string, commentId: string) => void;
  toggleMeToo: (postId: string) => void;
  createCommunity: (input: NewCommunityInput) => { error: string } | { id: string };
  toggleMembership: (communityId: string) => void;
  resolveRequest: (communityId: string, userId: string, approve: boolean) => void;
  joinClass: (classId: string) => void;
  createClass: (name: string) => string | null;
  voteLesson: (classId: string, choice: LessonChoice) => void;
}

interface Ctx extends Actions {
  state: AppState;
  me: Account | null;
}

const OzChatContext = createContext<Ctx | null>(null);

export function useOzChat(): Ctx {
  const ctx = useContext(OzChatContext);
  if (!ctx) throw new Error("useOzChat must be used inside <OzChatProvider>");
  return ctx;
}

function loadState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { version?: number; accounts?: Account[]; currentUserId?: string | null };
      if (parsed.version === 2) {
        const state = parsed as AppState;
        // make sure the demo accounts always exist
        const missing = demoAccounts().filter((d) => !state.accounts.some((a) => a.id === d.id));
        return { ...state, accounts: [...missing, ...state.accounts] };
      }
      if (parsed.version === 1 && Array.isArray(parsed.accounts)) {
        // older prototype: keep the registered accounts, refresh everything else
        const fresh = makeSeed(Date.now());
        const extra = parsed.accounts.filter((a) => !fresh.accounts.some((d) => d.id === a.id));
        let communities = fresh.communities;
        for (const account of extra) communities = joinDefaults(communities, account.id);
        return {
          ...fresh,
          accounts: [...fresh.accounts, ...extra],
          communities,
          currentUserId: parsed.currentUserId ?? null,
        };
      }
    }
  } catch {
    // corrupted storage: fall back to fresh mock data
  }
  return makeSeed(Date.now());
}

export function OzChatProvider({ children }: { children: ReactNode }) {
  // null until the browser has loaded localStorage (avoids server/client mismatch)
  const [state, setState] = useState<AppState | null>(null);
  const stateRef = useRef<AppState | null>(null);

  useEffect(() => {
    // localStorage only exists in the browser, so it can only be read after hydration
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(loadState());
  }, []);

  useEffect(() => {
    stateRef.current = state;
    if (!state) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage full or blocked: the app keeps working in memory
    }
  }, [state]);

  const update = useCallback((fn: (s: AppState) => AppState) => {
    setState((prev) => (prev ? fn(prev) : prev));
  }, []);

  const mapPost = useCallback(
    (postId: string, fn: (p: Post) => Post) =>
      update((s) => ({ ...s, posts: s.posts.map((p) => (p.id === postId ? fn(p) : p)) })),
    [update],
  );

  const mapComment = useCallback(
    (postId: string, commentId: string, fn: (c: Comment) => Comment) =>
      mapPost(postId, (p) => ({ ...p, comments: p.comments.map((c) => (c.id === commentId ? fn(c) : c)) })),
    [mapPost],
  );

  const actions = useMemo<Actions>(() => {
    const currentUser = (): Account | null => {
      const s = stateRef.current;
      return s?.accounts.find((a) => a.id === s.currentUserId) ?? null;
    };

    return {
      register: ({ name, email, password, role }) => {
        const s = stateRef.current;
        if (!s) return "משהו השתבש, נסו לרענן את הדף";
        const cleanEmail = email.trim().toLowerCase();
        if (!name.trim()) return "נא להזין שם משתמש";
        if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) return "כתובת האימייל אינה תקינה";
        if (password.length < 6) return "הסיסמה חייבת להכיל לפחות 6 תווים";
        if (s.accounts.some((a) => a.email === cleanEmail)) return "כבר קיים חשבון עם האימייל הזה";
        const account: Account = { id: uid(), name: name.trim(), email: cleanEmail, password, role };
        update((prev) => ({
          ...prev,
          accounts: [...prev.accounts, account],
          communities: joinDefaults(prev.communities, account.id),
          currentUserId: account.id,
        }));
        return null;
      },
      login: (email, password) => {
        const s = stateRef.current;
        const found = s?.accounts.find((a) => a.email === email.trim().toLowerCase());
        if (!found || found.password !== password) return "האימייל או הסיסמה שגויים";
        update((prev) => ({ ...prev, currentUserId: found.id }));
        return null;
      },
      loginDemo: (role) =>
        update((prev) => ({
          ...prev,
          currentUserId: role === "student" ? DEMO_STUDENT_ID : DEMO_TEACHER_ID,
        })),
      logout: () => update((prev) => ({ ...prev, currentUserId: null })),

      votePost: (postId, dir) => {
        const me = currentUser();
        if (!me) return;
        mapPost(postId, (p) => {
          const votes = { ...p.votes };
          if (votes[me.id] === dir) delete votes[me.id];
          else votes[me.id] = dir;
          return { ...p, votes };
        });
      },
      addPost: (input) => {
        const me = currentUser();
        const s = stateRef.current;
        if (!me || !s) return;
        // a post belongs to exactly one community or class, and the user must be allowed to post there
        if (input.communityId) {
          const target = s.communities.find((c) => c.id === input.communityId);
          if (!target || !canPostIn(target, me)) return;
        } else if (input.classId) {
          const target = s.classes.find((k) => k.id === input.classId);
          if (!target || !(target.teacherId === me.id || target.members.includes(me.id))) return;
        } else {
          return;
        }
        const post: Post = {
          id: uid(),
          kind: input.kind,
          communityId: input.communityId,
          classId: input.communityId ? undefined : input.classId,
          title: input.title.trim(),
          body: input.body.trim(),
          authorId: me.id,
          authorName: input.anonymous ? "אנונימי" : me.name,
          authorRole: me.role,
          anonymous: input.anonymous,
          baseScore: 1,
          votes: {},
          meToo: [],
          comments: [],
          poll: input.pollOptions
            ? {
                options: input.pollOptions.map((text) => ({ id: uid(), text, votes: 0 })),
                votedBy: {},
              }
            : undefined,
          pinned: input.kind === "update" && me.role === "teacher",
          createdAt: Date.now(),
        };
        update((prev) => ({ ...prev, posts: [post, ...prev.posts] }));
      },
      deletePost: (postId) => {
        const me = currentUser();
        if (!me) return;
        update((prev) => ({
          ...prev,
          posts: prev.posts.filter((p) => !(p.id === postId && p.authorId === me.id)),
        }));
      },
      votePoll: (postId, optionId) => {
        const me = currentUser();
        if (!me) return;
        mapPost(postId, (p) =>
          p.poll ? { ...p, poll: { ...p.poll, votedBy: { ...p.poll.votedBy, [me.id]: optionId } } } : p,
        );
      },

      addComment: (postId, text, anonymous, parentId = null) => {
        const me = currentUser();
        const s = stateRef.current;
        if (!me || !s || !text.trim()) return;
        const target = s.posts.find((p) => p.id === postId);
        if (!target) return;
        // students must be approved members to comment inside a restricted community
        const community = target.communityId ? s.communities.find((c) => c.id === target.communityId) : undefined;
        if (community && !canViewCommunity(community, me)) return;
        // teachers always reply under their own name so the official badge is meaningful
        const anon = anonymous && me.role === "student";
        const comment: Comment = {
          id: uid(),
          parentId,
          authorId: me.id,
          authorName: anon ? "אנונימי" : me.name,
          role: me.role,
          anonymous: anon,
          text: text.trim(),
          createdAt: Date.now(),
          baseScore: 0,
          votes: {},
        };
        mapPost(postId, (p) => ({ ...p, comments: [...p.comments, comment] }));
      },
      voteComment: (postId, commentId, dir) => {
        const me = currentUser();
        if (!me) return;
        mapComment(postId, commentId, (c) => {
          const votes = { ...c.votes };
          if (votes[me.id] === dir) delete votes[me.id];
          else votes[me.id] = dir;
          return { ...c, votes };
        });
      },
      deleteComment: (postId, commentId) => {
        const me = currentUser();
        if (!me) return;
        mapPost(postId, (p) => {
          const target = p.comments.find((c) => c.id === commentId);
          if (!target || target.authorId !== me.id) return p;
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
        });
      },
      toggleMeToo: (postId) => {
        const me = currentUser();
        if (!me) return;
        mapPost(postId, (p) => ({
          ...p,
          meToo: p.meToo.includes(me.id) ? p.meToo.filter((id) => id !== me.id) : [...p.meToo, me.id],
        }));
      },

      createCommunity: (input) => {
        const me = currentUser();
        const s = stateRef.current;
        if (!me || !s) return { error: "יש להתחבר כדי ליצור קהילה" };
        const name = input.name.trim().replace(/^oz\//i, "").replace(/\s+/g, " ");
        if (name.length < 2) return { error: "שם הקהילה קצר מדי" };
        if (name.length > 30) return { error: "שם הקהילה יכול להכיל עד 30 תווים" };
        if (s.communities.some((c) => c.name === name)) return { error: "כבר קיימת קהילה בשם הזה" };
        const created: Community = {
          id: uid(),
          name,
          description: input.description.trim() || "קהילה חדשה",
          category: input.category || undefined,
          restricted: me.role === "teacher" && input.restricted,
          creatorId: me.id,
          baseMembers: 0,
          members: [me.id],
          pending: [],
        };
        update((prev) => ({ ...prev, communities: [created, ...prev.communities] }));
        return { id: created.id };
      },
      toggleMembership: (communityId) => {
        const me = currentUser();
        if (!me) return;
        update((prev) => ({
          ...prev,
          communities: prev.communities.map((c) => {
            if (c.id !== communityId) return c;
            if (c.members.includes(me.id)) return { ...c, members: c.members.filter((id) => id !== me.id) };
            if (c.pending.some((p) => p.userId === me.id)) {
              return { ...c, pending: c.pending.filter((p) => p.userId !== me.id) };
            }
            if (c.restricted && me.role === "student") {
              return { ...c, pending: [...c.pending, { userId: me.id, name: me.name }] };
            }
            return { ...c, members: [...c.members, me.id] };
          }),
        }));
      },
      resolveRequest: (communityId, userId, approve) => {
        const me = currentUser();
        if (!me) return;
        update((prev) => ({
          ...prev,
          communities: prev.communities.map((c) => {
            if (c.id !== communityId || !isLeader(c, me)) return c;
            return {
              ...c,
              pending: c.pending.filter((p) => p.userId !== userId),
              members: approve && !c.members.includes(userId) ? [...c.members, userId] : c.members,
            };
          }),
        }));
      },

      joinClass: (classId) => {
        const me = currentUser();
        if (!me || me.role !== "student") return;
        update((prev) => ({
          ...prev,
          classes: prev.classes.map((k) =>
            k.id === classId && !k.members.includes(me.id) ? { ...k, members: [...k.members, me.id] } : k,
          ),
        }));
      },
      createClass: (name) => {
        const me = currentUser();
        if (!me || me.role !== "teacher" || !name.trim()) return null;
        const created: ClassRoom = {
          id: uid(),
          name: name.trim(),
          teacherName: me.name,
          teacherId: me.id,
          members: [],
          lessonBase: { got: 0, confused: 0, help: 0 },
        };
        update((prev) => ({ ...prev, classes: [...prev.classes, created] }));
        return created.id;
      },
      voteLesson: (classId, choice) => {
        const me = currentUser();
        if (!me) return;
        update((prev) => ({
          ...prev,
          lessonVotes: {
            ...prev.lessonVotes,
            [classId]: { ...prev.lessonVotes[classId], [me.id]: choice },
          },
        }));
      },
    };
  }, [update, mapPost, mapComment]);

  if (!state) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas text-slate-600">
        <Logo large />
        טוען את OzChat...
      </div>
    );
  }

  const me = state.accounts.find((a) => a.id === state.currentUserId) ?? null;

  return <OzChatContext.Provider value={{ state, me, ...actions }}>{children}</OzChatContext.Provider>;
}
