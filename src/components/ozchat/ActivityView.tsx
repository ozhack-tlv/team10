"use client";

import { useState } from "react";
import { ArrowBigUp, CornerDownLeft, MessageSquare } from "lucide-react";
import type { Comment, Post } from "@/lib/ozchat/types";
import { commentScore, postScore, useOzChat } from "./store";
import { useNav } from "./nav";
import { DestinationPill } from "./PostCard";
import { AnonBadge, Card, DeleteButton, EmptyState, Select, timeAgo } from "./ui";

const destinationKey = (post: Post) => (post.communityId ? `c:${post.communityId}` : `k:${post.classId}`);

function JumpButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-1.5 rounded-lg bg-brand/10 px-3 py-1.5 text-sm font-bold text-brand transition hover:bg-brand hover:text-on-brand"
    >
      <CornerDownLeft size={15} /> קפוץ לפוסט
    </button>
  );
}

function AnonNote() {
  return (
    <span className="flex items-center gap-1.5">
      <AnonBadge />
      <span className="text-xs text-slate-500">אחרים רואים אנונימי. רק אתם יודעים שזה שלכם.</span>
    </span>
  );
}

export function ActivityView({ search }: { search: string }) {
  const { state, me, deletePost, deleteComment } = useOzChat();
  const { goPost } = useNav();
  const [kind, setKind] = useState<"posts" | "comments">("posts");
  const [destination, setDestination] = useState("all");

  if (!me) return null;

  const myPosts = state.posts.filter((p) => p.authorId === me.id);
  const myComments: { post: Post; comment: Comment }[] = state.posts.flatMap((post) =>
    post.comments.filter((c) => c.authorId === me.id).map((comment) => ({ post, comment })),
  );

  // every community or class where the user has posted or commented
  const destinationIds = new Set([...myPosts.map(destinationKey), ...myComments.map((x) => destinationKey(x.post))]);
  const communityOptions = state.communities.filter((c) => destinationIds.has(`c:${c.id}`));
  const classOptions = state.classes.filter((k) => destinationIds.has(`k:${k.id}`));

  const q = search.trim().toLowerCase();
  const inDestination = (post: Post) => destination === "all" || destinationKey(post) === destination;

  const postItems = myPosts
    .filter(inDestination)
    .filter((p) => !q || `${p.title} ${p.body}`.toLowerCase().includes(q))
    .sort((a, b) => b.createdAt - a.createdAt);
  const commentItems = myComments
    .filter((x) => inDestination(x.post))
    .filter((x) => !q || x.comment.text.toLowerCase().includes(q))
    .sort((a, b) => b.comment.createdAt - a.comment.createdAt);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Select label="סוג הפעילות" value={kind} onChange={(v) => setKind(v as "posts" | "comments")} className="min-w-40">
          <option value="posts">פוסטים</option>
          <option value="comments">תגובות</option>
        </Select>
        <Select label="סינון לפי קהילה או כיתה" value={destination} onChange={setDestination} className="min-w-52">
          <option value="all">כל הקהילות והכיתות</option>
          {communityOptions.length > 0 && (
            <optgroup label="קהילות">
              {communityOptions.map((c) => (
                <option key={c.id} value={`c:${c.id}`}>
                  Oz/{c.name}
                </option>
              ))}
            </optgroup>
          )}
          {classOptions.length > 0 && (
            <optgroup label="כיתות">
              {classOptions.map((k) => (
                <option key={k.id} value={`k:${k.id}`}>
                  {k.name}
                </option>
              ))}
            </optgroup>
          )}
        </Select>
      </div>

      {kind === "posts" &&
        (postItems.length === 0 ? (
          <EmptyState art="posts" title="עדיין לא פרסמתם פוסטים כאן" />
        ) : (
          postItems.map((post) => (
            <Card key={post.id} className="flex flex-col gap-2 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <DestinationPill communityId={post.communityId} classId={post.classId} />
                {post.anonymous && <AnonNote />}
                <span className="text-xs text-slate-400">· {timeAgo(post.createdAt)}</span>
                <span className="ms-auto">
                  <DeleteButton label="מחיקת הפוסט" onConfirm={() => deletePost(post.id)} />
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-900">{post.title}</h3>
              {post.body && <p className="line-clamp-2 text-sm text-slate-600">{post.body}</p>}
              <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">
                <span className="flex items-center gap-1">
                  <ArrowBigUp size={18} /> {postScore(post)}
                </span>
                <span className="flex items-center gap-1">
                  <MessageSquare size={15} /> {post.comments.length}
                </span>
                <span className="ms-auto">
                  <JumpButton onClick={() => goPost(post.id)} />
                </span>
              </div>
            </Card>
          ))
        ))}

      {kind === "comments" &&
        (commentItems.length === 0 ? (
          <EmptyState art="posts" title="עדיין לא הגבתם כאן" />
        ) : (
          commentItems.map(({ post, comment }) => (
            <Card key={comment.id} className="flex flex-col gap-2 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <DestinationPill communityId={post.communityId} classId={post.classId} />
                {comment.anonymous && <AnonNote />}
                <span className="text-xs text-slate-400">· {timeAgo(comment.createdAt)}</span>
                <span className="ms-auto">
                  <DeleteButton label="מחיקת התגובה" onConfirm={() => deleteComment(post.id, comment.id)} />
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {comment.parentId ? "תשובה בפוסט:" : "תגובה בפוסט:"} <span className="font-semibold text-slate-700">{post.title}</span>
              </p>
              <p className="rounded-lg bg-slate-50 p-3 text-sm leading-relaxed text-slate-800">{comment.text}</p>
              <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">
                <span className="flex items-center gap-1">
                  <ArrowBigUp size={18} /> {commentScore(comment)}
                </span>
                <span className="ms-auto">
                  <JumpButton onClick={() => goPost(post.id, comment.id)} />
                </span>
              </div>
            </Card>
          ))
        ))}
    </div>
  );
}
