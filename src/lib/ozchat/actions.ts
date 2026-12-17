import type { LessonChoice, PostKind, Role, Snapshot } from "./types";

/** every change the browser can ask the server to make */
export type ActionInput =
  | { type: "register"; name: string; email: string; password: string; role: Role }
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
  | { type: "votePoll"; postId: string; optionId: string }
  | { type: "addComment"; postId: string; text: string; anonymous: boolean; parentId?: string | null }
  | { type: "voteComment"; commentId: string; dir: 1 | -1 }
  | { type: "deleteComment"; commentId: string }
  | { type: "toggleMeToo"; postId: string }
  | { type: "createCommunity"; name: string; description: string; category?: string; restricted: boolean }
  | { type: "toggleMembership"; communityId: string }
  | { type: "resolveRequest"; communityId: string; userId: string; approve: boolean }
  | { type: "joinClass"; classId: string }
  | { type: "createClass"; name: string }
  | { type: "voteLesson"; classId: string; choice: LessonChoice };

export interface ActionResult {
  /** a Hebrew message to show the user when the action was refused */
  error?: string;
  /** the id of what was created (community or class) */
  id?: string;
  snapshot: Snapshot;
}
