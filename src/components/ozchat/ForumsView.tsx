"use client";

import { useState, type FormEvent } from "react";
import { BadgeCheck, EyeOff, Inbox } from "lucide-react";
import { FORUMS, LESSON_CHOICES } from "@/lib/ozchat/data";
import type { Forum, LessonChoice } from "@/lib/ozchat/types";
import { useOzChat } from "./store";
import { PostCard, isAnswered } from "./PostCard";
import { EmptyState, matchesSearch } from "./HomeView";
import { Card } from "./ui";

function lessonCounts(forum: Forum, votes: Record<string, LessonChoice> | undefined): Record<LessonChoice, number> {
  const counts = { ...forum.lessonBase };
  for (const choice of Object.values(votes ?? {})) counts[choice] += 1;
  return counts;
}

function LessonTracker({ forum }: { forum: Forum }) {
  const { state, me, voteLesson } = useOzChat();
  const votes = state.lessonVotes[forum.id];
  const counts = lessonCounts(forum, votes);
  const total = counts.got + counts.confused + counts.help;
  const mine = me ? votes?.[me.id] : undefined;
  const isTeacher = me?.role === "teacher";
  const needHelp = Math.round(((counts.confused + counts.help) / total) * 100);

  const barColor: Record<LessonChoice, string> = {
    got: "bg-ok",
    confused: "bg-accent",
    help: "bg-red-400",
  };

  return (
    <Card className="p-4">
      <h3 className="font-bold text-slate-900">איך הבנת את השיעור היום?</h3>
      <p className="mb-3 text-xs text-slate-500">
        {isTeacher ? "כך התלמידים מדווחים על ההבנה בשיעור, בזמן אמת" : "התשובה שלך עוזרת למורה להתאים את ההסבר"}
      </p>
      <div className="flex flex-col gap-2">
        {LESSON_CHOICES.map(({ id, label }) => {
          const pct = Math.round((counts[id] / total) * 100);
          return (
            <button
              key={id}
              type="button"
              disabled={isTeacher}
              onClick={() => voteLesson(forum.id, id)}
              aria-pressed={mine === id}
              className={`relative overflow-hidden rounded-lg border px-3 py-2.5 text-start transition disabled:cursor-default ${
                mine === id ? "border-brand" : "border-slate-200 enabled:hover:border-brand/50"
              }`}
            >
              <span
                className={`absolute inset-y-0 start-0 opacity-25 transition-all duration-500 ${barColor[id]}`}
                style={{ width: `${pct}%` }}
              />
              <span className="relative flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 font-medium text-slate-800">
                  {mine === id && <BadgeCheck size={16} className="text-brand" />}
                  {label}
                </span>
                <span className="font-semibold text-slate-600">
                  {pct}%{isTeacher && <span className="ms-2 text-xs font-normal text-slate-400">({counts[id]})</span>}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-slate-500">
        {total} תלמידים ענו
        {isTeacher && ` · ${needHelp}% מסמנים בלבול או צורך בעזרה`}
      </p>
    </Card>
  );
}

function AskBox({ forum }: { forum: Forum }) {
  const { addPost } = useOzChat();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [useName, setUseName] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    addPost({
      kind: "question",
      community: "שאלות",
      forumId: forum.id,
      title,
      body,
      anonymous: !useName,
    });
    setTitle("");
    setBody("");
  }

  return (
    <Card className="border-brand/30 bg-brand/5 p-4">
      <form onSubmit={submit} className="flex flex-col gap-3">
        <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <EyeOff size={18} className="text-brand" /> שאל שאלה באופן אנונימי
        </h3>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={`מה לא ברור ב${forum.name}?`}
          maxLength={160}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="פרטים נוספים (לא חובה)"
          rows={2}
          className="resize-none rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={useName} onChange={(e) => setUseName(e.target.checked)} className="accent-brand" />
            לפרסם בשמי במקום אנונימית
          </label>
          <button
            type="submit"
            disabled={!title.trim()}
            className="rounded-lg bg-brand px-5 py-2.5 font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-40"
          >
            {useName ? "שליחת השאלה" : "שליחה באופן אנונימי"}
          </button>
        </div>
      </form>
    </Card>
  );
}

export function ForumsView({ search }: { search: string }) {
  const { state, me } = useOzChat();
  const [forumId, setForumId] = useState(FORUMS[0].id);
  const [onlyUnanswered, setOnlyUnanswered] = useState(false);

  const forum = FORUMS.find((f) => f.id === forumId) ?? FORUMS[0];
  const isTeacher = me?.role === "teacher";

  const forumPosts = state.posts.filter((p) => p.forumId === forum.id);
  const unansweredAnonymous = forumPosts.filter((p) => p.anonymous && !isAnswered(p));

  const visible = forumPosts
    .filter((p) => !(isTeacher && onlyUnanswered) || (p.anonymous && !isAnswered(p)))
    .filter((p) => matchesSearch(p, search))
    .sort((a, b) => b.meToo.length - a.meToo.length || b.createdAt - a.createdAt);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {FORUMS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setForumId(f.id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              f.id === forum.id ? "bg-brand text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-brand/40"
            }`}
          >
            {f.name}
          </button>
        ))}
      </div>
      <p className="text-sm text-slate-500">
        פורום {forum.name} · המורה: {forum.teacher}
      </p>

      <LessonTracker forum={forum} />
      {!isTeacher && <AskBox forum={forum} />}

      {isTeacher && (
        <button
          type="button"
          onClick={() => setOnlyUnanswered((v) => !v)}
          aria-pressed={onlyUnanswered}
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-start font-semibold transition ${
            onlyUnanswered ? "border-brand bg-brand/10 text-brand" : "border-slate-200 bg-white text-slate-700"
          }`}
        >
          <span className="flex items-center gap-2">
            <Inbox size={18} /> הצג רק שאלות אנונימיות ללא מענה
          </span>
          <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-white">
            {unansweredAnonymous.length}
          </span>
        </button>
      )}

      {visible.length === 0 ? (
        <EmptyState>
          {isTeacher && onlyUnanswered ? "כל השאלות האנונימיות נענו. כל הכבוד!" : "עדיין אין שאלות בפורום הזה."}
        </EmptyState>
      ) : (
        visible.map((p) => <PostCard key={p.id} post={p} variant="forum" />)
      )}
    </div>
  );
}
