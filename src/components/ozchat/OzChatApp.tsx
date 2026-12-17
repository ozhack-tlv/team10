"use client";

import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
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
import { NotificationsProvider } from "./notifications";
import { NotificationsView } from "./NotificationsView";
import { ThemeSwitcher } from "./ThemeSwitcher";
import { EmptyState } from "./ui";
import { BottomBar, Rail, SearchPalette, SidePanel, TopBar } from "./shell";

export interface ComposerRequest {
  kind?: PostKind;
  communityId?: string;
  classId?: string;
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
  const [paletteOpen, setPaletteOpen] = useState(false);

  // Ctrl/Cmd+K, or "/" outside a text field, opens the search palette
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = !!target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      if ((e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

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
        <TopBar nav={nav} search={search} setSearch={setSearch} onSearch={() => setPaletteOpen(true)} onSignOut={signOut} />

        <div className="mx-auto flex max-w-[1280px] px-2 md:px-4">
          <Rail section={section} communityId={communityId} nav={nav} />
          <main className="min-w-0 flex-1 px-1 py-5 pb-28 md:px-5 md:pb-10">
            <div key={`${section}:${communityId}:${postId}`} className="oz-fade-in mx-auto max-w-3xl">
              {content}
            </div>
          </main>
          <SidePanel section={section} communityId={communityId} nav={nav} />
        </div>

        <BottomBar
          section={section}
          nav={nav}
          onCreate={() =>
            setComposer(
              section === "communities" && communityId
                ? { communityId }
                : section === "classes" && classId
                  ? { classId }
                  : {},
            )
          }
        />

        {paletteOpen && (
          <SearchPalette nav={nav} search={search} setSearch={setSearch} onClose={() => setPaletteOpen(false)} />
        )}
        {composer && (
          <Composer
            presetCommunityId={composer.communityId}
            presetClassId={composer.classId}
            initialKind={composer.kind}
            onClose={() => setComposer(null)}
          />
        )}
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
