"use client";

import { useState, type FormEvent } from "react";
import { Lock, Plus, X } from "lucide-react";
import { COMMUNITY_CATEGORIES } from "@/lib/ozchat/data";
import type { Community } from "@/lib/ozchat/types";
import { useOzChat } from "./store";
import { useNav } from "./nav";
import { CommunityJoinButton } from "./CommunityJoinButton";
import { Card, EmptyState, Pill, Select } from "./ui";

export function CommunityCard({ community }: { community: Community }) {
  const { goCommunity } = useNav();
  return (
    <Card className="flex flex-col gap-3 p-4">
      <button type="button" onClick={() => goCommunity(community.id)} className="flex items-center gap-3 text-start">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-2xl">
          {community.emoji ?? "💬"}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-bold text-slate-900 hover:text-brand">
            <bdi>Oz/{community.name}</bdi>
          </span>
          <span className="block text-xs text-slate-500">{community.baseMembers + community.members.length} חברים</span>
        </span>
      </button>
      <div className="flex flex-wrap gap-1.5">
        {community.category && <Pill tone="slate">{community.category}</Pill>}
        {community.restricted && (
          <Pill tone="accent">
            <Lock size={11} /> מבוקרת באישור מורה
          </Pill>
        )}
      </div>
      <p className="flex-1 text-sm leading-relaxed text-slate-600">{community.description}</p>
      <div className="grid grid-cols-2 gap-2">
        <CommunityJoinButton community={community} />
        <button
          type="button"
          onClick={() => goCommunity(community.id)}
          className="rounded-lg border border-slate-200 py-2 text-sm font-semibold text-slate-600 transition hover:border-brand hover:text-brand"
        >
          פתיחת הקהילה
        </button>
      </div>
    </Card>
  );
}

function CreateCommunityModal({ onClose }: { onClose: () => void }) {
  const { me, createCommunity } = useOzChat();
  const { goCommunity } = useNav();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [restricted, setRestricted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const result = await createCommunity({ name, description, category, restricted });
    if ("error" in result) {
      setError(result.error);
      return;
    }
    onClose();
    goCommunity(result.id);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 pt-16"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <form onSubmit={submit} role="dialog" aria-label="יצירת קהילה חדשה" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">יצירת קהילה חדשה</h2>
          <button type="button" onClick={onClose} aria-label="סגירה" className="rounded-full p-1 text-slate-400 hover:bg-slate-100">
            <X size={20} />
          </button>
        </div>

        <label className="mb-1 block text-sm font-semibold text-slate-700">שם הקהילה</label>
        <div className="mb-3 flex items-center overflow-hidden rounded-lg border border-slate-200 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20">
          <span dir="ltr" className="bg-slate-50 px-3 py-2.5 font-semibold text-slate-500">
            Oz/
          </span>
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            placeholder="למשל: תיאטרון"
            maxLength={30}
            autoFocus
            className="min-w-0 flex-1 px-3 py-2.5 outline-none"
          />
        </div>

        <label className="mb-1 block text-sm font-semibold text-slate-700">תיאור</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="על מה הקהילה ולמי היא מתאימה?"
          rows={3}
          className="mb-3 w-full resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />

        <label className="mb-1 block text-sm font-semibold text-slate-700">קטגוריה (לא חובה)</label>
        <Select label="קטגוריה" value={category} onChange={setCategory} className="mb-3 w-full">
          <option value="">ללא קטגוריה</option>
          {COMMUNITY_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>

        {me?.role === "teacher" && (
          <label className="mb-3 flex cursor-pointer items-start gap-2 rounded-lg border border-accent/40 bg-accent/10 p-3 text-sm text-slate-700">
            <input type="checkbox" checked={restricted} onChange={(e) => setRestricted(e.target.checked)} className="mt-1 accent-brand" />
            <span>
              <span className="font-bold">קהילה מבוקרת / באישור מורה</span>
              <span className="block text-xs text-slate-600">
                רק מורים יכולים לפרסם פוסטים. תלמידים מבקשים להצטרף ואתם מאשרים או דוחים. חברים מאושרים יכולים לקרוא ולהגיב.
              </span>
            </span>
          </label>
        )}

        {error && (
          <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={name.trim().length < 2}
          className="w-full rounded-lg bg-brand py-2.5 font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-40"
        >
          יצירת הקהילה
        </button>
      </form>
    </div>
  );
}

export function CommunitiesView({ search }: { search: string }) {
  const { state, me } = useOzChat();
  const [mode, setMode] = useState<"mine" | "recommended">("mine");
  const [creating, setCreating] = useState(false);

  const q = search.trim().toLowerCase();
  const matches = (c: Community) => !q || `${c.name} ${c.description} ${c.category ?? ""}`.toLowerCase().includes(q);

  const mine = state.communities.filter((c) => !!me && c.members.includes(me.id)).filter(matches);
  const recommended = state.communities
    .filter((c) => !me || !c.members.includes(me.id))
    .filter(matches)
    .sort((a, b) => b.baseMembers + b.members.length - (a.baseMembers + a.members.length));
  const list = mode === "mine" ? mine : recommended;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Select label="תצוגת קהילות" value={mode} onChange={(v) => setMode(v as "mine" | "recommended")} className="min-w-48">
          <option value="mine">הקהילות שלי</option>
          <option value="recommended">קהילות מומלצות</option>
        </Select>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="flex items-center gap-2 rounded-lg bg-brand px-5 py-2.5 font-bold text-white shadow-sm transition hover:bg-brand-dark"
        >
          <Plus size={18} /> צור קהילה חדשה
        </button>
      </div>

      {list.length === 0 ? (
        <EmptyState>
          {mode === "mine" ? "עדיין לא הצטרפתם לקהילות. עברו ל״קהילות מומלצות״ כדי למצוא." : "אין קהילות חדשות להצעה כרגע."}
        </EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {list.map((c) => (
            <CommunityCard key={c.id} community={c} />
          ))}
        </div>
      )}

      {creating && <CreateCommunityModal onClose={() => setCreating(false)} />}
    </div>
  );
}
