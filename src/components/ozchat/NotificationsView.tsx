"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Bell,
  BellOff,
  Check,
  CornerDownLeft,
  Flag,
  MessageSquare,
  Reply,
  GraduationCap,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import type { Report } from "@/lib/ozchat/types";
import { useNav } from "./nav";
import { useNotifications, type Notification } from "./notifications";
import { useOzChat } from "./store";
import { ClassRequestButtons } from "./ClassesView";
import { AnonBadge, Card, Modal, Pill, timeAgo } from "./ui";

function describe(item: Notification): { icon: typeof Reply; title: string; detail?: string; action?: string } {
  if (item.kind === "classRequest") {
    return { icon: UserPlus, title: `${item.who} ביקש להצטרף לכיתה ${item.className}` };
  }
  if (item.kind === "classDecision") {
    return item.approved
      ? { icon: GraduationCap, title: `הבקשה שלך להצטרף לכיתה ${item.className} אושרה!`, action: "קפוץ לכיתה" }
      : { icon: X, title: `הבקשה שלך להצטרף לכיתה ${item.className} נדחתה.`, detail: "אפשר לבקש שוב בעמוד הכיתות" };
  }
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
  const { goPost, goCommunity, goClass } = useNav();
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
    remove(() => {
      if (item.kind === "community") goCommunity(item.communityId);
      else if (item.kind === "classDecision") goClass(item.classId);
      else if (item.kind === "reply" || item.kind === "comment") goPost(item.postId, item.commentId);
    });
  }

  return (
    <Card
      className={`oz-fade-in flex gap-3 p-4 transition-all duration-200 hover:shadow-card-hover ${
        leaving ? "-translate-x-3 opacity-0" : "opacity-100"
      }`}
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
          item.kind === "classDecision"
            ? item.approved
              ? "bg-ok/15 text-emerald-700"
              : "bg-red-50 text-red-700"
            : item.kind === "classRequest"
              ? "bg-accent/15 text-amber-700"
              : "bg-brand/10 text-brand"
        }`}
      >
        <Icon size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-bold text-slate-900">
          <bdi>{title}</bdi>
        </p>
        {detail && <p className="truncate text-sm text-slate-500">{detail}</p>}
        {(item.kind === "reply" || item.kind === "comment") && (
          <p className="mt-2 line-clamp-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">{item.text}</p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {item.kind === "classRequest" ? (
            // answering removes the request, and with it this notification
            <ClassRequestButtons classId={item.classId} userId={item.userId} onDone={() => setLeaving(true)} />
          ) : (
            action && (
              <button
                type="button"
                onClick={view}
                className="flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-1.5 text-sm font-bold text-white transition hover:bg-brand-dark"
              >
                <CornerDownLeft size={15} /> {action}
              </button>
            )
          )}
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

function ReportCard({ report }: { report: Report }) {
  const { state, resolveReport } = useOzChat();
  const { goPost } = useNav();
  const [confirming, setConfirming] = useState(false);
  // student moderators can't open posts in classes or closed communities they're not part of
  const canOpen = state.posts.some((p) => p.id === report.postId);
  const { post } = report;

  return (
    <Card className="oz-fade-in flex flex-col gap-3 border-amber-300/60 p-4 hover:shadow-card-hover">
      <div className="flex items-center gap-2 text-sm">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/15 text-amber-700">
          <Flag size={15} />
        </span>
        <span className="flex-1 font-bold text-slate-900">
          <bdi>{report.reporterName}</bdi> דיווח/ה על פוסט
        </span>
        <span className="text-xs text-slate-400">{timeAgo(report.createdAt)}</span>
      </div>

      {/* preview of the reported post */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs">
          <Pill>
            <bdi>{post.placeName}</bdi>
          </Pill>
          {post.anonymous ? <AnonBadge /> : <span className="font-semibold text-slate-700">{post.authorName}</span>}
        </div>
        <p className="font-bold text-slate-900">{post.title}</p>
        {post.body && <p className="mt-0.5 line-clamp-3 text-sm text-slate-600">{post.body}</p>}
      </div>

      <div>
        <p className="mb-1 text-xs font-bold text-slate-500">סיבת הדיווח</p>
        <p className="whitespace-pre-wrap rounded-lg border-s-4 border-accent bg-accent/10 px-3 py-2 text-sm font-medium text-slate-800">
          {report.reason}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-1.5 text-sm font-bold text-white transition hover:brightness-110"
        >
          <Trash2 size={15} /> אשר ומחק פוסט
        </button>
        <button
          type="button"
          onClick={() => resolveReport(report.id, false)}
          className="flex items-center gap-1.5 rounded-lg border-2 border-slate-300 px-3.5 py-1 text-sm font-bold text-slate-700 transition hover:bg-slate-100"
        >
          <Check size={15} /> דחה דיווח
        </button>
        {canOpen ? (
          <button
            type="button"
            onClick={() => goPost(report.postId)}
            className="ms-auto flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-bold text-brand transition hover:bg-brand/10"
          >
            <CornerDownLeft size={15} /> קפוץ לפוסט
          </button>
        ) : (
          <span className="ms-auto text-xs text-slate-400">הפוסט במקום סגור שאינך חבר/ה בו</span>
        )}
      </div>

      {confirming && (
        <Modal title="אזהרה" tone="danger" icon={<AlertTriangle size={20} />} onClose={() => setConfirming(false)}>
          <p className="text-base font-semibold leading-relaxed text-slate-800">
            אתה עומד למחוק תוכן זה לצמיתות. פעולה זו אינה ניתנת לביטול. האם אתה בטוח?
          </p>
          <div className="mt-5 flex gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => {
                setConfirming(false);
                resolveReport(report.id, true);
              }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-red-600 py-2.5 font-bold text-white transition hover:brightness-110"
            >
              <Trash2 size={16} /> אשר מחיקה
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
    </Card>
  );
}

function ReportsList() {
  const { state } = useOzChat();
  if (state.reports.length === 0) {
    return (
      <Card className="flex flex-col items-center gap-2 p-10 text-center text-slate-500">
        <ShieldCheck size={28} className="text-slate-400" />
        <p className="font-semibold">אין דיווחים ממתינים</p>
        <p className="text-sm">כשתלמיד ידווח על פוסט, הדיווח יופיע כאן.</p>
      </Card>
    );
  }
  return (
    <>
      {state.reports.map((report) => (
        <ReportCard key={report.id} report={report} />
      ))}
    </>
  );
}

export function NotificationsView() {
  const { items, dismissAll } = useNotifications();
  const { me, state } = useOzChat();
  const [tab, setTab] = useState<"alerts" | "reports">("alerts");
  // only moderators ever see the reports tab
  const showReports = !!me?.isModerator && tab === "reports";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-slate-900">התראות</h2>
        {!showReports && items.length > 0 && (
          <button
            type="button"
            onClick={dismissAll}
            className="rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            נקה הכל
          </button>
        )}
      </div>

      {me?.isModerator && (
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-200 p-1" role="tablist">
          {(
            [
              ["alerts", "התראות", Bell, items.length],
              ["reports", "דיווחים", Flag, state.reports.length],
            ] as const
          ).map(([id, label, Icon, count]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-bold transition ${
                tab === id ? "bg-surface text-brand shadow" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Icon size={16} /> {label}
              {count > 0 && (
                <span
                  className={`min-w-5 rounded-full px-1.5 text-xs leading-5 ${
                    id === "reports" ? "bg-red-600 text-white" : "bg-brand text-white"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {showReports ? (
        <ReportsList />
      ) : items.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 p-10 text-center text-slate-500">
          <BellOff size={28} className="text-slate-400" />
          <p className="font-semibold">אין התראות חדשות</p>
          <p className="text-sm">כשמישהו יגיב לך, יפרסם בקהילה שיצרת או יבקש להצטרף לכיתה שלך, זה יופיע כאן.</p>
        </Card>
      ) : (
        items.map((item) => <NotificationItem key={item.id} item={item} />)
      )}
    </div>
  );
}
