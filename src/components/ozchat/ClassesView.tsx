"use client";

import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  Check,
  Clock,
  EyeOff,
  GraduationCap,
  Inbox,
  Pencil,
  Plus,
  Search,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { LESSON_CHOICES } from "@/lib/ozchat/data";
import type { ClassRoom, LessonChoice, RosterEntry } from "@/lib/ozchat/types";
import { myClasses, useOzChat } from "./store";
import { PostCard, isAnswered } from "./PostCard";
import { Card, EmptyState, Modal, ModeratorBadge, Select, gradientFor, matchesSearch, timeAgo } from "./ui";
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
    help: "bg-danger",
  };

  return (
    <Card className="p-4">
      <h3 className="font-bold text-slate-900">איך הבנת את השיעור היום?</h3>
      <p className="mb-3 text-xs text-slate-500">
        {isTeacher ? "כך התלמידים מדווחים על ההבנה בשיעור, בזמן אמת" : "התשובה שלך עוזרת למורה להתאים את ההסבר"}
      </p>
      <div className="flex flex-col gap-2">
        {LESSON_CHOICES.map(({ id, label }) => {
          // the last bar takes the remainder so the three numbers always add up to 100%
          const pct = !total
            ? 0
            : id === "help"
              ? 100 - Math.round((counts.got / total) * 100) - Math.round((counts.confused / total) * 100)
              : Math.round((counts[id] / total) * 100);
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
            className="rounded-lg bg-brand px-5 py-2.5 font-bold text-on-brand transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-40"
          >
            {useName ? "שליחת השאלה" : "שליחה באופן אנונימי"}
          </button>
        </div>
      </form>
    </Card>
  );
}

/** teachers open a new class they will lead */
function CreateClass({ onOpen }: { onOpen: (classId: string) => void }) {
  const { createClass } = useOzChat();
  const [name, setName] = useState("");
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
          aria-label="שם הכיתה החדשה"
          placeholder="שם הכיתה, למשל: פיזיקה י'1"
          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-surface px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
        <button
          type="submit"
          disabled={!name.trim()}
          className="flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-sm font-bold text-on-brand transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus size={16} /> יצירה
        </button>
      </form>
    </Card>
  );
}

/** every class the student is not in yet, with a "request to join" button */
function JoinRequests({ search }: { search: string }) {
  const { state, me, requestClass } = useOzChat();
  if (!me) return null;
  const q = search.trim().toLowerCase();
  const others = state.classes
    .filter((k) => !k.members.includes(me.id))
    .filter((k) => !q || `${k.name} ${k.teacherName}`.toLowerCase().includes(q));

  if (others.length === 0) {
    return (
      <EmptyState art={q ? "search" : "classes"} title={q ? "לא נמצאו כיתות" : "הצטרפת לכל הכיתות"}>
        {q ? "נסו חיפוש אחר." : "כל הכבוד!"}
      </EmptyState>
    );
  }

  return (
    <Card className="p-2 sm:p-3">
      <ul className="flex flex-col divide-y divide-slate-100">
        {others.map((k) => {
          const pending = k.pending.some((r) => r.userId === me.id);
          const noTeacher = !k.teacherId;
          return (
            <li key={k.id} className="flex flex-wrap items-center justify-between gap-3 px-2 py-3">
              <span className="flex items-center gap-3">
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
                  style={{ backgroundImage: `linear-gradient(135deg, ${gradientFor(k.name)[0]}, ${gradientFor(k.name)[1]})` }}
                >
                  <GraduationCap size={19} />
                </span>
                <span className="flex flex-col">
                  <span className="font-bold text-slate-900">{k.name}</span>
                  <span className="text-xs text-slate-500">המורה: {k.teacherName}</span>
                </span>
              </span>
              {pending ? (
                <button
                  type="button"
                  disabled
                  className="flex cursor-not-allowed items-center gap-1.5 rounded-lg border-2 border-accent/50 bg-accent/10 px-3.5 py-1.5 text-sm font-bold text-accent-ink"
                >
                  <Clock size={15} /> ממתין לאישור
                </button>
              ) : noTeacher ? (
                <span className="text-xs font-semibold text-slate-400">אין מורה שיכול לאשר</span>
              ) : (
                <button
                  type="button"
                  onClick={() => requestClass(k.id)}
                  className="flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-1.5 text-sm font-bold text-on-brand transition hover:bg-brand-dark"
                >
                  <UserPlus size={15} /> בקש הצטרפות
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** approve/deny buttons for one join request (used here and in the notification center) */
export function ClassRequestButtons({ classId, userId, onDone }: { classId: string; userId: string; onDone?: () => void }) {
  const { resolveClassRequest } = useOzChat();
  return (
    <span className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => {
          resolveClassRequest(classId, userId, true);
          onDone?.();
        }}
        className="flex items-center gap-1 rounded-lg bg-ok px-3 py-1.5 text-sm font-bold text-on-ok transition hover:brightness-95"
      >
        <Check size={15} /> אשר
      </button>
      <button
        type="button"
        onClick={() => {
          resolveClassRequest(classId, userId, false);
          onDone?.();
        }}
        className="flex items-center gap-1 rounded-lg border-2 border-slate-300 px-3 py-1 text-sm font-bold text-slate-700 transition hover:bg-slate-100"
      >
        <X size={15} /> דחה
      </button>
    </span>
  );
}

function RemoveStudent({ room, student }: { room: ClassRoom; student: RosterEntry }) {
  const { removeFromClass } = useOzChat();
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-red-600 transition hover:bg-red-50"
      >
        <UserMinus size={14} /> הסר מהכיתה
      </button>
      {confirming && (
        <Modal title="הסרת תלמיד" tone="danger" icon={<AlertTriangle size={20} />} onClose={() => setConfirming(false)}>
          <p className="text-base font-semibold leading-relaxed text-slate-800">
            להסיר את <bdi>{student.name}</bdi> מהכיתה {room.name}? הגישה לפוסטים של הכיתה תיחסם מיד, ויהיה צורך לבקש
            הצטרפות מחדש.
          </p>
          <div className="mt-5 flex gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => {
                setConfirming(false);
                removeFromClass(room.id, student.userId);
              }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-danger py-2.5 font-bold text-white transition hover:brightness-110"
            >
              <UserMinus size={16} /> הסר מהכיתה
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="flex-1 rounded-xl border-2 border-slate-300 py-2.5 font-bold text-slate-700 transition hover:bg-slate-100"
            >
              ביטול
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

/** the class teacher's panel: pending requests and the enrolled students */
function ManageStudents({ room }: { room: ClassRoom }) {
  return (
    <Card className="oz-fade-in flex flex-col gap-4 p-4">
      <section>
        <h3 className="mb-2 flex items-center gap-2 font-bold text-slate-900">
          <UserPlus size={17} className="text-brand" /> בקשות הצטרפות ממתינות
          <span className="rounded-full bg-slate-100 px-2 text-xs font-bold text-slate-600">{room.pending.length}</span>
        </h3>
        {room.pending.length === 0 ? (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-500">אין בקשות חדשות.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {room.pending.map((r) => (
              <li
                key={r.userId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-accent/40 bg-accent/10 px-3 py-2"
              >
                <span className="text-sm">
                  <span className="font-bold text-slate-900">{r.name}</span>
                  {r.at && <span className="ms-2 text-xs text-slate-500">{timeAgo(r.at)}</span>}
                </span>
                <ClassRequestButtons classId={room.id} userId={r.userId} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="mb-2 flex items-center gap-2 font-bold text-slate-900">
          <Users size={17} className="text-brand" /> רשימת התלמידים בכיתה
          <span className="rounded-full bg-slate-100 px-2 text-xs font-bold text-slate-600">{room.roster.length}</span>
        </h3>
        {room.roster.length === 0 ? (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-500">עדיין אין תלמידים בכיתה.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-slate-100 rounded-lg border border-slate-200">
            {room.roster.map((student) => (
              <li key={student.userId} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                <span className="flex min-w-0 flex-col">
                  <span className="flex items-center gap-1.5 font-semibold text-slate-900">
                    {student.name}
                    {student.isModerator && <ModeratorBadge />}
                  </span>
                  {student.email && (
                    <span dir="ltr" className="truncate text-start text-xs text-slate-500">
                      {student.email}
                    </span>
                  )}
                </span>
                <RemoveStudent room={room} student={student} />
              </li>
            ))}
          </ul>
        )}
      </section>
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
  const [browsing, setBrowsing] = useState(false);
  const [managing, setManaging] = useState(false);

  const isTeacher = me?.role === "teacher";
  const mine = myClasses(state.classes, me);
  const room = mine.find((k) => k.id === classId) ?? mine[0];
  const myPending = me ? state.classes.filter((k) => k.pending.some((r) => r.userId === me.id)).length : 0;

  // students switch between their classes and the list of classes they can ask to join
  const studentTabs = !isTeacher && (
    <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-200 p-1" role="tablist">
      {(
        [
          [false, "הכיתות שלי", BadgeCheck, mine.length],
          [true, "כיתות נוספות / בקש הצטרפות", Search, myPending],
        ] as const
      ).map(([value, label, Icon, count]) => (
        <button
          key={label}
          type="button"
          role="tab"
          aria-selected={browsing === value}
          onClick={() => setBrowsing(value)}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-sm font-bold transition ${
            browsing === value ? "bg-surface text-brand shadow" : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Icon size={16} className="shrink-0" />
          <span className="truncate">{label}</span>
          {count > 0 && <span className="rounded-full bg-slate-100 px-1.5 text-xs text-slate-600">{count}</span>}
        </button>
      ))}
    </div>
  );

  if (!isTeacher && browsing) {
    return (
      <div className="flex flex-col gap-4">
        {studentTabs}
        <p className="text-sm text-slate-500">כדי להיכנס לכיתה צריך אישור מהמורה שלה. הבקשה תגיע אליו להתראות.</p>
        <JoinRequests search={search} />
      </div>
    );
  }

  if (!room) {
    return (
      <div className="flex flex-col gap-4">
        {studentTabs}
        <EmptyState>
          {isTeacher ? (
            "עדיין אין כיתות שאתם מלמדים. אפשר ליצור כיתה חדשה."
          ) : (
            <>
              עדיין לא התקבלת לאף כיתה.{" "}
              <button type="button" onClick={() => setBrowsing(true)} className="font-bold text-brand hover:underline">
                בקש הצטרפות לכיתה
              </button>
            </>
          )}
        </EmptyState>
        {isTeacher && <CreateClass onOpen={onSelectClass} />}
      </div>
    );
  }

  const leads = isTeacher && room.teacherId === me?.id;
  const roomPosts = state.posts.filter((p) => p.classId === room.id);
  const unansweredAnonymous = roomPosts.filter((p) => p.anonymous && !isAnswered(p));
  const visible = roomPosts
    .filter((p) => !(isTeacher && onlyUnanswered) || (p.anonymous && !isAnswered(p)))
    .filter((p) => matchesSearch(p, search))
    .sort((a, b) => b.meToo.length - a.meToo.length || b.createdAt - a.createdAt);

  return (
    <div className="flex flex-col gap-4">
      {studentTabs}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Select label={isTeacher ? "הכיתות שאני מלמד" : "הכיתות שלי"} value={room.id} onChange={onSelectClass} className="min-w-52">
          {mine.map((k) => (
            <option key={k.id} value={k.id}>
              {k.name}
            </option>
          ))}
        </Select>
        <div className="flex flex-wrap items-center gap-2">
          {leads && (
            <button
              type="button"
              onClick={() => setManaging((v) => !v)}
              aria-expanded={managing}
              className={`flex items-center gap-2 rounded-lg border-2 px-4 py-1.5 text-sm font-bold transition ${
                managing ? "border-brand bg-brand text-on-brand" : "border-brand/40 text-brand hover:bg-brand/10"
              }`}
            >
              <Users size={16} /> ניהול תלמידים
              {room.pending.length > 0 && (
                <span className="min-w-5 rounded-full bg-danger px-1.5 text-xs leading-5 text-white">{room.pending.length}</span>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => openComposer({ classId: room.id, kind: "discussion" })}
            className="flex items-center gap-2 rounded-lg bg-accent px-5 py-2 text-sm font-bold text-on-accent transition hover:brightness-95"
          >
            <Pencil size={16} /> צור פוסט בכיתה
          </button>
        </div>
      </div>
      <p className="text-sm text-slate-500">
        {room.name} · המורה: {room.teacherName}
      </p>

      {leads && managing && <ManageStudents room={room} />}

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
          <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-on-accent">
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

      {isTeacher && <CreateClass onOpen={onSelectClass} />}
    </div>
  );
}
