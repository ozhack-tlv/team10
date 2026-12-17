"use server";

import type { ActionInput, ActionResult } from "@/lib/ozchat/actions";
import type { Account } from "@/lib/ozchat/types";
import { getSessionUser } from "@/lib/server/auth";
import * as db from "@/lib/server/ozchat";

// Server action: the one entry point for every change OzChat makes.
// It runs on the server, checks who is logged in, and writes to the shared database.
// The browser is never trusted: every permission is checked again here.
export async function runAction(input: ActionInput): Promise<ActionResult> {
  let me: Account | null = null;
  try {
    // on a brand-new database the default communities must exist before anyone signs up
    await db.ensureSeeded();
    me = await getSessionUser();
    let outcome: db.Outcome = {};

    switch (input.type) {
      case "register":
        outcome = await db.register(input);
        break;
      case "login":
        outcome = await db.login(input);
        break;
      case "loginDemo":
        outcome = await db.loginDemo(input);
        break;
      case "upgradeModerator":
        outcome = await db.upgradeModerator(input);
        break;
      case "logout":
        outcome = await db.logout();
        break;
      default: {
        if (!me) {
          outcome = { error: "יש להתחבר כדי לבצע את הפעולה" };
          break;
        }
        switch (input.type) {
          case "votePost":
            outcome = await db.votePost(me, input);
            break;
          case "addPost":
            outcome = await db.addPost(me, input);
            break;
          case "deletePost":
            outcome = await db.deletePost(me, input);
            break;
          case "reportPost":
            outcome = await db.reportPost(me, input);
            break;
          case "resolveReport":
            outcome = await db.resolveReport(me, input);
            break;
          case "votePoll":
            outcome = await db.votePoll(me, input);
            break;
          case "addComment":
            outcome = await db.addComment(me, input);
            break;
          case "voteComment":
            outcome = await db.voteComment(me, input);
            break;
          case "deleteComment":
            outcome = await db.deleteComment(me, input);
            break;
          case "toggleMeToo":
            outcome = await db.toggleMeToo(me, input);
            break;
          case "createCommunity":
            outcome = await db.createCommunity(me, input);
            break;
          case "toggleMembership":
            outcome = await db.toggleMembership(me, input);
            break;
          case "resolveRequest":
            outcome = await db.resolveRequest(me, input);
            break;
          case "requestClass":
            outcome = await db.requestClass(me, input);
            break;
          case "resolveClassRequest":
            outcome = await db.resolveClassRequest(me, input);
            break;
          case "removeFromClass":
            outcome = await db.removeFromClass(me, input);
            break;
          case "createClass":
            outcome = await db.createClass(me, input);
            break;
          case "voteLesson":
            outcome = await db.voteLesson(me, input);
            break;
        }
      }
    }

    // a successful login, signup or logout changes who the snapshot is for
    const current = outcome.user !== undefined ? outcome.user : me;
    return { error: outcome.error, id: outcome.id, message: outcome.message, snapshot: await db.loadSnapshot(current) };
  } catch (error) {
    console.error("OzChat action failed:", error);
    return {
      error: "משהו השתבש בשרת, נסו שוב בעוד רגע",
      // no state: the browser keeps what it already has
      snapshot: { me, state: null },
    };
  }
}
