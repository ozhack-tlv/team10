"use client";

import { useState } from "react";
import { ArrowRight, Bell, FileText, GraduationCap, House, LogOut, Search, Users } from "lucide-react";
import type { PostKind } from "@/lib/ozchat/types";
import { OzChatProvider, useOzChat } from "./store";
import { NavContext, type NavApi, type Section } from "./nav";
import { AuthScreen } from "./AuthScreen";
import { Composer } from "./Composer";
import { FeedView } from "./FeedView";
import { CommunitiesView } from "./CommunitiesView";
import { CommunityPage } from "./CommunityPage";
import { ClassesView } from "./ClassesView";
import { ActivityView } from "./ActivityView";
import { PostCard } from "./PostCard";
import { NotificationsProvider, useNotifications } from "./notifications";
import { NotificationsView } from "./NotificationsView";
import { ThemeSwitcher } from "./ThemeSwitcher";
import { EmptyState, Logo, ModeratorBadge, RoleBadge } from "./ui";

export interface ComposerRequest {
  kind?: PostKind;
  communityId?: string;
  classId?: string;
}

const NAV: { id: Section; label: string; icon: typeof House }[] = [
  { id: "feed", label: "פיד", icon: House },
  { id: "communities", label: "קהילות", icon: Users },
  { id: "classes", label: "כיתות", icon: GraduationCap },
  { id: "activity", label: "פוסטים", icon: FileText },
  { id: "notifications", label: "התראות", icon: Bell },
];

function MainNav({ section, onGo }: { section: Section; onGo: (section: Section) => void }) {
  const { items } = useNotifications();
  const { me, state } = useOzChat();
  // moderators also count the reports waiting for them
  const unread = items.length + (me?.isModerator ? state.reports.length : 0);
  return (
    <nav
      className="flex shrink-0 gap-1 overflow-x-auto rounded-2xl bg-surface p-1.5 shadow-card ring-1 ring-slate-200 lg:sticky lg:top-20 lg:w-52 lg:flex-col"
      aria-label="ניווט ראשי"
    >
      {NAV.map(({ id, label, icon: Icon }) => {
        const active = section === id;
        const badge = id === "notifications" && unread > 0;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onGo(id)}
            aria-current={active ? "page" : undefined}
            aria-label={badge ? `${label}, ${unread} חדשות` : undefined}
            className={`flex flex-1 shrink-0 items-center justify-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors duration-150 lg:flex-none lg:justify-start ${
              active ? "bg-brand text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <Icon size={18} /> {label}
            {badge && (
              <span
                className={`ms-auto min-w-5 rounded-full px-1.5 py-0.5 text-center text-xs font-bold leading-none ${
                  active ? "bg-white text-brand" : "bg-red-600 text-white"
                }`}
              >
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}

function PostPage({ postId, commentId, onBack }: { postId: string; commentId: string | null; onBack: () => void }) {
  const { state } = useOzChat();
  const post = state.posts.find((p) => p.id === postId);
  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        onClick={onBack}
        className="flex w-fit items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-brand"
      >
        <ArrowRight size={16} /> חזרה
      </button>
      {post ? (
        <PostCard key={post.id} post={post} defaultOpen highlightCommentId={commentId} />
      ) : (
        <EmptyState>הפוסט לא נמצא. ייתכן שנמחק.</EmptyState>
      )}
    </div>
  );
}

function Shell() {
  const { me, logout } = useOzChat();
  const [section, setSection] = useState<Section>("feed");
  const [communityId, setCommunityId] = useState<string | null>(null);
  const [classId, setClassId] = useState<string | null>(null);
  const [postId, setPostId] = useState<string | null>(null);
  const [commentId, setCommentId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [composer, setComposer] = useState<ComposerRequest | null>(null);

  const nav: NavApi = {
    goSection: (next) => {
      setSection(next);
      setCommunityId(null);
      setPostId(null);
      setCommentId(null);
    },
    goCommunity: (id) => {
      setSection("communities");
      setCommunityId(id);
      setPostId(null);
      setCommentId(null);
    },
    goClass: (id) => {
      setSection("classes");
      setClassId(id);
      setCommunityId(null);
      setPostId(null);
      setCommentId(null);
    },
    goPost: (id, comment) => {
      setPostId(id);
      setCommentId(comment ?? null);
    },
  };

  if (!me) {
    return (
      <>
        <AuthScreen />
        <ThemeSwitcher />
      </>
    );
  }

  function signOut() {
    nav.goSection("feed");
    setSearch("");
    logout();
  }

  let content;
  if (postId) {
    content = (
      <PostPage
        key={`${postId}-${commentId}`}
        postId={postId}
        commentId={commentId}
        onBack={() => {
          setPostId(null);
          setCommentId(null);
        }}
      />
    );
  } else if (section === "communities") {
    content = communityId ? (
      <CommunityPage communityId={communityId} search={search} openComposer={setComposer} />
    ) : (
      <CommunitiesView search={search} />
    );
  } else if (section === "classes") {
    content = <ClassesView classId={classId} onSelectClass={setClassId} search={search} openComposer={setComposer} />;
  } else if (section === "activity") {
    content = <ActivityView search={search} />;
  } else if (section === "notifications") {
    content = <NotificationsView />;
  } else {
    content = <FeedView search={search} openComposer={setComposer} />;
  }

  return (
    <NavContext.Provider value={nav}>
      <NotificationsProvider key={me.id}>
      <div className="min-h-screen bg-canvas text-slate-900">
        <header className="sticky top-0 z-40 border-b border-slate-200 bg-surface/90 shadow-card backdrop-blur-md">
          <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2.5">
            <button
              type="button"
              onClick={() => nav.goSection("feed")}
              aria-label="OzChat, חזרה לפיד"
              className="flex shrink-0 items-center gap-3 rounded-lg transition hover:opacity-80"
            >
              <Logo />
              <span className="hidden text-xl font-extrabold text-brand sm:block">OzChat</span>
            </button>
            <label className="relative mx-auto flex min-w-0 max-w-md flex-1 items-center">
              <Search size={16} className="pointer-events-none absolute start-3 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="חיפוש בעמוד הנוכחי"
                className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pe-4 ps-9 text-sm outline-none focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/20"
              />
            </label>
            <div className="flex shrink-0 items-center gap-2">
              <div className="hidden flex-col items-end leading-tight sm:flex">
                <span className="text-sm font-semibold">{me.name}</span>
                <span className="flex items-center gap-1">
                  <RoleBadge role={me.role} />
                  {me.isModerator && <ModeratorBadge />}
                </span>
              </div>
              <button
                type="button"
                onClick={signOut}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-red-300 hover:text-red-600"
              >
                <LogOut size={15} />
                <span className="hidden sm:inline">התנתק</span>
              </button>
            </div>
          </div>
        </header>

        <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-5 lg:flex-row lg:items-start lg:gap-6">
          <MainNav section={section} onGo={nav.goSection} />

          <main className="min-w-0 flex-1">{content}</main>
        </div>

        {composer && (
          <Composer
            presetCommunityId={composer.communityId}
            presetClassId={composer.classId}
            initialKind={composer.kind}
            onClose={() => setComposer(null)}
          />
        )}
        <ThemeSwitcher />
      </div>
      </NotificationsProvider>
    </NavContext.Provider>
  );
}

export function OzChatApp() {
  return (
    <OzChatProvider>
      <Shell />
    </OzChatProvider>
  );
}
