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
  makeSeed,
  uid,
} from "@/lib/ozchat/data";
import type {
  Account,
  AppState,
  IdeaCategory,
  LessonChoice,
  Poll,
  Post,
  PostKind,
  Role,
} from "@/lib/ozchat/types";

export function postScore(post: Post): number {
  return post.baseScore + Object.values(post.votes).reduce<number>((sum, v) => sum + v, 0);
}

export function pollCount(poll: Poll, optionId: string): number {
  const base = poll.options.find((o) => o.id === optionId)?.votes ?? 0;
  return base + Object.values(poll.votedBy).filter((id) => id === optionId).length;
}

export interface NewPostInput {
  kind: PostKind;
  community: string;
  title: string;
  body: string;
  anonymous: boolean;
  category?: IdeaCategory;
  forumId?: string;
  pollOptions?: string[];
  pinned?: boolean;
}

interface Actions {
  register: (input: { name: string; email: string; password: string; role: Role }) => string | null;
  login: (email: string, password: string) => string | null;
  loginDemo: (role: Role) => void;
  logout: () => void;
  votePost: (postId: string, dir: 1 | -1) => void;
  addPost: (input: NewPostInput) => void;
  votePoll: (postId: string, optionId: string) => void;
  addComment: (postId: string, text: string, anonymous: boolean) => void;
  toggleMeToo: (postId: string) => void;
  toggleClub: (clubId: string) => void;
  voteLesson: (forumId: string, choice: LessonChoice) => void;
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
      const parsed = JSON.parse(raw) as AppState;
      if (parsed.version === 1 && Array.isArray(parsed.posts) && Array.isArray(parsed.accounts)) {
        // make sure the demo accounts always exist
        const missing = demoAccounts().filter((d) => !parsed.accounts.some((a) => a.id === d.id));
        return { ...parsed, accounts: [...missing, ...parsed.accounts] };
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
        update((prev) => ({ ...prev, accounts: [...prev.accounts, account], currentUserId: account.id }));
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
        if (!me) return;
        const post: Post = {
          id: uid(),
          kind: input.kind,
          community: input.community,
          category: input.category,
          forumId: input.forumId,
          title: input.title.trim(),
          body: input.body.trim(),
          authorId: input.anonymous ? null : me.id,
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
          pinned: input.pinned,
          createdAt: Date.now(),
        };
        update((prev) => ({ ...prev, posts: [post, ...prev.posts] }));
      },
      votePoll: (postId, optionId) => {
        const me = currentUser();
        if (!me) return;
        mapPost(postId, (p) =>
          p.poll ? { ...p, poll: { ...p.poll, votedBy: { ...p.poll.votedBy, [me.id]: optionId } } } : p,
        );
      },
      addComment: (postId, text, anonymous) => {
        const me = currentUser();
        if (!me || !text.trim()) return;
        // teachers always reply under their own name so the official badge is meaningful
        const anon = anonymous && me.role === "student";
        mapPost(postId, (p) => ({
          ...p,
          comments: [
            ...p.comments,
            {
              id: uid(),
              authorName: anon ? "אנונימי" : me.name,
              role: me.role,
              anonymous: anon,
              text: text.trim(),
              createdAt: Date.now(),
            },
          ],
        }));
      },
      toggleMeToo: (postId) => {
        const me = currentUser();
        if (!me) return;
        mapPost(postId, (p) => ({
          ...p,
          meToo: p.meToo.includes(me.id) ? p.meToo.filter((id) => id !== me.id) : [...p.meToo, me.id],
        }));
      },
      toggleClub: (clubId) => {
        const me = currentUser();
        if (!me) return;
        update((prev) => {
          const members = prev.clubMembers[clubId] ?? [];
          const next = members.includes(me.id) ? members.filter((id) => id !== me.id) : [...members, me.id];
          return { ...prev, clubMembers: { ...prev.clubMembers, [clubId]: next } };
        });
      },
      voteLesson: (forumId, choice) => {
        const me = currentUser();
        if (!me) return;
        update((prev) => ({
          ...prev,
          lessonVotes: {
            ...prev.lessonVotes,
            [forumId]: { ...prev.lessonVotes[forumId], [me.id]: choice },
          },
        }));
      },
    };
  }, [update, mapPost]);

  if (!state) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-slate-500">
        טוען את OzChat...
      </div>
    );
  }

  const me = state.accounts.find((a) => a.id === state.currentUserId) ?? null;

  return <OzChatContext.Provider value={{ state, me, ...actions }}>{children}</OzChatContext.Provider>;
}
