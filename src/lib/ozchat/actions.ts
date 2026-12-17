import type { LessonChoice, PostKind, Role, Snapshot } from "./types";

/** every change the browser can ask the server to make */
export type ActionInput =
  | {
      type: "register";
      name: string;
      email: string;
      password: string;
      role: Role;
      /** students may ask to be moderators; teachers always are. Both need the permission code */
      asModerator?: boolean;
      code?: string;
    }
  | { type: "upgradeModerator"; email: string; code: string }
  | { type: "login"; email: string; password: string }
  | { type: "loginDemo"; role: Role }
  | { type: "logout" }
  | { type: "votePost"; postId: string; dir: 1 | -1 }
  | {
      type: "addPost";
      kind: PostKind;
      communityId?: string;
      classId?: string;
      title: string;
      body: string;
      anonymous: boolean;
      pollOptions?: string[];
    }
  | { type: "deletePost"; postId: string }
  | { type: "reportPost"; postId: string; reason: string }
  | { type: "resolveReport"; reportId: string; accept: boolean }
  | { type: "votePoll"; postId: string; optionId: string }
  | { type: "addComment"; postId: string; text: string; anonymous: boolean; parentId?: string | null }
  | { type: "voteComment"; commentId: string; dir: 1 | -1 }
  | { type: "deleteComment"; commentId: string }
  | { type: "toggleMeToo"; postId: string }
  | { type: "createCommunity"; name: string; description: string; category?: string; restricted: boolean }
  | { type: "toggleMembership"; communityId: string }
  | { type: "resolveRequest"; communityId: string; userId: string; approve: boolean }
  | { type: "requestClass"; classId: string }
  | { type: "resolveClassRequest"; classId: string; userId: string; approve: boolean }
  | { type: "removeFromClass"; classId: string; userId: string }
  | { type: "createClass"; name: string }
  | { type: "voteLesson"; classId: string; choice: LessonChoice };

export interface ActionResult {
  /** a Hebrew message to show the user when the action was refused */
  error?: string;
  /** the id of what was created (community or class) */
  id?: string;
  /** a Hebrew message to show when the action succeeded and needs a confirmation */
  message?: string;
  snapshot: Snapshot;
}
