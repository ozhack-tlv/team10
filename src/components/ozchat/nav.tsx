"use client";

import { createContext, useContext } from "react";

export type Section = "feed" | "communities" | "classes" | "activity" | "notifications";

export interface NavApi {
  goSection: (section: Section) => void;
  goCommunity: (communityId: string) => void;
  goClass: (classId: string) => void;
  /** open one post on its own page, optionally highlighting one of its comments */
  goPost: (postId: string, commentId?: string) => void;
}

export const NavContext = createContext<NavApi | null>(null);

export function useNav(): NavApi {
  const ctx = useContext(NavContext);
  if (!ctx) throw new Error("useNav must be used inside the OzChat shell");
  return ctx;
}
