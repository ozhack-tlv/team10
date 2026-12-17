export type Role = "student" | "teacher";

export interface Account {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
}

export interface Comment {
  id: string;
  authorName: string;
  role: Role;
  anonymous: boolean;
  text: string;
  createdAt: number;
}

export type PostKind = "idea" | "discussion" | "poll" | "update" | "question";
export type IdeaCategory = "חברה וקהילה" | "סביבת לימודים" | "ציוד והפסקות";

export interface PollOption {
  id: string;
  text: string;
  /** votes that existed before any logged-in user voted (mock data) */
  votes: number;
}

export interface Poll {
  options: PollOption[];
  /** userId -> optionId */
  votedBy: Record<string, string>;
}

export interface Post {
  id: string;
  kind: PostKind;
  /** community name without the "r/" prefix */
  community: string;
  category?: IdeaCategory;
  /** set when the post belongs to a class forum */
  forumId?: string;
  title: string;
  body: string;
  authorId: string | null;
  authorName: string;
  authorRole: Role;
  anonymous: boolean;
  baseScore: number;
  /** userId -> vote */
  votes: Record<string, 1 | -1>;
  /** userIds that clicked "me too" (class forum questions) */
  meToo: string[];
  comments: Comment[];
  poll?: Poll;
  pinned?: boolean;
  createdAt: number;
}

export type LessonChoice = "got" | "confused" | "help";

export interface AppState {
  version: 1;
  accounts: Account[];
  currentUserId: string | null;
  posts: Post[];
  /** clubId -> userIds that joined */
  clubMembers: Record<string, string[]>;
  /** forumId -> userId -> choice */
  lessonVotes: Record<string, Record<string, LessonChoice>>;
}

export interface Club {
  id: string;
  name: string;
  description: string;
  emoji: string;
  baseMembers: number;
}

export interface Forum {
  id: string;
  name: string;
  teacher: string;
  /** mock lesson-understanding votes that exist before any real vote */
  lessonBase: Record<LessonChoice, number>;
}
