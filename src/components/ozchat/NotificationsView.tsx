"use client";

import { useState } from "react";
import { BellOff, CornerDownLeft, MessageSquare, Reply, Users, X } from "lucide-react";
import { useNav } from "./nav";
import { useNotifications, type Notification } from "./notifications";
import { Card, timeAgo } from "./ui";

function describe(item: Notification): { icon: typeof Reply; title: string; detail?: string; action: string } {
  if (item.kind === "community") {
    return {
      icon: Users,
      title: item.count === 1 ? `פוסט חדש ב-Oz/${item.communityName}` : `${item.count} פוסטים חדשים ב-Oz/${item.communityName}`,
      detail: "בקהילה שיצרת",
      action: "צפה בקהילה",
    };
  }
  if (item.kind === "reply") {
    return { icon: Reply, title: `${item.who} הגיב/ה לתגובה שלך`, detail: `בפוסט: ${item.postTitle}`, action: "צפה בתגובה" };
  }
  return { icon: MessageSquare, title: `${item.who} הגיב/ה על הפוסט שלך`, detail: item.postTitle, action: "צפה בתגובה" };
}

function NotificationItem({ item }: { item: Notification }) {
  const { dismiss } = useNotifications();
  const { goPost, goCommunity } = useNav();
  const [leaving, setLeaving] = useState(false);
  const { icon: Icon, title, detail, action } = describe(item);

  // fade out first, then remove (and lower the badge)
  function remove(then?: () => void) {
    setLeaving(true);
    window.setTimeout(() => {
      dismiss(item);
      then?.();
    }, 180);
  }

  function view() {
    remove(() => (item.kind === "community" ? goCommunity(item.communityId) : goPost(item.postId, item.commentId)));
  }

  return (
    <Card
      className={`oz-fade-in flex gap-3 p-4 transition-all duration-200 hover:shadow-card-hover ${
        leaving ? "-translate-x-3 opacity-0" : "opacity-100"
      }`}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
        <Icon size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-bold text-slate-900">
          <bdi>{title}</bdi>
        </p>
        {detail && <p className="truncate text-sm text-slate-500">{detail}</p>}
        {item.kind !== "community" && (
          <p className="mt-2 line-clamp-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">{item.text}</p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={view}
            className="flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-1.5 text-sm font-bold text-white transition hover:bg-brand-dark"
          >
            <CornerDownLeft size={15} /> {action}
          </button>
          <span className="text-xs text-slate-400">{timeAgo(item.at)}</span>
        </div>
      </div>
      <button
        type="button"
        onClick={() => remove()}
        aria-label="הסר"
        title="הסר"
        className="h-fit rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
      >
        <X size={18} />
      </button>
    </Card>
  );
}

export function NotificationsView() {
  const { items, dismissAll } = useNotifications();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-slate-900">התראות</h2>
        {items.length > 0 && (
          <button
            type="button"
            onClick={dismissAll}
            className="rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            נקה הכל
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 p-10 text-center text-slate-500">
          <BellOff size={28} className="text-slate-400" />
          <p className="font-semibold">אין התראות חדשות</p>
          <p className="text-sm">כשמישהו יגיב לך או יפרסם בקהילה שיצרת, זה יופיע כאן.</p>
        </Card>
      ) : (
        items.map((item) => <NotificationItem key={item.id} item={item} />)
      )}
    </div>
  );
}
