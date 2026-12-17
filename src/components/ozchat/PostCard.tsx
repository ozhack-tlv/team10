"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowBigDown,
  ArrowBigUp,
  BadgeCheck,
  BarChart3,
  ChevronDown,
  Eye,
  EyeOff,
  Flag,
  GraduationCap,
  HandHelping,
  Lightbulb,
  Lock,
  MessageSquare,
  Pin,
  Reply,
  Send,
} from "lucide-react";
import type { Comment, Post } from "@/lib/ozchat/types";
import { canDelete, canViewCommunity, commentScore, pollCount, postScore, useOzChat } from "./store";
import { useNav } from "./nav";
import { AnonBadge, Avatar, Badge, Card, DeleteButton, Modal, Pill, RoleBadge, TeacherReplyBadge, gradientFor, timeAgo } from "./ui";

function commentsLabel(count: number): string {
  return count === 1 ? "תגובה אחת" : `${count} תגובות`;
}

export function isAnswered(post: Post): boolean {
  return post.comments.some((c) => c.role === "teacher");
}

/** clickable "Oz/community" or class chip (with the community's own color) that opens it */
export function DestinationPill({ communityId, classId }: { communityId?: string; classId?: string }) {
  const { state } = useOzChat();
  const { goCommunity, goClass } = useNav();
  const chip =
    "inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700 transition hover:bg-slate-200";
  if (communityId) {
    const community = state.communities.find((c) => c.id === communityId);
    if (!community) return <Pill tone="slate">קהילה שנמחקה</Pill>;
    const [from, to] = gradientFor(community.name);
    return (
      <button type="button" onClick={() => goCommunity(community.id)} title="מעבר לקהילה" className={chip}>
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundImage: `linear-gradient(135deg, ${from}, ${to})` }} />
        {community.restricted && <Lock size={11} />}
        <bdi>Oz/{community.name}</bdi>
      </button>
    );
  }
  const room = state.classes.find((k) => k.id === classId);
  if (!room) return <Pill tone="slate">כיתה שנמחקה</Pill>;
  return (
    <button type="button" onClick={() => goClass(room.id)} title="מעבר לכיתה" className={chip}>
      <GraduationCap size={12} className="text-brand" /> כיתה · {room.name}
    </button>
  );
}

function PollBlock({ post }: { post: Post }) {
  const { me, votePoll } = useOzChat();
  const [showResults, setShowResults] = useState(false);
  const poll = post.poll;
  if (!poll) return null;

  const myChoice = me ? poll.votedBy[me.id] : undefined;
  const resultsVisible = showResults || !!myChoice;
  const counts = poll.options.map((o) => pollCount(poll, o.id));
  const total = counts.reduce((a, b) => a + b, 0);
  const max = Math.max(...counts);

  return (
    <div className="mt-3 flex flex-col gap-2">
      {poll.options.map((option, i) => {
        const pct = total ? Math.round((counts[i] / total) * 100) : 0;
        const mine = myChoice === option.id;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => votePoll(post.id, option.id)}
            className={`relative overflow-hidden rounded-lg border px-3 py-2.5 text-start transition ${
              mine ? "border-brand" : "border-slate-200 hover:border-brand/50"
            }`}
          >
            {resultsVisible && (
              <span
                className={`absolute inset-y-0 start-0 transition-all duration-500 ${
                  counts[i] === max ? "bg-brand/20" : "bg-slate-100"
                }`}
                style={{ width: `${pct}%` }}
              />
            )}
            <span className="relative flex items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-2 font-medium text-slate-800">
                {mine && <BadgeCheck size={16} className="text-brand" />}
                {option.text}
              </span>
              {resultsVisible && <span className="shrink-0 font-semibold text-slate-600">{pct}%</span>}
            </span>
          </button>
        );
      })}
      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
        {!myChoice && (
          <button
            type="button"
            onClick={() => setShowResults((v) => !v)}
            aria-pressed={showResults}
            className="flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1 font-semibold text-slate-600 transition hover:border-brand/50 hover:text-brand"
          >
            {showResults ? <EyeOff size={13} /> : <Eye size={13} />}
            {showResults ? "הסתר תוצאות" : "צפה בתוצאות"}
          </button>
        )}
        <span>
          {total} הצבעות
          {myChoice ? " · אפשר לשנות את ההצבעה בלחיצה על אפשרות אחרת" : " · לחצו על אפשרות כדי להצביע"}
        </span>
      </div>
    </div>
  );
}

function CommentNode({
  post,
  comment,
  byParent,
  depth,
  highlightId,
  canComment,
}: {
  post: Post;
  comment: Comment;
  byParent: Map<string | null, Comment[]>;
  depth: number;
  highlightId?: string | null;
  canComment: boolean;
}) {
  const { me, voteComment, addComment, deleteComment } = useOzChat();
  const [replying, setReplying] = useState(false);
  const [text, setText] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const ref = useRef<HTMLLIElement>(null);

  const highlighted = highlightId === comment.id;
  useEffect(() => {
    if (highlighted) ref.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [highlighted]);

  const teacher = comment.role === "teacher";
  const score = commentScore(comment);
  const myVote = me ? comment.votes[me.id] : undefined;
  const replies = byParent.get(comment.id) ?? [];
  const removable = canDelete(me, comment.authorId);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    addComment(post.id, text, anonymous, comment.id);
    setText("");
    setReplying(false);
  }

  return (
    <li ref={ref} className="flex flex-col gap-2">
      <div
        className={`flex gap-2.5 rounded-2xl p-3 transition-shadow ${
          teacher ? "border border-brand/30 bg-brand/5" : "bg-slate-50"
        } ${highlighted ? "ring-2 ring-accent" : ""}`}
      >
        <Avatar name={comment.authorName} anonymous={comment.anonymous} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-bold text-slate-900">{comment.authorName}</span>
            {teacher ? <TeacherReplyBadge /> : comment.anonymous ? null : <RoleBadge role={comment.role} />}
            <span className="text-xs text-slate-400">{timeAgo(comment.createdAt)}</span>
          </div>
          <p className={`mt-1 text-sm leading-relaxed ${teacher ? "text-slate-900" : "text-slate-700"}`}>
            {comment.text}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1 text-xs">
            <button
              type="button"
              aria-label="הצבעה בעד התגובה"
              onClick={() => voteComment(post.id, comment.id, 1)}
              className={`oz-pop rounded p-0.5 transition hover:bg-accent/15 ${myVote === 1 ? "text-accent" : "text-slate-400"}`}
            >
              <ArrowBigUp size={20} fill={myVote === 1 ? "currentColor" : "none"} />
            </button>
            <span
              className={`min-w-5 text-center font-bold ${
                myVote === 1 ? "text-accent" : myVote === -1 ? "text-brand" : "text-slate-600"
              }`}
            >
              {score}
            </span>
            <button
              type="button"
              aria-label="הצבעה נגד התגובה"
              onClick={() => voteComment(post.id, comment.id, -1)}
              className={`rounded p-0.5 transition hover:bg-brand/10 ${myVote === -1 ? "text-brand" : "text-slate-400"}`}
            >
              <ArrowBigDown size={20} fill={myVote === -1 ? "currentColor" : "none"} />
            </button>
            {canComment && (
              <button
                type="button"
                onClick={() => setReplying((v) => !v)}
                className="ms-2 flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold text-slate-500 transition hover:bg-slate-200"
              >
                <Reply size={14} /> הגב
              </button>
            )}
            {replies.length > 0 && (
              <button
                type="button"
                onClick={() => setCollapsed((v) => !v)}
                aria-expanded={!collapsed}
                className="flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold text-slate-500 transition hover:bg-slate-200"
              >
                <ChevronDown size={14} className={`transition-transform ${collapsed ? "-rotate-90" : ""}`} />
                {collapsed ? `הצג ${replies.length} תשובות` : "הסתר תשובות"}
              </button>
            )}
            {removable && (
              <span className="ms-auto">
                <DeleteButton label="מחיקת התגובה" onConfirm={() => deleteComment(post.id, comment.id)} />
              </span>
            )}
          </div>

          {replying && (
            <form onSubmit={submit} className="mt-2 flex flex-col gap-2">
              <div className="flex gap-2">
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={`תגובה ל${comment.authorName}...`}
                  autoFocus
                  className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-surface px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
                <button
                  type="submit"
                  disabled={!text.trim()}
                  className="flex items-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-on-brand transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Send size={14} className="-scale-x-100" /> שליחה
                </button>
              </div>
              {me?.role === "student" && (
                <label className="flex w-fit cursor-pointer items-center gap-2 text-xs text-slate-500">
                  <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="accent-brand" />
                  להגיב באופן אנונימי
                </label>
              )}
            </form>
          )}
        </div>
      </div>

      {replies.length > 0 && !collapsed && (
        <ul className={`flex flex-col gap-2 border-s-2 border-slate-200 ps-3 ${depth < 4 ? "ms-5" : "ms-1"}`}>
          {replies.map((reply) => (
            <CommentNode
              key={reply.id}
              post={post}
              comment={reply}
              byParent={byParent}
              depth={depth + 1}
              highlightId={highlightId}
              canComment={canComment}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export function CommentThread({
  post,
  highlightCommentId,
  highlightTeacherForm = false,
}: {
  post: Post;
  highlightCommentId?: string | null;
  highlightTeacherForm?: boolean;
}) {
  const { state, me, addComment } = useOzChat();
  const [text, setText] = useState("");
  const [anonymous, setAnonymous] = useState(false);

  const community = post.communityId ? state.communities.find((c) => c.id === post.communityId) : undefined;
  const canComment = !community || canViewCommunity(community, me);
  const isTeacher = me?.role === "teacher";

  const byParent = new Map<string | null, Comment[]>();
  for (const c of post.comments) {
    const list = byParent.get(c.parentId) ?? [];
    list.push(c);
    byParent.set(c.parentId, list);
  }
  const roots = byParent.get(null) ?? [];

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    addComment(post.id, text, anonymous);
    setText("");
  }

  return (
    <div className="oz-fade-in mt-4 border-t border-slate-100 pt-4">
      {roots.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {roots.map((c) => (
            <CommentNode
              key={c.id}
              post={post}
              comment={c}
              byParent={byParent}
              depth={0}
              highlightId={highlightCommentId}
              canComment={canComment}
            />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-400">עדיין אין תגובות. אפשר להיות הראשונים.</p>
      )}

      {canComment ? (
        <form onSubmit={submit} className="mt-3 flex flex-col gap-2">
          <div className="flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={isTeacher ? "כתבו תגובת מורה רשמית..." : "הוסיפו תגובה..."}
              className={`min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 ${
                isTeacher && highlightTeacherForm ? "border-brand/50 bg-brand/5" : "border-slate-200"
              }`}
            />
            <button
              type="submit"
              disabled={!text.trim()}
              className="flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-on-brand transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send size={14} className="-scale-x-100" />
              {isTeacher ? "השב כמורה" : "שליחה"}
            </button>
          </div>
          {!isTeacher && (
            <label className="flex w-fit cursor-pointer items-center gap-2 text-xs text-slate-500">
              <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="accent-brand" />
              להגיב באופן אנונימי
            </label>
          )}
        </form>
      ) : (
        <p className="mt-3 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-500">
          <Lock size={14} /> רק חברים מאושרים בקהילה המבוקרת יכולים להגיב.
        </p>
      )}
    </div>
  );
}

/** flag button: a student explains why a post should be removed, and the moderators get a report */
function ReportButton({ post }: { post: Post }) {
  const { reportPost } = useOzChat();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (reason.trim().length < 3) {
      setError("נא לפרט את הסיבה לדיווח");
      return;
    }
    setBusy(true);
    const failed = await reportPost(post.id, reason);
    setBusy(false);
    if (failed) {
      setError(failed);
      return;
    }
    setOpen(false);
    setReason("");
    setError(null);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="דווח על הפוסט"
        className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-slate-400 transition hover:bg-accent/15 hover:text-accent-ink"
      >
        <Flag size={13} /> דווח
      </button>
      {open && (
        <Modal title="דיווח על פוסט" icon={<Flag size={18} />} onClose={() => setOpen(false)}>
          <p className="mb-3 rounded-lg bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">{post.title}</p>
          <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-bold text-slate-800">פירוט הסיבה לדיווח</span>
              <textarea
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  setError(null);
                }}
                rows={4}
                maxLength={500}
                autoFocus
                required
                placeholder="למה לדעתך צריך להסיר את הפוסט הזה?"
                className="w-full resize-none rounded-xl border-2 border-slate-300 bg-surface px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-500 focus:border-brand focus:ring-4 focus:ring-brand/20"
              />
            </label>
            {error && (
              <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
                {error}
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={busy}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand py-2.5 font-bold text-on-brand transition hover:bg-brand-dark disabled:opacity-60"
              >
                <Flag size={15} /> {busy ? "שולח..." : "שליחת דיווח"}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex-1 rounded-xl border-2 border-slate-300 py-2.5 font-bold text-slate-700 transition hover:bg-slate-100"
              >
                ביטול
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

export function PostCard({
  post,
  defaultOpen = false,
  highlightCommentId,
}: {
  post: Post;
  defaultOpen?: boolean;
  highlightCommentId?: string | null;
}) {
  const { me, votePost, toggleMeToo, deletePost } = useOzChat();
  const [open, setOpen] = useState(defaultOpen);
  const [expanded, setExpanded] = useState(defaultOpen);
  // class questions use "me too" instead of up/down arrows
  const classStyle = !!post.classId;
  const score = postScore(post);
  const myVote = me ? post.votes[me.id] : undefined;
  const answered = isAnswered(post);
  const iHaveIt = me ? post.meToo.includes(me.id) : false;
  const mine = !!me && post.authorId === me.id;
  const removable = canDelete(me, post.authorId);
  // regular students report posts instead of deleting them
  const canReport = !!me && !me.isModerator && !mine;

  const edge =
    post.pinned || post.kind === "update"
      ? "border-s-gold"
      : post.kind === "idea"
        ? "border-s-accent"
        : post.kind === "poll"
          ? "border-s-violet"
          : post.kind === "question" && answered
            ? "border-s-ok"
            : post.anonymous
              ? "border-s-anon"
              : "";
  const longBody = post.body.length > 180;

  // one status sticker at most, so the card stays calm
  const sticker = post.pinned ? (
    <Badge tone="gold">
      <Pin size={12} /> מוצמד
    </Badge>
  ) : post.kind === "update" ? (
    <Badge tone="gold">עדכון מורה</Badge>
  ) : post.kind === "question" && answered ? (
    <Badge tone="ok">
      <BadgeCheck size={12} /> נענתה
    </Badge>
  ) : post.kind === "idea" ? (
    <Badge tone="accent">
      <Lightbulb size={12} /> רעיון
    </Badge>
  ) : post.kind === "poll" ? (
    <Badge tone="violet">
      <BarChart3 size={12} /> סקר
    </Badge>
  ) : null;

  return (
    <Card className={`flex gap-3 p-4 hover:shadow-card-hover sm:p-5 ${edge ? `border-s-4 ${edge}` : ""}`}>
      {!classStyle && (
        <div className="flex w-11 shrink-0 flex-col items-center gap-0.5 self-start rounded-2xl bg-slate-50 py-1.5">
          <button
            type="button"
            aria-label="הצבעה בעד"
            onClick={() => votePost(post.id, 1)}
            className={`oz-pop rounded-lg p-0.5 transition hover:bg-accent/15 ${myVote === 1 ? "text-accent" : "text-slate-400"}`}
          >
            <ArrowBigUp size={26} fill={myVote === 1 ? "currentColor" : "none"} />
          </button>
          <span
            className={`text-sm font-extrabold tabular-nums ${
              myVote === 1 ? "text-accent" : myVote === -1 ? "text-brand" : "text-slate-700"
            }`}
          >
            {score}
          </span>
          <button
            type="button"
            aria-label="הצבעה נגד"
            onClick={() => votePost(post.id, -1)}
            className={`oz-pop rounded-lg p-0.5 transition hover:bg-brand/10 ${myVote === -1 ? "text-brand" : "text-slate-400"}`}
          >
            <ArrowBigDown size={26} fill={myVote === -1 ? "currentColor" : "none"} />
          </button>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
          <Avatar name={post.authorName} anonymous={post.anonymous} size="md" />
          <div className="min-w-0 flex-1 basis-40">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
              {post.anonymous ? (
                <AnonBadge />
              ) : (
                <>
                  <span className="font-bold text-slate-900">{post.authorName}</span>
                  <RoleBadge role={post.authorRole} />
                </>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <DestinationPill communityId={post.communityId} classId={post.classId} />
              <span>· {timeAgo(post.createdAt)}</span>
            </div>
          </div>
          {sticker && <span className="ms-auto shrink-0">{sticker}</span>}
        </div>

        <h3 className="mt-3 text-lg font-bold leading-snug text-slate-900">{post.title}</h3>
        {post.body && (
          <>
            <p className={`mt-1.5 text-[15px] leading-relaxed text-slate-600 ${longBody && !expanded ? "line-clamp-3" : ""}`}>
              {post.body}
            </p>
            {longBody && (
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="mt-1 text-sm font-bold text-brand hover:underline"
              >
                {expanded ? "פחות" : "עוד"}
              </button>
            )}
          </>
        )}

        <PollBlock post={post} />

        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-bold transition ${
              open ? "bg-brand/10 text-brand" : "bg-slate-50 text-slate-600 hover:bg-slate-100"
            }`}
          >
            <MessageSquare size={16} />
            {commentsLabel(post.comments.length)}
          </button>
          {classStyle && (
            <button
              type="button"
              onClick={() => toggleMeToo(post.id)}
              className={`oz-pop flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition ${
                iHaveIt
                  ? "border-accent bg-accent/15 text-accent-ink"
                  : "border-slate-200 text-slate-600 hover:border-accent hover:text-accent-ink"
              }`}
            >
              <HandHelping size={16} />
              גם לי יש את השאלה הזו
              <span className="rounded-full bg-surface px-1.5 text-xs">{post.meToo.length}</span>
            </button>
          )}
          {(removable || canReport) && (
            <span className="ms-auto flex items-center">
              {canReport && <ReportButton post={post} />}
              {removable && <DeleteButton label="מחיקת הפוסט" onConfirm={() => deletePost(post.id)} />}
            </span>
          )}
        </div>

        {open && <CommentThread post={post} highlightCommentId={highlightCommentId} highlightTeacherForm={classStyle} />}
      </div>
    </Card>
  );
}
