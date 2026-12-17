export type Role = "student" | "teacher";

/** the logged-in user as the browser sees them (never includes the email or password) */
export interface Account {
  id: string;
  name: string;
  role: Role;
  /** may delete any post or comment and handles reports (every teacher, and students with the permission code) */
  isModerator: boolean;
}

export interface Comment {
  id: string;
  /** null for a top-level comment, otherwise the comment this one replies to */
  parentId: string | null;
  /** always the real author, even when the comment is shown as anonymous (needed for "my activity" and delete) */
  authorId: string | null;
  /** the name shown to everyone ("אנונימי" for anonymous comments) */
  authorName: string;
  role: Role;
  anonymous: boolean;
  text: string;
  createdAt: number;
  baseScore: number;
  /** userId -> vote */
  votes: Record<string, 1 | -1>;
}

export type PostKind = "idea" | "discussion" | "poll" | "update" | "question";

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
  /** a post belongs to exactly one community or one class */
  communityId?: string;
  classId?: string;
  title: string;
  body: string;
  /** always the real author, even when the post is shown as anonymous */
  authorId: string | null;
  authorName: string;
  authorRole: Role;
  anonymous: boolean;
  baseScore: number;
  /** userId -> vote */
  votes: Record<string, 1 | -1>;
  /** userIds that clicked "me too" (class questions) */
  meToo: string[];
  comments: Comment[];
  poll?: Poll;
  pinned?: boolean;
  createdAt: number;
}

export type LessonChoice = "got" | "confused" | "help";

export interface JoinRequest {
  userId: string;
  name: string;
  /** when the request was sent (class requests only) */
  at?: number;
}

/** a student in a class, as the class teacher sees them */
export interface RosterEntry {
  userId: string;
  name: string;
  email: string;
  isModerator: boolean;
}

/** the teacher's answer to my request to join a class */
export interface ClassDecision {
  id: string;
  classId: string;
  className: string;
  approved: boolean;
  at: number;
}

export interface Community {
  id: string;
  /** without the "Oz/" prefix */
  name: string;
  description: string;
  category?: string;
  emoji?: string;
  /** teacher-led: students need approval to join and only teachers can post */
  restricted: boolean;
  creatorId: string | null;
  baseMembers: number;
  members: string[];
  pending: JoinRequest[];
}

export interface ClassRoom {
  id: string;
  name: string;
  teacherName: string;
  teacherId: string | null;
  members: string[];
  /** join requests: all of them for the class teacher, only my own for a student */
  pending: JoinRequest[];
  /** enrolled students with details (only sent to the class teacher) */
  roster: RosterEntry[];
  /** mock lesson-understanding votes that exist before any real vote */
  lessonBase: Record<LessonChoice, number>;
}

/** a student's request to remove a post; only moderators receive these */
export interface Report {
  id: string;
  postId: string;
  reporterName: string;
  reason: string;
  createdAt: number;
  /** a preview of the post, so moderators can judge it even if they can't open it */
  post: {
    title: string;
    body: string;
    authorName: string;
    anonymous: boolean;
    communityId?: string;
    classId?: string;
    /** "Oz/name" or the class name */
    placeName: string;
  };
}

export interface AppState {
  posts: Post[];
  /** pending reports (empty for anyone who is not a moderator) */
  reports: Report[];
  communities: Community[];
  classes: ClassRoom[];
  /** answers to my class join requests */
  classDecisions: ClassDecision[];
  /** classId -> userId -> choice */
  lessonVotes: Record<string, Record<string, LessonChoice>>;
}

/** what the server sends to the browser: who is logged in and everything they may see */
export interface Snapshot {
  me: Account | null;
  state: AppState | null;
}
