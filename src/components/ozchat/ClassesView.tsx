"use client";

import { useState, type FormEvent } from "react";
import { BadgeCheck, EyeOff, Inbox, Pencil, Plus } from "lucide-react";
import { LESSON_CHOICES } from "@/lib/ozchat/data";
import type { ClassRoom, LessonChoice } from "@/lib/ozchat/types";
import { myClasses, useOzChat } from "./store";
import { PostCard, isAnswered } from "./PostCard";
import { Card, EmptyState, Select, matchesSearch } from "./ui";
import type { ComposerRequest } from "./OzChatApp";

function lessonCounts(room: ClassRoom, votes: Record<string, LessonChoice> | undefined): Record<LessonChoice, number> {
  const counts = { ...room.lessonBase };
  for (const choice of Object.values(votes ?? {})) counts[choice] += 1;
  return counts;
}

function LessonTracker({ room }: { room: ClassRoom }) {
  const { state, me, voteLesson } = useOzChat();
  const votes = state.lessonVotes[room.id];
  const counts = lessonCounts(room, votes);
  const total = counts.got + counts.confused + counts.help;
  const mine = me ? votes?.[me.id] : undefined;
  const isTeacher = me?.role === "teacher";
  const needHelp = total ? Math.round(((counts.confused + counts.help) / total) * 100) : 0;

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
          const pct = total ? Math.round((counts[id] / total) * 100) : 0;
          return (
            <button
              key={id}
              type="button"
              disabled={isTeacher}
              onClick={() => voteLesson(room.id, id)}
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
        {isTeacher && total > 0 && ` · ${needHelp}% מסמנים בלבול או צורך בעזרה`}
      </p>
    </Card>
  );
}

function AskBox({ room }: { room: ClassRoom }) {
  const { addPost } = useOzChat();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [useName, setUseName] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    addPost({ kind: "question", classId: room.id, title, body, anonymous: !useName });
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
          placeholder={`מה לא ברור ב${room.name}?`}
          maxLength={160}
          className="rounded-lg border border-slate-200 bg-surface px-3 py-2.5 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="פרטים נוספים (לא חובה)"
          rows={2}
          className="resize-none rounded-lg border border-slate-200 bg-surface px-3 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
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

/** students can join an existing class, teachers can open a class they lead */
function ClassManager({ onOpen }: { onOpen: (classId: string) => void }) {
  const { state, me, joinClass, createClass } = useOzChat();
  const [name, setName] = useState("");

  if (me?.role === "teacher") {
    return (
      <Card className="p-4">
        <h3 className="mb-2 font-bold text-slate-900">יצירת כיתה חדשה</h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const id = await createClass(name);
            if (id) {
              setName("");
              onOpen(id);
            }
          }}
          className="flex gap-2"
        >
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="שם הכיתה, למשל: פיזיקה י'1"
            className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
          <button
            type="submit"
            disabled={!name.trim()}
            className="flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={16} /> יצירה
          </button>
        </form>
      </Card>
    );
  }

  const available = state.classes.filter((k) => !me || !k.members.includes(me.id));
  if (available.length === 0) return null;
  return (
    <Card className="p-4">
      <h3 className="mb-2 font-bold text-slate-900">הצטרפות לכיתה</h3>
      <ul className="flex flex-col gap-2">
        {available.map((k) => (
          <li key={k.id} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2">
            <span className="text-sm">
              <span className="font-semibold text-slate-800">{k.name}</span>
              <span className="ms-2 text-xs text-slate-500">המורה: {k.teacherName}</span>
            </span>
            <button
              type="button"
              onClick={() => {
                joinClass(k.id);
                onOpen(k.id);
              }}
              className="rounded-lg bg-brand px-3 py-1.5 text-sm font-bold text-white transition hover:bg-brand-dark"
            >
              הצטרף
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function ClassesView({
  classId,
  onSelectClass,
  search,
  openComposer,
}: {
  classId: string | null;
  onSelectClass: (classId: string) => void;
  search: string;
  openComposer: (req: ComposerRequest) => void;
}) {
  const { state, me } = useOzChat();
  const [onlyUnanswered, setOnlyUnanswered] = useState(false);

  const isTeacher = me?.role === "teacher";
  const mine = myClasses(state.classes, me);
  const room = mine.find((k) => k.id === classId) ?? mine[0];

  if (!room) {
    return (
      <div className="flex flex-col gap-4">
        <EmptyState>
          {isTeacher ? "עדיין אין כיתות שאתם מלמדים. אפשר ליצור כיתה חדשה." : "עדיין לא הצטרפתם לאף כיתה."}
        </EmptyState>
        <ClassManager onOpen={onSelectClass} />
      </div>
    );
  }

  const roomPosts = state.posts.filter((p) => p.classId === room.id);
  const unansweredAnonymous = roomPosts.filter((p) => p.anonymous && !isAnswered(p));
  const visible = roomPosts
    .filter((p) => !(isTeacher && onlyUnanswered) || (p.anonymous && !isAnswered(p)))
    .filter((p) => matchesSearch(p, search))
    .sort((a, b) => b.meToo.length - a.meToo.length || b.createdAt - a.createdAt);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Select label={isTeacher ? "הכיתות שאני מלמד" : "הכיתות שלי"} value={room.id} onChange={onSelectClass} className="min-w-52">
          {mine.map((k) => (
            <option key={k.id} value={k.id}>
              {k.name}
            </option>
          ))}
        </Select>
        <button
          type="button"
          onClick={() => openComposer({ classId: room.id, kind: "discussion" })}
          className="flex items-center gap-2 rounded-lg bg-accent px-5 py-2 text-sm font-bold text-white transition hover:brightness-95"
        >
          <Pencil size={16} /> צור פוסט בכיתה
        </button>
      </div>
      <p className="text-sm text-slate-500">
        {room.name} · המורה: {room.teacherName}
      </p>

      <LessonTracker room={room} />
      {!isTeacher && <AskBox room={room} />}

      {isTeacher && (
        <button
          type="button"
          onClick={() => setOnlyUnanswered((v) => !v)}
          aria-pressed={onlyUnanswered}
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-start font-semibold transition ${
            onlyUnanswered ? "border-brand bg-brand/10 text-brand" : "border-slate-200 bg-surface text-slate-700"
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
          {isTeacher && onlyUnanswered ? "כל השאלות האנונימיות נענו. כל הכבוד!" : "עדיין אין פוסטים בכיתה הזו."}
        </EmptyState>
      ) : (
        visible.map((p) => <PostCard key={p.id} post={p} defaultOpen />)
      )}

      <ClassManager onOpen={onSelectClass} />
    </div>
  );
}
