"use client";

import { useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import { IDEA_CATEGORIES } from "@/lib/ozchat/data";
import type { IdeaCategory, PostKind } from "@/lib/ozchat/types";
import { useOzChat } from "./store";

const KIND_COMMUNITY: Record<PostKind, string> = {
  idea: "רעיונות",
  discussion: "דיונים",
  question: "שאלות",
  poll: "סקרים",
  update: "עדכוני-מורים",
};

const KIND_LABEL: Record<PostKind, string> = {
  idea: "רעיון",
  discussion: "דיון",
  question: "שאלה",
  poll: "סקר",
  update: "עדכון מורה",
};

export function Composer({
  initialKind = "discussion",
  initialCategory,
  onClose,
}: {
  initialKind?: PostKind;
  initialCategory?: IdeaCategory;
  onClose: () => void;
}) {
  const { me, addPost } = useOzChat();
  const isTeacher = me?.role === "teacher";
  const kinds: PostKind[] = isTeacher
    ? ["discussion", "idea", "question", "poll", "update"]
    : ["discussion", "idea", "question", "poll"];

  const [kind, setKind] = useState<PostKind>(initialKind);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState<IdeaCategory>(initialCategory ?? IDEA_CATEGORIES[0]);
  const [options, setOptions] = useState(["", ""]);
  const [anonymous, setAnonymous] = useState(false);

  const cleanOptions = options.map((o) => o.trim()).filter(Boolean);
  const valid = title.trim().length > 0 && (kind !== "poll" || cleanOptions.length >= 2);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!valid) return;
    addPost({
      kind,
      community: KIND_COMMUNITY[kind],
      title,
      body,
      anonymous: anonymous && kind !== "update",
      category: kind === "idea" || kind === "poll" ? category : undefined,
      pollOptions: kind === "poll" ? cleanOptions : undefined,
      pinned: kind === "update",
    });
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 pt-16"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <form
        onSubmit={submit}
        role="dialog"
        aria-label="יצירת פוסט חדש"
        className="w-full max-w-xl rounded-2xl bg-white p-5 shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">יצירת פוסט חדש</h2>
          <button type="button" onClick={onClose} aria-label="סגירה" className="rounded-full p-1 text-slate-400 hover:bg-slate-100">
            <X size={20} />
          </button>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          {kinds.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
                kind === k
                  ? "border-brand bg-brand text-white"
                  : "border-slate-200 text-slate-600 hover:border-brand/50"
              }`}
            >
              {KIND_LABEL[k]}
            </button>
          ))}
        </div>
        <p className="mb-3 text-xs text-slate-500">יפורסם בקהילה r/{KIND_COMMUNITY[kind]}</p>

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

        {(kind === "idea" || kind === "poll") && (
          <div className="mb-3">
            <label className="mb-1 block text-sm font-semibold text-slate-700">קטגוריה</label>
            <div className="flex flex-wrap gap-2">
              {IDEA_CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    category === c ? "border-brand bg-brand/10 text-brand" : "border-slate-200 text-slate-600"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        )}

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

        <div className="mt-4 flex items-center justify-between gap-3">
          {kind !== "update" ? (
            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={anonymous}
                onChange={(e) => setAnonymous(e.target.checked)}
                className="accent-brand"
              />
              לפרסם באופן אנונימי
            </label>
          ) : (
            <span className="text-xs text-slate-500">עדכוני מורה מוצמדים לראש הפיד</span>
          )}
          <button
            type="submit"
            disabled={!valid}
            className="rounded-lg bg-brand px-6 py-2.5 font-semibold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-40"
          >
            פרסום
          </button>
        </div>
      </form>
    </div>
  );
}
