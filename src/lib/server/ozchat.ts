import "server-only";
import { randomUUID } from "node:crypto";
import { sql } from "@/lib/db";
import { DEFAULT_COMMUNITY_IDS, DEMO_STUDENT_ID, DEMO_TEACHER_ID } from "@/lib/ozchat/data";
import { DEMO_ACCOUNTS, makeSeed } from "@/lib/ozchat/seed";
import type { ActionInput } from "@/lib/ozchat/actions";
import type {
  Account,
  AppState,
  ClassRoom,
  Comment,
  Community,
  LessonChoice,
  Post,
  PostKind,
  Report,
  Role,
  Snapshot,
} from "@/lib/ozchat/types";
import { createSession, destroySession, hashPassword, isModeratorCode, toAccount, verifyPassword } from "./auth";

export interface Outcome {
  error?: string;
  id?: string;
  message?: string;
  /** set when the action changed who is logged in */
  user?: Account | null;
}

type Query = ReturnType<typeof sql>;
type Row = Record<string, unknown>;

const KINDS: PostKind[] = ["idea", "discussion", "poll", "update", "question"];
const ROLES: Role[] = ["student", "teacher"];
const LESSON: LessonChoice[] = ["got", "confused", "help"];

/** trims and limits user text */
function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

// ---------------------------------------------------------------- seeding

let seeded = false;

/** the first time the app runs against an empty database, fill it with the demo content */
export async function ensureSeeded(): Promise<void> {
  if (seeded) return;
  const existing = await sql`select 1 as x from communities limit 1`;
  if (existing.length === 0) await seedDatabase();
  seeded = true;
}

async function seedDatabase(): Promise<void> {
  const data = makeSeed(Date.now());
  const q: Query[] = [];

  for (const account of DEMO_ACCOUNTS) {
    const hash = await hashPassword(account.password);
    q.push(sql`
      insert into users (id, name, email, password_hash, role)
      values (${account.id}, ${account.name}, ${account.email}, ${hash}, ${account.role})
      on conflict (id) do nothing
    `);
  }
  for (const c of data.communities) {
    q.push(sql`
      insert into communities (id, name, description, category, emoji, restricted, creator_id, base_members)
      values (${c.id}, ${c.name}, ${c.description}, ${c.category ?? null}, ${c.emoji ?? null}, ${c.restricted}, ${c.creatorId}, ${c.baseMembers})
      on conflict (id) do nothing
    `);
    for (const userId of c.members) {
      q.push(sql`insert into community_members (community_id, user_id) values (${c.id}, ${userId}) on conflict do nothing`);
    }
    for (const r of c.pending) {
      q.push(sql`insert into community_requests (community_id, user_id, name) values (${c.id}, ${r.userId}, ${r.name}) on conflict do nothing`);
    }
  }
  for (const k of data.classes) {
    q.push(sql`
      insert into classes (id, name, teacher_name, teacher_id, lesson_got, lesson_confused, lesson_help)
      values (${k.id}, ${k.name}, ${k.teacherName}, ${k.teacherId}, ${k.lessonBase.got}, ${k.lessonBase.confused}, ${k.lessonBase.help})
      on conflict (id) do nothing
    `);
    for (const userId of k.members) {
      q.push(sql`insert into class_members (class_id, user_id) values (${k.id}, ${userId}) on conflict do nothing`);
    }
  }
  for (const p of data.posts) {
    q.push(sql`
      insert into posts (id, kind, community_id, class_id, title, body, author_id, author_name, author_role, anonymous, base_score, pinned, created_at)
      values (${p.id}, ${p.kind}, ${p.communityId ?? null}, ${p.classId ?? null}, ${p.title}, ${p.body}, ${p.authorId}, ${p.authorName}, ${p.authorRole}, ${p.anonymous}, ${p.baseScore}, ${!!p.pinned}, ${new Date(p.createdAt).toISOString()}::timestamptz)
      on conflict (id) do nothing
    `);
    for (const userId of p.meToo) {
      q.push(sql`insert into post_me_too (post_id, user_id) values (${p.id}, ${userId}) on conflict do nothing`);
    }
    (p.poll?.options ?? []).forEach((o, position) => {
      q.push(sql`insert into poll_options (id, post_id, text, base_votes, position) values (${o.id}, ${p.id}, ${o.text}, ${o.votes}, ${position}) on conflict (id) do nothing`);
    });
    // parents come before their replies in the seed data
    for (const c of p.comments) {
      q.push(sql`
        insert into comments (id, post_id, parent_id, author_id, author_name, role, anonymous, text, base_score, created_at)
        values (${c.id}, ${p.id}, ${c.parentId}, ${c.authorId}, ${c.authorName}, ${c.role}, ${c.anonymous}, ${c.text}, ${c.baseScore}, ${new Date(c.createdAt).toISOString()}::timestamptz)
        on conflict (id) do nothing
      `);
    }
  }
  await sql.transaction(q);
}

// ---------------------------------------------------------------- reading

const asStr = (v: unknown) => v as string;

/** everything the given user is allowed to see, in the shape the browser uses */
export async function loadSnapshot(me: Account | null): Promise<Snapshot> {
  if (!me) return { me: null, state: null };
  await ensureSeeded();

  // one round trip to the database for all the tables
  const [
    communityRows,
    memberRows,
    requestRows,
    classRows,
    classMemberRows,
    lessonRows,
    postRows,
    postVoteRows,
    meTooRows,
    optionRows,
    pollVoteRows,
    commentRows,
    commentVoteRows,
    reportRows,
    classRequestRows,
    rosterRows,
    decisionRows,
  ] = (await sql.transaction([
    sql`select id, name, description, category, emoji, restricted, creator_id, base_members from communities order by created_at desc`,
    sql`select community_id, user_id from community_members`,
    sql`select community_id, user_id, name from community_requests`,
    sql`select id, name, teacher_name, teacher_id, lesson_got, lesson_confused, lesson_help from classes order by name`,
    sql`select class_id, user_id from class_members`,
    sql`select class_id, user_id, choice from lesson_votes`,
    sql`select id, kind, community_id, class_id, title, body, author_id, author_name, author_role, anonymous, base_score, pinned, (extract(epoch from created_at) * 1000)::float8 as ms from posts`,
    sql`select post_id, user_id, value from post_votes`,
    sql`select post_id, user_id from post_me_too`,
    sql`select id, post_id, text, base_votes from poll_options order by position`,
    sql`select post_id, user_id, option_id from poll_votes`,
    sql`select id, post_id, parent_id, author_id, author_name, role, anonymous, text, base_score, (extract(epoch from created_at) * 1000)::float8 as ms from comments order by created_at`,
    sql`select comment_id, user_id, value from comment_votes`,
    // only moderators get reports; everyone else gets an empty list
    me.isModerator
      ? sql`select id, post_id, reporter_name, reason, (extract(epoch from created_at) * 1000)::float8 as ms from reports order by created_at`
      : sql`select 1 as x where false`,
    // class teachers see every request to their classes; students see only their own
    sql`
      select r.class_id, r.user_id, r.name, (extract(epoch from r.created_at) * 1000)::float8 as ms
      from class_requests r join classes k on k.id = r.class_id
      where k.teacher_id = ${me.id} or r.user_id = ${me.id}
      order by r.created_at
    `,
    // the roster with emails goes only to the teacher of each class
    sql`
      select cm.class_id, cm.user_id, u.name, u.email, coalesce(u.is_moderator, false) as is_moderator
      from class_members cm
      join classes k on k.id = cm.class_id
      left join users u on u.id = cm.user_id
      where k.teacher_id = ${me.id}
      order by u.name
    `,
    sql`
      select d.id, d.class_id, k.name as class_name, d.approved, (extract(epoch from d.created_at) * 1000)::float8 as ms
      from class_decisions d join classes k on k.id = d.class_id
      where d.user_id = ${me.id}
    `,
  ])) as Row[][];

  const group = <T,>(rows: Row[], key: string, pick: (r: Row) => T) => {
    const map = new Map<string, T[]>();
    for (const r of rows) {
      const list = map.get(asStr(r[key])) ?? [];
      list.push(pick(r));
      map.set(asStr(r[key]), list);
    }
    return map;
  };
  const voteMap = (rows: Row[], key: string) => {
    const map = new Map<string, Record<string, 1 | -1>>();
    for (const r of rows) {
      const record = map.get(asStr(r[key])) ?? {};
      record[asStr(r.user_id)] = Number(r.value) as 1 | -1;
      map.set(asStr(r[key]), record);
    }
    return map;
  };

  const membersBy = group(memberRows, "community_id", (r) => asStr(r.user_id));
  const requestsBy = group(requestRows, "community_id", (r) => ({ userId: asStr(r.user_id), name: asStr(r.name) }));
  const communities: Community[] = communityRows.map((r) => ({
    id: asStr(r.id),
    name: asStr(r.name),
    description: asStr(r.description),
    category: (r.category as string | null) ?? undefined,
    emoji: (r.emoji as string | null) ?? undefined,
    restricted: r.restricted as boolean,
    creatorId: (r.creator_id as string | null) ?? null,
    baseMembers: Number(r.base_members),
    members: membersBy.get(asStr(r.id)) ?? [],
    pending: requestsBy.get(asStr(r.id)) ?? [],
  }));

  const classMembersBy = group(classMemberRows, "class_id", (r) => asStr(r.user_id));
  const classRequestsBy = group(classRequestRows, "class_id", (r) => ({
    userId: asStr(r.user_id),
    name: asStr(r.name),
    at: Number(r.ms),
  }));
  const rosterBy = group(rosterRows, "class_id", (r) => ({
    userId: asStr(r.user_id),
    name: (r.name as string | null) ?? "תלמיד",
    email: (r.email as string | null) ?? "",
    isModerator: r.is_moderator === true,
  }));
  const classes: ClassRoom[] = classRows.map((r) => ({
    id: asStr(r.id),
    name: asStr(r.name),
    teacherName: asStr(r.teacher_name),
    teacherId: (r.teacher_id as string | null) ?? null,
    members: classMembersBy.get(asStr(r.id)) ?? [],
    pending: classRequestsBy.get(asStr(r.id)) ?? [],
    roster: rosterBy.get(asStr(r.id)) ?? [],
    lessonBase: { got: Number(r.lesson_got), confused: Number(r.lesson_confused), help: Number(r.lesson_help) },
  }));

  const lessonVotes: AppState["lessonVotes"] = {};
  for (const r of lessonRows) {
    (lessonVotes[asStr(r.class_id)] ??= {})[asStr(r.user_id)] = r.choice as LessonChoice;
  }

  // what this user may see
  const communityById = new Map(communities.map((c) => [c.id, c]));
  const classById = new Map(classes.map((k) => [k.id, k]));
  const canSee = (r: Row): boolean => {
    if (r.community_id) {
      const c = communityById.get(asStr(r.community_id));
      return !!c && (!c.restricted || me.role === "teacher" || c.members.includes(me.id));
    }
    const k = classById.get(asStr(r.class_id));
    return !!k && (k.teacherId === me.id || k.members.includes(me.id));
  };
  // anonymous authors are hidden from everyone except themselves
  const authorOf = (authorId: unknown, anonymous: unknown) =>
    anonymous && authorId !== me.id ? null : ((authorId as string | null) ?? null);

  const postVotesBy = voteMap(postVoteRows, "post_id");
  const meTooBy = group(meTooRows, "post_id", (r) => asStr(r.user_id));
  const optionsBy = group(optionRows, "post_id", (r) => ({ id: asStr(r.id), text: asStr(r.text), votes: Number(r.base_votes) }));
  const pollVotesBy = new Map<string, Record<string, string>>();
  for (const r of pollVoteRows) {
    const record = pollVotesBy.get(asStr(r.post_id)) ?? {};
    record[asStr(r.user_id)] = asStr(r.option_id);
    pollVotesBy.set(asStr(r.post_id), record);
  }
  const commentVotesBy = voteMap(commentVoteRows, "comment_id");
  const commentsBy = group(commentRows, "post_id", (r): Comment => ({
    id: asStr(r.id),
    parentId: (r.parent_id as string | null) ?? null,
    authorId: authorOf(r.author_id, r.anonymous),
    authorName: asStr(r.author_name),
    role: r.role as Role,
    anonymous: r.anonymous as boolean,
    text: asStr(r.text),
    createdAt: Number(r.ms),
    baseScore: Number(r.base_score),
    votes: commentVotesBy.get(asStr(r.id)) ?? {},
  }));

  const posts: Post[] = postRows.filter(canSee).map((r) => {
    const options = optionsBy.get(asStr(r.id));
    return {
      id: asStr(r.id),
      kind: r.kind as PostKind,
      communityId: (r.community_id as string | null) ?? undefined,
      classId: (r.class_id as string | null) ?? undefined,
      title: asStr(r.title),
      body: asStr(r.body),
      authorId: authorOf(r.author_id, r.anonymous),
      authorName: asStr(r.author_name),
      authorRole: r.author_role as Role,
      anonymous: r.anonymous as boolean,
      baseScore: Number(r.base_score),
      votes: postVotesBy.get(asStr(r.id)) ?? {},
      meToo: meTooBy.get(asStr(r.id)) ?? [],
      comments: commentsBy.get(asStr(r.id)) ?? [],
      poll: options ? { options, votedBy: pollVotesBy.get(asStr(r.id)) ?? {} } : undefined,
      pinned: r.pinned as boolean,
      createdAt: Number(r.ms),
    };
  });

  // moderators see every report, with a preview even of posts they can't open
  const postRowById = new Map(postRows.map((r) => [asStr(r.id), r]));
  const reports: Report[] = me.isModerator
    ? reportRows.flatMap((r) => {
        const p = postRowById.get(asStr(r.post_id));
        if (!p) return [];
        const communityId = (p.community_id as string | null) ?? undefined;
        const classId = (p.class_id as string | null) ?? undefined;
        const placeName = communityId
          ? `Oz/${communityById.get(communityId)?.name ?? ""}`
          : (classById.get(classId ?? "")?.name ?? "כיתה");
        return [
          {
            id: asStr(r.id),
            postId: asStr(r.post_id),
            reporterName: asStr(r.reporter_name),
            reason: asStr(r.reason),
            createdAt: Number(r.ms),
            post: {
              title: asStr(p.title),
              body: asStr(p.body),
              authorName: asStr(p.author_name),
              anonymous: p.anonymous as boolean,
              communityId,
              classId,
              placeName,
            },
          },
        ];
      })
    : [];

  const classDecisions = decisionRows.map((r) => ({
    id: asStr(r.id),
    classId: asStr(r.class_id),
    className: asStr(r.class_name),
    approved: r.approved as boolean,
    at: Number(r.ms),
  }));

  return { me, state: { posts, reports, communities, classes, classDecisions, lessonVotes } };
}

// ---------------------------------------------------------------- accounts

const BAD_EMAIL = "כתובת האימייל אינה תקינה";

async function startSession(userId: string): Promise<void> {
  await createSession(userId);
}

export async function register(input: Extract<ActionInput, { type: "register" }>): Promise<Outcome> {
  const name = clean(input.name, 40);
  const email = clean(input.email, 120).toLowerCase();
  const password = typeof input.password === "string" ? input.password.slice(0, 200) : "";
  const role = ROLES.includes(input.role) ? input.role : "student";
  if (!name) return { error: "נא להזין שם משתמש" };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: BAD_EMAIL };
  if (password.length < 6) return { error: "הסיסמה חייבת להכיל לפחות 6 תווים" };
  // teachers are always moderators, so both need the permission code
  const needsCode = role === "teacher" || !!input.asModerator;
  if (needsCode) {
    if (!clean(input.code, 200)) return { error: "נא להזין קוד הרשאה" };
    if (!isModeratorCode(input.code)) return { error: "קוד ההרשאה שגוי" };
  }

  const taken = await sql`select 1 as x from users where lower(email) = ${email}`;
  if (taken.length > 0) return { error: "כבר קיים חשבון עם האימייל הזה" };

  const id = randomUUID();
  const hash = await hashPassword(password);
  try {
    await sql.transaction([
      sql`insert into users (id, name, email, password_hash, role, is_moderator) values (${id}, ${name}, ${email}, ${hash}, ${role}, ${needsCode})`,
      ...DEFAULT_COMMUNITY_IDS.map(
        (communityId) => sql`
          insert into community_members (community_id, user_id)
          select id, ${id} from communities where id = ${communityId}
          on conflict do nothing
        `,
      ),
    ]);
  } catch (error) {
    // two people registering the same email at the same moment
    if ((error as { code?: string }).code === "23505") return { error: "כבר קיים חשבון עם האימייל הזה" };
    throw error;
  }
  await startSession(id);
  return { user: { id, name, role, isModerator: needsCode } };
}

/** turns an existing student account into a moderator, for good */
export async function upgradeModerator(input: Extract<ActionInput, { type: "upgradeModerator" }>): Promise<Outcome> {
  const email = clean(input.email, 120).toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: BAD_EMAIL };
  if (!clean(input.code, 200)) return { error: "נא להזין קוד הרשאה" };
  if (!isModeratorCode(input.code)) return { error: "קוד ההרשאה שגוי" };
  const [user] = await sql`select role, is_moderator from users where lower(email) = ${email}`;
  if (!user) return { error: "לא נמצא חשבון עם האימייל הזה" };
  if (user.role === "teacher" || user.is_moderator) return { message: "החשבון הזה כבר מודרטור" };
  await sql`update users set is_moderator = true where lower(email) = ${email}`;
  return { message: "החשבון שודרג למודרטור! אפשר להתחבר." };
}

export async function login(input: Extract<ActionInput, { type: "login" }>): Promise<Outcome> {
  const email = clean(input.email, 120).toLowerCase();
  const password = typeof input.password === "string" ? input.password.slice(0, 200) : "";
  const rows = await sql`select id, name, role, is_moderator, password_hash from users where lower(email) = ${email}`;
  const user = rows[0];
  if (!user || !(await verifyPassword(password, user.password_hash as string))) {
    return { error: "האימייל או הסיסמה שגויים" };
  }
  await startSession(user.id as string);
  return { user: toAccount(user) };
}

export async function loginDemo(input: Extract<ActionInput, { type: "loginDemo" }>): Promise<Outcome> {
  await ensureSeeded();
  const id = input.role === "teacher" ? DEMO_TEACHER_ID : DEMO_STUDENT_ID;
  const rows = await sql`select id, name, role, is_moderator from users where id = ${id}`;
  const user = rows[0];
  if (!user) return { error: "חשבון הדמו לא נמצא" };
  await startSession(id);
  return { user: toAccount(user) };
}

export async function logout(): Promise<Outcome> {
  await destroySession();
  return { user: null };
}

// ---------------------------------------------------------------- posts and comments

/** adds the vote, changes it, or removes it when the same arrow is pressed again */
async function toggleVote(table: "post_votes" | "comment_votes", idColumn: "post_id" | "comment_id", id: string, userId: string, dir: unknown) {
  if (dir !== 1 && dir !== -1) return;
  // the table and column names come from the fixed list above, never from user input
  const removed =
    table === "post_votes"
      ? await sql`delete from post_votes where post_id = ${id} and user_id = ${userId} and value = ${dir} returning 1 as x`
      : await sql`delete from comment_votes where comment_id = ${id} and user_id = ${userId} and value = ${dir} returning 1 as x`;
  if (removed.length > 0) return;
  if (idColumn === "post_id") {
    await sql`insert into post_votes (post_id, user_id, value) values (${id}, ${userId}, ${dir}) on conflict (post_id, user_id) do update set value = excluded.value`;
  } else {
    await sql`insert into comment_votes (comment_id, user_id, value) values (${id}, ${userId}, ${dir}) on conflict (comment_id, user_id) do update set value = excluded.value`;
  }
}

export async function votePost(me: Account, input: Extract<ActionInput, { type: "votePost" }>): Promise<Outcome> {
  await toggleVote("post_votes", "post_id", clean(input.postId, 80), me.id, input.dir);
  return {};
}

export async function voteComment(me: Account, input: Extract<ActionInput, { type: "voteComment" }>): Promise<Outcome> {
  await toggleVote("comment_votes", "comment_id", clean(input.commentId, 80), me.id, input.dir);
  return {};
}

export async function addPost(me: Account, input: Extract<ActionInput, { type: "addPost" }>): Promise<Outcome> {
  const kind = KINDS.includes(input.kind) ? input.kind : "discussion";
  const title = clean(input.title, 140);
  const body = clean(input.body, 2000);
  if (!title) return { error: "נא להזין כותרת" };
  if (kind === "update" && me.role !== "teacher") return { error: "רק מורים יכולים לפרסם עדכוני מורה" };

  const options = kind === "poll" ? (input.pollOptions ?? []).map((o) => clean(o, 100)).filter(Boolean).slice(0, 5) : [];
  if (kind === "poll" && options.length < 2) return { error: "סקר צריך לפחות שתי אפשרויות" };

  const communityId = clean(input.communityId, 80) || null;
  const classId = communityId ? null : clean(input.classId, 80) || null;
  if (communityId) {
    const [community] = await sql`select restricted from communities where id = ${communityId}`;
    if (!community) return { error: "הקהילה לא נמצאה" };
    if (community.restricted && me.role !== "teacher") return { error: "בקהילה מבוקרת רק מורים יכולים לפרסם" };
  } else if (classId) {
    const [room] = await sql`select teacher_id from classes where id = ${classId}`;
    if (!room) return { error: "הכיתה לא נמצאה" };
    if (room.teacher_id !== me.id) {
      const [member] = await sql`select 1 as x from class_members where class_id = ${classId} and user_id = ${me.id}`;
      if (!member) return { error: "אינכם חברים בכיתה הזו" };
    }
  } else {
    return { error: "יש לבחור קהילה או כיתה" };
  }

  const id = randomUUID();
  const anonymous = !!input.anonymous && kind !== "update";
  const pinned = kind === "update" && me.role === "teacher";
  await sql.transaction([
    sql`
      insert into posts (id, kind, community_id, class_id, title, body, author_id, author_name, author_role, anonymous, base_score, pinned)
      values (${id}, ${kind}, ${communityId}, ${classId}, ${title}, ${body}, ${me.id}, ${anonymous ? "אנונימי" : me.name}, ${me.role}, ${anonymous}, 1, ${pinned})
    `,
    ...options.map(
      (text, position) =>
        sql`insert into poll_options (id, post_id, text, position) values (${randomUUID()}, ${id}, ${text}, ${position})`,
    ),
  ]);
  return { id };
}

export async function deletePost(me: Account, input: Extract<ActionInput, { type: "deletePost" }>): Promise<Outcome> {
  const postId = clean(input.postId, 80);
  // moderators may remove anyone's post; everyone else only their own
  if (me.isModerator) await sql`delete from posts where id = ${postId}`;
  else await sql`delete from posts where id = ${postId} and author_id = ${me.id}`;
  return {};
}

export async function reportPost(me: Account, input: Extract<ActionInput, { type: "reportPost" }>): Promise<Outcome> {
  if (me.isModerator) return { error: "מודרטורים יכולים למחוק פוסטים ישירות" };
  const postId = clean(input.postId, 80);
  const reason = clean(input.reason, 500);
  if (reason.length < 3) return { error: "נא לפרט את הסיבה לדיווח" };
  const [post] = await sql`select 1 as x from posts where id = ${postId}`;
  if (!post) return { error: "הפוסט לא נמצא" };
  // reporting the same post again updates the reason
  await sql`
    insert into reports (id, post_id, reporter_id, reporter_name, reason)
    values (${randomUUID()}, ${postId}, ${me.id}, ${me.name}, ${reason})
    on conflict (post_id, reporter_id) do update set reason = excluded.reason, created_at = now()
  `;
  return { message: "הדיווח נשלח לצוות המודרטורים" };
}

export async function resolveReport(me: Account, input: Extract<ActionInput, { type: "resolveReport" }>): Promise<Outcome> {
  if (!me.isModerator) return { error: "רק מודרטורים יכולים לטפל בדיווחים" };
  const reportId = clean(input.reportId, 80);
  if (input.accept) {
    // deleting the post also removes every report on it (on delete cascade)
    await sql`delete from posts where id = (select post_id from reports where id = ${reportId})`;
    return { message: "הפוסט נמחק" };
  }
  await sql`delete from reports where id = ${reportId}`;
  return { message: "הדיווח נדחה" };
}

export async function votePoll(me: Account, input: Extract<ActionInput, { type: "votePoll" }>): Promise<Outcome> {
  const postId = clean(input.postId, 80);
  const optionId = clean(input.optionId, 80);
  const [option] = await sql`select 1 as x from poll_options where id = ${optionId} and post_id = ${postId}`;
  if (!option) return { error: "האפשרות לא נמצאה" };
  await sql`
    insert into poll_votes (post_id, user_id, option_id) values (${postId}, ${me.id}, ${optionId})
    on conflict (post_id, user_id) do update set option_id = excluded.option_id
  `;
  return {};
}

export async function addComment(me: Account, input: Extract<ActionInput, { type: "addComment" }>): Promise<Outcome> {
  const postId = clean(input.postId, 80);
  const text = clean(input.text, 1000);
  if (!text) return {};
  const [post] = await sql`select community_id, class_id from posts where id = ${postId}`;
  if (!post) return { error: "הפוסט לא נמצא" };

  if (post.community_id) {
    const [community] = await sql`select restricted from communities where id = ${post.community_id as string}`;
    if (community?.restricted && me.role !== "teacher") {
      const [member] = await sql`select 1 as x from community_members where community_id = ${post.community_id as string} and user_id = ${me.id}`;
      if (!member) return { error: "רק חברים מאושרים בקהילה המבוקרת יכולים להגיב" };
    }
  } else if (post.class_id) {
    const [room] = await sql`select teacher_id from classes where id = ${post.class_id as string}`;
    if (room?.teacher_id !== me.id) {
      const [member] = await sql`select 1 as x from class_members where class_id = ${post.class_id as string} and user_id = ${me.id}`;
      if (!member) return { error: "אינכם חברים בכיתה הזו" };
    }
  }

  const parentId = clean(input.parentId, 80) || null;
  if (parentId) {
    const [parent] = await sql`select 1 as x from comments where id = ${parentId} and post_id = ${postId}`;
    if (!parent) return { error: "התגובה שאליה ענו לא נמצאה" };
  }
  // teachers always reply under their own name so the official badge is meaningful
  const anonymous = !!input.anonymous && me.role === "student";
  await sql`
    insert into comments (id, post_id, parent_id, author_id, author_name, role, anonymous, text)
    values (${randomUUID()}, ${postId}, ${parentId}, ${me.id}, ${anonymous ? "אנונימי" : me.name}, ${me.role}, ${anonymous}, ${text})
  `;
  return {};
}

export async function deleteComment(me: Account, input: Extract<ActionInput, { type: "deleteComment" }>): Promise<Outcome> {
  // replies beneath the comment are removed by the database (on delete cascade)
  const commentId = clean(input.commentId, 80);
  if (me.isModerator) await sql`delete from comments where id = ${commentId}`;
  else await sql`delete from comments where id = ${commentId} and author_id = ${me.id}`;
  return {};
}

export async function toggleMeToo(me: Account, input: Extract<ActionInput, { type: "toggleMeToo" }>): Promise<Outcome> {
  const postId = clean(input.postId, 80);
  const removed = await sql`delete from post_me_too where post_id = ${postId} and user_id = ${me.id} returning 1 as x`;
  if (removed.length === 0) {
    await sql`insert into post_me_too (post_id, user_id) select id, ${me.id} from posts where id = ${postId} on conflict do nothing`;
  }
  return {};
}

// ---------------------------------------------------------------- communities and classes

export async function createCommunity(me: Account, input: Extract<ActionInput, { type: "createCommunity" }>): Promise<Outcome> {
  const name = clean(input.name, 60).replace(/^oz\//i, "").replace(/\s+/g, " ").trim();
  if (name.length < 2) return { error: "שם הקהילה קצר מדי" };
  if (name.length > 30) return { error: "שם הקהילה יכול להכיל עד 30 תווים" };
  const taken = await sql`select 1 as x from communities where name = ${name}`;
  if (taken.length > 0) return { error: "כבר קיימת קהילה בשם הזה" };

  const id = randomUUID();
  const description = clean(input.description, 300) || "קהילה חדשה";
  const category = clean(input.category, 40) || null;
  const restricted = me.role === "teacher" && !!input.restricted;
  try {
    await sql.transaction([
      sql`insert into communities (id, name, description, category, restricted, creator_id) values (${id}, ${name}, ${description}, ${category}, ${restricted}, ${me.id})`,
      sql`insert into community_members (community_id, user_id) values (${id}, ${me.id})`,
    ]);
  } catch (error) {
    if ((error as { code?: string }).code === "23505") return { error: "כבר קיימת קהילה בשם הזה" };
    throw error;
  }
  return { id };
}

export async function toggleMembership(me: Account, input: Extract<ActionInput, { type: "toggleMembership" }>): Promise<Outcome> {
  const communityId = clean(input.communityId, 80);
  const [community] = await sql`select restricted from communities where id = ${communityId}`;
  if (!community) return { error: "הקהילה לא נמצאה" };

  const left = await sql`delete from community_members where community_id = ${communityId} and user_id = ${me.id} returning 1 as x`;
  if (left.length > 0) return {};
  const cancelled = await sql`delete from community_requests where community_id = ${communityId} and user_id = ${me.id} returning 1 as x`;
  if (cancelled.length > 0) return {};
  if (community.restricted && me.role === "student") {
    await sql`insert into community_requests (community_id, user_id, name) values (${communityId}, ${me.id}, ${me.name}) on conflict do nothing`;
  } else {
    await sql`insert into community_members (community_id, user_id) values (${communityId}, ${me.id}) on conflict do nothing`;
  }
  return {};
}

export async function resolveRequest(me: Account, input: Extract<ActionInput, { type: "resolveRequest" }>): Promise<Outcome> {
  const communityId = clean(input.communityId, 80);
  const userId = clean(input.userId, 80);
  const [community] = await sql`select creator_id from communities where id = ${communityId}`;
  if (!community || community.creator_id !== me.id || me.role !== "teacher") {
    return { error: "רק המורה שיצר את הקהילה יכול לאשר בקשות" };
  }
  const removed = await sql`delete from community_requests where community_id = ${communityId} and user_id = ${userId} returning 1 as x`;
  if (removed.length > 0 && input.approve) {
    await sql`insert into community_members (community_id, user_id) values (${communityId}, ${userId}) on conflict do nothing`;
  }
  return {};
}

/** a student asks the class teacher to let them in */
export async function requestClass(me: Account, input: Extract<ActionInput, { type: "requestClass" }>): Promise<Outcome> {
  if (me.role !== "student") return {};
  const classId = clean(input.classId, 80);
  const [room] = await sql`select teacher_id from classes where id = ${classId}`;
  if (!room) return { error: "הכיתה לא נמצאה" };
  if (!room.teacher_id) return { error: "לכיתה הזו אין מורה שיכול לאשר בקשות" };
  const [member] = await sql`select 1 as x from class_members where class_id = ${classId} and user_id = ${me.id}`;
  if (member) return {};
  // asking twice keeps the first request
  await sql`insert into class_requests (class_id, user_id, name) values (${classId}, ${me.id}, ${me.name}) on conflict do nothing`;
  return { message: "הבקשה נשלחה למורה" };
}

async function teachesClass(me: Account, classId: string): Promise<boolean> {
  if (me.role !== "teacher") return false;
  const [room] = await sql`select 1 as x from classes where id = ${classId} and teacher_id = ${me.id}`;
  return !!room;
}

export async function resolveClassRequest(
  me: Account,
  input: Extract<ActionInput, { type: "resolveClassRequest" }>,
): Promise<Outcome> {
  const classId = clean(input.classId, 80);
  const userId = clean(input.userId, 80);
  if (!(await teachesClass(me, classId))) return { error: "רק המורה של הכיתה יכול לאשר בקשות" };
  const removed = await sql`delete from class_requests where class_id = ${classId} and user_id = ${userId} returning 1 as x`;
  if (removed.length === 0) return {};
  const approve = !!input.approve;
  await sql.transaction([
    ...(approve
      ? [sql`insert into class_members (class_id, user_id) values (${classId}, ${userId}) on conflict do nothing`]
      : []),
    // the student is told about the answer in their notifications
    sql`insert into class_decisions (id, class_id, user_id, approved) values (${randomUUID()}, ${classId}, ${userId}, ${approve})`,
  ]);
  return {};
}

export async function removeFromClass(me: Account, input: Extract<ActionInput, { type: "removeFromClass" }>): Promise<Outcome> {
  const classId = clean(input.classId, 80);
  const userId = clean(input.userId, 80);
  if (!(await teachesClass(me, classId))) return { error: "רק המורה של הכיתה יכול להסיר תלמידים" };
  await sql.transaction([
    sql`delete from class_members where class_id = ${classId} and user_id = ${userId}`,
    sql`delete from lesson_votes where class_id = ${classId} and user_id = ${userId}`,
  ]);
  return { message: "התלמיד הוסר מהכיתה" };
}

export async function createClass(me: Account, input: Extract<ActionInput, { type: "createClass" }>): Promise<Outcome> {
  if (me.role !== "teacher") return { error: "רק מורים יכולים ליצור כיתה" };
  const name = clean(input.name, 40);
  if (!name) return { error: "נא להזין שם לכיתה" };
  const id = randomUUID();
  await sql`insert into classes (id, name, teacher_name, teacher_id) values (${id}, ${name}, ${me.name}, ${me.id})`;
  return { id };
}

export async function voteLesson(me: Account, input: Extract<ActionInput, { type: "voteLesson" }>): Promise<Outcome> {
  const classId = clean(input.classId, 80);
  if (me.role !== "student" || !LESSON.includes(input.choice)) return {};
  const [member] = await sql`select 1 as x from class_members where class_id = ${classId} and user_id = ${me.id}`;
  if (!member) return { error: "אינכם חברים בכיתה הזו" };
  await sql`
    insert into lesson_votes (class_id, user_id, choice) values (${classId}, ${me.id}, ${input.choice})
    on conflict (class_id, user_id) do update set choice = excluded.choice
  `;
  return {};
}
