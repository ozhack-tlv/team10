"use client";

import { useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import type { PostKind } from "@/lib/ozchat/types";
import { canPostIn, myClasses, useOzChat } from "./store";
import { Button, Field, Input, Modal, Select, Textarea } from "./ui";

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
    <Modal title="יצירת פוסט חדש" icon={<Plus size={20} />} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-3.5">
        {firstChoice === "" ? (
          <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
            אין לכם עדיין קהילה או כיתה לפרסם בהן. הצטרפו לקהילה בעמוד &quot;קהילות&quot; ואז חזרו לכאן.
          </p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="פרסום ב...">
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
              </Field>
              <Field label="סוג הפוסט">
                <Select label="סוג הפוסט" value={kind} onChange={(v) => setKind(v as PostKind)} className="w-full">
                  {kinds.map((k) => (
                    <option key={k} value={k}>
                      {KIND_LABEL[k]}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="כותרת"
              aria-label="כותרת"
              maxLength={140}
              autoFocus
              className="font-bold"
            />
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={kind === "poll" ? "הסבר קצר לסקר (לא חובה)" : "מה תרצו לשתף? (לא חובה)"}
              aria-label="תוכן הפוסט"
              rows={4}
            />

            {kind === "poll" && (
              <div>
                <span className="mb-1.5 block text-sm font-bold text-slate-800">אפשרויות (לפחות שתיים)</span>
                <div className="flex flex-col gap-2">
                  {options.map((value, i) => (
                    <div key={i} className="flex gap-2">
                      <Input
                        value={value}
                        onChange={(e) => setOptions(options.map((o, j) => (j === i ? e.target.value : o)))}
                        placeholder={`אפשרות ${i + 1}`}
                        aria-label={`אפשרות ${i + 1}`}
                        className="min-w-0 flex-1 !py-2 text-sm"
                      />
                      {options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => setOptions(options.filter((_, j) => j !== i))}
                          aria-label="הסרת אפשרות"
                          className="rounded-xl p-2.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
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
                      className="flex min-h-10 w-fit items-center gap-1 rounded-lg px-1 text-sm font-bold text-brand hover:underline"
                    >
                      <Plus size={14} /> הוספת אפשרות
                    </button>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        <div className="mt-1 flex items-center justify-between gap-3">
          {kind !== "update" ? (
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-600">
              <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="h-4 w-4 accent-brand" />
              לפרסם באופן אנונימי
            </label>
          ) : (
            <span className="text-xs text-slate-500">עדכוני מורה מוצמדים לראש הפיד</span>
          )}
          <Button type="submit" size="lg" disabled={!valid}>
            פרסום
          </Button>
        </div>
      </form>
    </Modal>
  );
}
