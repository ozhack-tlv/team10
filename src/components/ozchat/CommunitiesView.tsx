"use client";

import { useState, type CSSProperties, type FormEvent } from "react";
import { Lock, Plus, Users } from "lucide-react";
import { COMMUNITY_CATEGORIES } from "@/lib/ozchat/data";
import type { Community } from "@/lib/ozchat/types";
import { useOzChat } from "./store";
import { useNav } from "./nav";
import { CommunityJoinButton } from "./CommunityJoinButton";
import { Badge, Button, Card, EmptyState, Field, Modal, Select, Textarea, gradientFor } from "./ui";
import { CommunityTile } from "./shell";

export function CommunityCard({ community }: { community: Community }) {
  const { goCommunity } = useNav();
  const [from, to] = gradientFor(community.name);
  return (
    <Card className="group flex h-full flex-col overflow-hidden hover:-translate-y-0.5 hover:shadow-card-hover">
      <button
        type="button"
        onClick={() => goCommunity(community.id)}
        aria-label={`פתיחת Oz/${community.name}`}
        className="relative h-20 w-full"
        style={{ backgroundImage: `linear-gradient(135deg, ${from}, ${to})` }}
      >
        {/* a soft highlight so every banner has some depth */}
        <span
          aria-hidden
          className="absolute inset-0 opacity-30"
          style={{ backgroundImage: "radial-gradient(circle at 85% 20%, white, transparent 55%)" }}
        />
      </button>
      <div className="flex flex-1 flex-col gap-3 px-4 pb-4">
        <button type="button" onClick={() => goCommunity(community.id)} className="relative -mt-7 flex items-start gap-3 text-start">
          <span className="rounded-2xl ring-4 ring-surface">
            <CommunityTile community={community} size={56} />
          </span>
          <span className="min-w-0 pt-9">
            <span className="block truncate font-display text-lg font-extrabold text-slate-900 group-hover:text-brand">
              <bdi>Oz/{community.name}</bdi>
            </span>
            <span className="flex items-center gap-1 text-xs font-semibold text-slate-500">
              <Users size={12} /> {community.baseMembers + community.members.length} חברים
            </span>
          </span>
        </button>
        {(community.category || community.restricted) && (
          <div className="flex flex-wrap gap-1.5">
            {community.category && <Badge tone="slate">{community.category}</Badge>}
            {community.restricted && (
              <Badge tone="gold">
                <Lock size={11} /> באישור מורה
              </Badge>
            )}
          </div>
        )}
        <p className="line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600">{community.description}</p>
        <div className="grid grid-cols-2 gap-2">
          <CommunityJoinButton community={community} />
          <Button variant="secondary" onClick={() => goCommunity(community.id)}>
            פתיחה
          </Button>
        </div>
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
    <Modal title="יצירת קהילה חדשה" icon={<Plus size={20} />} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-3.5">
        <Field label="שם הקהילה">
          <span className="flex items-center overflow-hidden rounded-xl border-2 border-slate-200 bg-surface transition focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/15">
            <span dir="ltr" className="bg-slate-50 px-3 py-2.5 font-bold text-slate-500">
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
              className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-slate-900 outline-none placeholder:text-slate-400"
            />
          </span>
        </Field>

        <Field label="תיאור">
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="על מה הקהילה ולמי היא מתאימה?"
            rows={3}
          />
        </Field>

        <Field label="קטגוריה (לא חובה)">
          <Select label="קטגוריה" value={category} onChange={setCategory} className="w-full">
            <option value="">ללא קטגוריה</option>
            {COMMUNITY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>

        {me?.role === "teacher" && (
          <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-accent/40 bg-accent/10 p-3 text-sm text-slate-700">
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
          <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" disabled={name.trim().length < 2}>
          יצירת הקהילה
        </Button>
      </form>
    </Modal>
  );
}

export function CommunitiesView({ search }: { search: string }) {
  const { state, me } = useOzChat();
  const [mode, setMode] = useState<"mine" | "recommended">("mine");
  const [category, setCategory] = useState("");
  const [creating, setCreating] = useState(false);

  const q = search.trim().toLowerCase();
  const matches = (c: Community) =>
    (!q || `${c.name} ${c.description} ${c.category ?? ""}`.toLowerCase().includes(q)) &&
    (!category || c.category === category);

  const mine = state.communities.filter((c) => !!me && c.members.includes(me.id));
  const others = state.communities
    .filter((c) => !me || !c.members.includes(me.id))
    .sort((a, b) => b.baseMembers + b.members.length - (a.baseMembers + a.members.length));
  const pool = mode === "mine" ? mine : others;
  const list = pool.filter(matches);
  const categories = Array.from(new Set(pool.map((c) => c.category).filter((c): c is string => !!c)));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-200 p-1" role="tablist">
          {(
            [
              ["mine", "הקהילות שלי", mine.length],
              ["recommended", "גלו קהילות", others.length],
            ] as const
          ).map(([id, label, count]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => {
                setMode(id);
                setCategory("");
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold transition ${
                mode === id ? "bg-surface text-brand shadow" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {label}
              <span className="rounded-full bg-slate-100 px-1.5 text-xs text-slate-600">{count}</span>
            </button>
          ))}
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus size={18} /> צור קהילה חדשה
        </Button>
      </div>

      {categories.length > 1 && (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="סינון לפי קטגוריה">
          {["", ...categories].map((c) => (
            <button
              key={c || "all"}
              type="button"
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
              className={`shrink-0 rounded-full border-2 px-3.5 py-1 text-sm font-bold transition ${
                category === c
                  ? "border-brand bg-brand text-on-brand"
                  : "border-slate-200 bg-surface text-slate-600 hover:border-brand/50"
              }`}
            >
              {c || "הכל"}
            </button>
          ))}
        </div>
      )}

      {list.length === 0 ? (
        <EmptyState
          art="communities"
          title={mode === "mine" ? "עדיין לא הצטרפתם לקהילות" : "אין קהילות להצעה כרגע"}
          action={
            mode === "mine" ? (
              <Button onClick={() => setMode("recommended")}>גלו קהילות</Button>
            ) : (
              <Button onClick={() => setCreating(true)}>
                <Plus size={16} /> צרו קהילה
              </Button>
            )
          }
        >
          {mode === "mine" ? "הצטרפו לקהילה כדי לראות את הפוסטים שלה בפיד." : "אפשר להיות הראשונים ליצור קהילה חדשה."}
        </EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {list.map((c, i) => (
            <div key={c.id} className="oz-rise" style={{ "--i": Math.min(i, 8) } as CSSProperties}>
              <CommunityCard community={c} />
            </div>
          ))}
        </div>
      )}

      {creating && <CreateCommunityModal onClose={() => setCreating(false)} />}
    </div>
  );
}
