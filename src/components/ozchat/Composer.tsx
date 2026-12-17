"use client";

import { useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import type { PostKind } from "@/lib/ozchat/types";
import { canPostIn, myClasses, useOzChat } from "./store";
import { Select } from "./ui";

const KIND_LABEL: Record<PostKind, string> = {
  discussion: "דיון",
  idea: "רעיון",
  question: "שאלה",
  poll: "סקר",
  update: "עדכון מורה (מוצמד)",
};

export function Composer({
  presetCommunityId,
  presetClassId,
  initialKind = "discussion",
  onClose,
}: {
  presetCommunityId?: string;
  presetClassId?: string;
  initialKind?: PostKind;
  onClose: () => void;
}) {
  const { state, me, addPost } = useOzChat();
  const isTeacher = me?.role === "teacher";

  // communities the user belongs to (plus the one being viewed) where they are allowed to post, and their classes
  const communities = state.communities.filter(
    (c) => (!!me && c.members.includes(me.id)) || c.id === presetCommunityId,
  ).filter((c) => canPostIn(c, me));
  const classes = myClasses(state.classes, me);

  const firstChoice = presetCommunityId
    ? `c:${presetCommunityId}`
    : presetClassId
      ? `k:${presetClassId}`
      : communities[0]
        ? `c:${communities[0].id}`
        : classes[0]
          ? `k:${classes[0].id}`
          : "";

  const kinds: PostKind[] = isTeacher
    ? ["discussion", "idea", "question", "poll", "update"]
    : ["discussion", "idea", "question", "poll"];

  const [destination, setDestination] = useState(firstChoice);
  const [kind, setKind] = useState<PostKind>(initialKind);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [anonymous, setAnonymous] = useState(false);

  const cleanOptions = options.map((o) => o.trim()).filter(Boolean);
  const valid =
    !!destination && title.trim().length > 0 && (kind !== "poll" || cleanOptions.length >= 2);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!valid) return;
    const [type, id] = [destination.charAt(0), destination.slice(2)];
    addPost({
      kind,
      communityId: type === "c" ? id : undefined,
      classId: type === "k" ? id : undefined,
      title,
      body,
      anonymous: anonymous && kind !== "update",
      pollOptions: kind === "poll" ? cleanOptions : undefined,
    });
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 pt-16"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <form
        onSubmit={submit}
        role="dialog"
        aria-label="יצירת פוסט חדש"
        className="w-full max-w-xl rounded-2xl bg-surface p-5 shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">יצירת פוסט חדש</h2>
          <button type="button" onClick={onClose} aria-label="סגירה" className="rounded-full p-1 text-slate-400 hover:bg-slate-100">
            <X size={20} />
          </button>
        </div>

        {firstChoice === "" ? (
          <p className="mb-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
            אין לכם עדיין קהילה או כיתה לפרסם בהן. הצטרפו לקהילה בעמוד &quot;קהילות&quot; ואז חזרו לכאן.
          </p>
        ) : (
          <>
            <div className="mb-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500">פרסום ב...</label>
                <Select label="קהילה או כיתה" value={destination} onChange={setDestination} className="w-full">
                  {communities.length > 0 && (
                    <optgroup label="קהילות">
                      {communities.map((c) => (
                        <option key={c.id} value={`c:${c.id}`}>
                          Oz/{c.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {classes.length > 0 && (
                    <optgroup label="כיתות">
                      {classes.map((k) => (
                        <option key={k.id} value={`k:${k.id}`}>
                          {k.name}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500">סוג הפוסט</label>
                <Select label="סוג הפוסט" value={kind} onChange={(v) => setKind(v as PostKind)} className="w-full">
                  {kinds.map((k) => (
                    <option key={k} value={k}>
                      {KIND_LABEL[k]}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="כותרת"
              maxLength={140}
              autoFocus
              className="mb-3 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-semibold outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={kind === "poll" ? "הסבר קצר לסקר (לא חובה)" : "מה תרצו לשתף? (לא חובה)"}
              rows={4}
              className="mb-3 w-full resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            />

            {kind === "poll" && (
              <div className="mb-3">
                <label className="mb-1 block text-sm font-semibold text-slate-700">אפשרויות (לפחות שתיים)</label>
                <div className="flex flex-col gap-2">
                  {options.map((value, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        value={value}
                        onChange={(e) => setOptions(options.map((o, j) => (j === i ? e.target.value : o)))}
                        placeholder={`אפשרות ${i + 1}`}
                        className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                      />
                      {options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => setOptions(options.filter((_, j) => j !== i))}
                          aria-label="הסרת אפשרות"
                          className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                  {options.length < 5 && (
                    <button
                      type="button"
                      onClick={() => setOptions([...options, ""])}
                      className="flex w-fit items-center gap-1 text-sm font-semibold text-brand"
                    >
                      <Plus size={14} /> הוספת אפשרות
                    </button>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        <div className="mt-4 flex items-center justify-between gap-3">
          {kind !== "update" ? (
            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="accent-brand" />
              לפרסם באופן אנונימי
            </label>
          ) : (
            <span className="text-xs text-slate-500">עדכוני מורה מוצמדים לראש הפיד</span>
          )}
          <button
            type="submit"
            disabled={!valid}
            className="rounded-lg bg-brand px-6 py-2.5 font-semibold text-on-brand transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-40"
          >
            פרסום
          </button>
        </div>
      </form>
    </div>
  );
}
