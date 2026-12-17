"use client";

import { Check, Clock, Plus, ShieldCheck } from "lucide-react";
import type { Community } from "@/lib/ozchat/types";
import { useOzChat } from "./store";

/** join / request to join / pending / joined, depending on the community and the viewer's role */
export function CommunityJoinButton({ community, size = "md" }: { community: Community; size?: "md" | "lg" }) {
  const { me, toggleMembership } = useOzChat();
  if (!me) return null;

  const member = community.members.includes(me.id);
  const pending = community.pending.some((p) => p.userId === me.id);
  const needsApproval = community.restricted && me.role === "student";
  const pad = size === "lg" ? "px-6 py-2.5 text-base" : "px-4 py-2 text-sm";

  let label = "הצטרף";
  let icon = <Plus size={16} />;
  let tone = "bg-brand text-on-brand hover:bg-brand-dark";
  if (member) {
    label = "חבר בקהילה";
    icon = <Check size={16} />;
    tone = "bg-ok/10 text-emerald-700 hover:bg-ok/20";
  } else if (pending) {
    label = "ממתין לאישור מורה";
    icon = <Clock size={16} />;
    tone = "bg-accent/15 text-accent-ink hover:bg-accent/25";
  } else if (needsApproval) {
    label = "בקש הצטרפות";
    icon = <ShieldCheck size={16} />;
  }

  return (
    <button
      type="button"
      onClick={() => toggleMembership(community.id)}
      aria-pressed={member}
      title={member ? "לחיצה נוספת תוציא אתכם מהקהילה" : pending ? "לחיצה תבטל את הבקשה" : undefined}
      className={`flex items-center justify-center gap-1.5 rounded-lg font-bold transition ${pad} ${tone}`}
    >
      {icon} {label}
    </button>
  );
}
