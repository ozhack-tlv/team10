import type { LessonChoice } from "./types";

export const DEMO_STUDENT_ID = "demo-student";
export const DEMO_TEACHER_ID = "demo-teacher";

export const COMMUNITY_CATEGORIES = [
  "חברה וקהילה",
  "סביבת לימודים",
  "ציוד והפסקות",
  "תחביבים",
  "ספורט",
  "לימודים",
  "אחר",
];

/** every new account is joined to these communities so the feed is never empty */
export const DEFAULT_COMMUNITY_IDS = ["ideas", "questions", "discussions", "polls", "teacher-updates"];

export const LESSON_CHOICES: { id: LessonChoice; label: string }[] = [
  { id: "got", label: "הבנתי לגמרי" },
  { id: "confused", label: "קצת מבולבל" },
  { id: "help", label: "צריך עזרה" },
];
