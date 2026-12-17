"use client";

import { useState, type FormEvent } from "react";
import { ArrowBigDown, ArrowBigUp, BadgeCheck, HandHelping, MessageSquare, Pin, Send } from "lucide-react";
import type { Comment, Post } from "@/lib/ozchat/types";
import { pollCount, postScore, useOzChat } from "./store";
import { AnonBadge, Avatar, Card, Pill, RoleBadge, TeacherReplyBadge, timeAgo } from "./ui";

const KIND_LABEL: Record<Post["kind"], string | null> = {
  idea: "רעיון",
  discussion: null,
  poll: "סקר",
  update: "עדכון מורה",
  question: null,
};

function commentsLabel(count: number): string {
  return count === 1 ? "תגובה אחת" : `${count} תגובות`;
}

export function isAnswered(post: Post): boolean {
  return post.comments.some((c) => c.role === "teacher");
}

function PollBlock({ post }: { post: Post }) {
  const { me, votePoll } = useOzChat();
  const poll = post.poll;
  if (!poll) return null;
  const counts = poll.options.map((o) => pollCount(poll, o.id));
  const total = counts.reduce((a, b) => a + b, 0) || 1;
  const myChoice = me ? poll.votedBy[me.id] : undefined;
  const max = Math.max(...counts);

  return (
    <div className="mt-3 flex flex-col gap-2">
      {poll.options.map((option, i) => {
        const pct = Math.round((counts[i] / total) * 100);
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
            <span
              className={`absolute inset-y-0 start-0 transition-all duration-500 ${
                counts[i] === max ? "bg-brand/20" : "bg-slate-100"
              }`}
              style={{ width: `${pct}%` }}
            />
            <span className="relative flex items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-2 font-medium text-slate-800">
                {mine && <BadgeCheck size={16} className="text-brand" />}
                {option.text}
              </span>
              <span className="shrink-0 font-semibold text-slate-600">{pct}%</span>
            </span>
          </button>
        );
      })}
      <p className="text-xs text-slate-500">
        {Object.keys(poll.votedBy).length + poll.options.reduce((a, o) => a + o.votes, 0)} הצבעות
        {myChoice ? " · אפשר לשנות את ההצבעה בלחיצה על אפשרות אחרת" : " · לחצו על אפשרות כדי להצביע"}
      </p>
    </div>
  );
}

function CommentItem({ comment }: { comment: Comment }) {
  const teacher = comment.role === "teacher";
  return (
    <li
      className={`flex gap-2.5 rounded-lg p-3 ${
        teacher ? "border border-brand/30 bg-brand/5" : "bg-slate-50"
      }`}
    >
      <Avatar name={comment.authorName} anonymous={comment.anonymous} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold text-slate-800">{comment.authorName}</span>
          {teacher ? <TeacherReplyBadge /> : comment.anonymous ? null : <RoleBadge role={comment.role} />}
          <span className="text-xs text-slate-400">{timeAgo(comment.createdAt)}</span>
        </div>
        <p className={`mt-1 text-sm leading-relaxed ${teacher ? "text-slate-900" : "text-slate-700"}`}>
          {comment.text}
        </p>
      </div>
    </li>
  );
}

export function CommentThread({ post, highlightTeacherForm = false }: { post: Post; highlightTeacherForm?: boolean }) {
  const { me, addComment } = useOzChat();
  const [text, setText] = useState("");
  const [anonymous, setAnonymous] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    addComment(post.id, text, anonymous);
    setText("");
  }

  const isTeacher = me?.role === "teacher";

  return (
    <div className="mt-4 border-t border-slate-100 pt-4">
      {post.comments.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {post.comments.map((c) => (
            <CommentItem key={c.id} comment={c} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-400">עדיין אין תגובות. אפשר להיות הראשונים.</p>
      )}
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
            className="flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send size={14} className="-scale-x-100" />
            {isTeacher ? "השב כמורה" : "שליחה"}
          </button>
        </div>
        {!isTeacher && (
          <label className="flex w-fit cursor-pointer items-center gap-2 text-xs text-slate-500">
            <input
              type="checkbox"
              checked={anonymous}
              onChange={(e) => setAnonymous(e.target.checked)}
              className="accent-brand"
            />
            להגיב באופן אנונימי
          </label>
        )}
      </form>
    </div>
  );
}

export function PostCard({ post, variant = "feed" }: { post: Post; variant?: "feed" | "forum" }) {
  const { me, votePost, toggleMeToo } = useOzChat();
  const [open, setOpen] = useState(false);
  const forum = variant === "forum";
  const score = postScore(post);
  const myVote = me ? post.votes[me.id] : undefined;
  const answered = isAnswered(post);
  const iHaveIt = me ? post.meToo.includes(me.id) : false;
  const kindLabel = KIND_LABEL[post.kind];
  const showThread = forum || open;

  return (
    <Card className={`flex gap-3 p-4 ${post.pinned ? "border-brand/40 ring-1 ring-brand/20" : ""}`}>
      {!forum && (
        <div className="flex w-10 shrink-0 flex-col items-center gap-0.5">
          <button
            type="button"
            aria-label="הצבעה בעד"
            onClick={() => votePost(post.id, 1)}
            className={`rounded p-0.5 transition hover:bg-accent/15 ${myVote === 1 ? "text-accent" : "text-slate-400"}`}
          >
            <ArrowBigUp size={26} fill={myVote === 1 ? "currentColor" : "none"} />
          </button>
          <span
            className={`text-sm font-bold ${
              myVote === 1 ? "text-accent" : myVote === -1 ? "text-brand" : "text-slate-700"
            }`}
          >
            {score}
          </span>
          <button
            type="button"
            aria-label="הצבעה נגד"
            onClick={() => votePost(post.id, -1)}
            className={`rounded p-0.5 transition hover:bg-brand/10 ${myVote === -1 ? "text-brand" : "text-slate-400"}`}
          >
            <ArrowBigDown size={26} fill={myVote === -1 ? "currentColor" : "none"} />
          </button>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {post.pinned && (
            <Pill tone="accent">
              <Pin size={12} /> מוצמד
            </Pill>
          )}
          {!forum && <Pill>r/{post.community}</Pill>}
          {kindLabel && <Pill tone="slate">{kindLabel}</Pill>}
          {post.category && !forum && <Pill tone="slate">{post.category}</Pill>}
          {(post.kind === "question" || forum) && answered && (
            <Pill tone="ok">
              <BadgeCheck size={12} /> נענתה
            </Pill>
          )}
          <span className="flex items-center gap-1.5 text-slate-500">
            {post.anonymous ? (
              <AnonBadge />
            ) : (
              <>
                <span className="font-semibold text-slate-700">{post.authorName}</span>
                <RoleBadge role={post.authorRole} />
              </>
            )}
            <span className="text-xs text-slate-400">· {timeAgo(post.createdAt)}</span>
          </span>
        </div>

        <h3 className="mt-2 text-lg font-bold leading-snug text-slate-900">{post.title}</h3>
        {post.body && <p className="mt-1 text-sm leading-relaxed text-slate-600">{post.body}</p>}

        <PollBlock post={post} />

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {forum ? (
            <button
              type="button"
              onClick={() => toggleMeToo(post.id)}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition ${
                iHaveIt
                  ? "border-accent bg-accent/15 text-amber-700"
                  : "border-slate-200 text-slate-600 hover:border-accent hover:text-amber-700"
              }`}
            >
              <HandHelping size={16} />
              גם לי יש את השאלה הזו
              <span className="rounded-full bg-white px-1.5 text-xs">{post.meToo.length}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              <MessageSquare size={16} />
              {commentsLabel(post.comments.length)}
            </button>
          )}
          {forum && (
            <span className="flex items-center gap-1.5 text-sm text-slate-500">
              <MessageSquare size={16} />
              {commentsLabel(post.comments.length)}
            </span>
          )}
        </div>

        {showThread && <CommentThread post={post} highlightTeacherForm={forum} />}
      </div>
    </Card>
  );
}
