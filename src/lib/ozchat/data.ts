import type {
  Account,
  AppState,
  ClassRoom,
  Comment,
  Community,
  LessonChoice,
  Post,
  PostKind,
  Role,
} from "./types";

export const STORAGE_KEY = "ozchat-state-v1";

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

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

export function joinDefaults(communities: Community[], userId: string): Community[] {
  return communities.map((c) =>
    DEFAULT_COMMUNITY_IDS.includes(c.id) && !c.members.includes(userId)
      ? { ...c, members: [...c.members, userId] }
      : c,
  );
}

const MIN = 60_000;

interface CommentInit {
  id?: string;
  parentId?: string | null;
  authorId?: string | null;
  anonymous?: boolean;
  score?: number;
}

function comment(
  authorName: string,
  role: Role,
  text: string,
  minutesAgo: number,
  now: number,
  init: CommentInit = {},
): Comment {
  return {
    id: init.id ?? uid(),
    parentId: init.parentId ?? null,
    authorId: init.authorId ?? null,
    authorName: init.anonymous ? "אנונימי" : authorName,
    role,
    anonymous: init.anonymous ?? false,
    text,
    createdAt: now - minutesAgo * MIN,
    baseScore: init.score ?? 0,
    votes: {},
  };
}

interface PostInit {
  kind: PostKind;
  communityId?: string;
  classId?: string;
  title: string;
  body: string;
  author: string;
  authorId?: string;
  role?: Role;
  anonymous?: boolean;
  score: number;
  minutesAgo: number;
  pinned?: boolean;
  comments?: Comment[];
  poll?: [string, number][];
  meToo?: number;
}

function post(init: PostInit, now: number): Post {
  return {
    id: uid(),
    kind: init.kind,
    communityId: init.communityId,
    classId: init.classId,
    title: init.title,
    body: init.body,
    authorId: init.authorId ?? null,
    authorName: init.anonymous ? "אנונימי" : init.author,
    authorRole: init.role ?? "student",
    anonymous: init.anonymous ?? false,
    baseScore: init.score,
    votes: {},
    // mock "me too" clicks are represented with placeholder ids
    meToo: Array.from({ length: init.meToo ?? 0 }, (_, i) => `seed-${i}`),
    comments: init.comments ?? [],
    poll: init.poll
      ? {
          options: init.poll.map(([text, votes]) => ({ id: uid(), text, votes })),
          votedBy: {},
        }
      : undefined,
    pinned: init.pinned,
    createdAt: now - init.minutesAgo * MIN,
  };
}

export function demoAccounts(): Account[] {
  return [
    { id: DEMO_STUDENT_ID, name: "נועה כהן", email: "student@demo.oz", password: "demo1234", role: "student" },
    { id: DEMO_TEACHER_ID, name: "דנה לוי", email: "teacher@demo.oz", password: "demo1234", role: "teacher" },
  ];
}

function community(
  id: string,
  name: string,
  description: string,
  category: string,
  baseMembers: number,
  extra: Partial<Community> = {},
): Community {
  return {
    id,
    name,
    description,
    category,
    restricted: false,
    creatorId: null,
    baseMembers,
    members: [],
    pending: [],
    ...extra,
  };
}

function seedCommunities(): Community[] {
  const S = DEMO_STUDENT_ID;
  const T = DEMO_TEACHER_ID;
  return [
    community("ideas", "רעיונות", "הצעות לשיפור החיים בבית הספר", "חברה וקהילה", 412, { emoji: "💡", members: [S, T] }),
    community("questions", "שאלות", "שאלות לכל הקהילה ולמורים", "לימודים", 366, { emoji: "❓", members: [S, T] }),
    community("discussions", "דיונים", "שיחות פתוחות על כל נושא", "חברה וקהילה", 298, { emoji: "💬", members: [S, T] }),
    community("polls", "סקרים", "מצביעים ורואים מה כולם חושבים", "חברה וקהילה", 254, { emoji: "📊", members: [S, T] }),
    community("teacher-updates", "עדכוני-מורים", "הודעות רשמיות מהצוות. רק מורים מפרסמים כאן", "לימודים", 520, {
      emoji: "📢",
      restricted: true,
      creatorId: T,
      members: [S, T],
    }),
    community("bagrut", "הכנה-לבגרות", "חומרי חזרה ותרגול לבגרות, בניהול המורים. כניסה באישור מורה", "לימודים", 63, {
      emoji: "🎓",
      restricted: true,
      creatorId: T,
      members: [T],
      pending: [
        { userId: "seed-p1", name: "יובל מזרחי" },
        { userId: "seed-p2", name: "שירה דהן" },
      ],
    }),
    community("robotics", "רובוטיקה", "בונים רובוטים ומתחרים בתחרות הארצית. מפגש כל יום שלישי בשעה 15:00", "תחביבים", 24, { emoji: "🤖", members: [S] }),
    community("basketball", "כדורסל הפסקות", "משחקים 3 על 3 במגרש בכל הפסקה גדולה. כל הרמות מוזמנות", "ספורט", 38, { emoji: "🏀" }),
    community("gaming", "גיימינג ואנימה", "טורנירים, צפייה משותפת בסדרות ושיחות על המשחקים האהובים", "תחביבים", 52, { emoji: "🎮", members: [S] }),
    community("photo", "צילום", "יוצאים לצלם בעיר, מעבדים יחד ומכינים תערוכה שנתית", "תחביבים", 17, { emoji: "📷" }),
    community("music", "להקת בית הספר", "מנגנים, שרים ומופיעים באירועי בית הספר. מחפשים גם בסיסטים!", "תחביבים", 21, { emoji: "🎸" }),
    community("chess", "שחמט", "משחקים, מנתחים משחקים ומארגנים ליגה פנימית", "תחביבים", 15, { emoji: "♟️" }),
  ];
}

function seedClasses(): ClassRoom[] {
  return [
    { id: "math", name: "מתמטיקה י'2", teacherName: "דנה לוי", teacherId: DEMO_TEACHER_ID, members: [DEMO_STUDENT_ID], lessonBase: { got: 9, confused: 6, help: 3 } },
    { id: "history", name: "היסטוריה", teacherName: "אבי כהן", teacherId: null, members: [DEMO_STUDENT_ID], lessonBase: { got: 12, confused: 4, help: 1 } },
    { id: "cs", name: "מדעי המחשב", teacherName: "דנה לוי", teacherId: DEMO_TEACHER_ID, members: [DEMO_STUDENT_ID], lessonBase: { got: 14, confused: 5, help: 2 } },
  ];
}

export function makeSeed(now: number): AppState {
  const S = DEMO_STUDENT_ID;
  const T = DEMO_TEACHER_ID;

  const shiraComment = comment("שירה דהן", "student", "אפשר להסכים על כללים ברורים לכל כיתה בתחילת השנה.", 450, now, { score: 6 });
  const noaComment = comment("נועה כהן", "student", "אם יש כללים ברורים וגם זמן ללא מסכים זה יכול לעבוד מצוין.", 380, now, { authorId: S, score: 3 });

  const posts: Post[] = [
    post(
      {
        kind: "update",
        communityId: "teacher-updates",
        title: "יום שישי: מבחן במתמטיקה נדחה בשבוע",
        body: "בעקבות יום הפעילות של השכבה, המבחן ביחידה 4 עובר ליום שישי הבא. מחר נעשה שיעור חזרה ואפשר להגיש שאלות מראש בכיתה הווירטואלית.",
        author: "דנה לוי",
        authorId: T,
        role: "teacher",
        score: 48,
        minutesAgo: 95,
        pinned: true,
        comments: [comment("יובל מזרחי", "student", "תודה על ההודעה! אפשר לקבל דף נוסחאות לחזרה?", 70, now, { score: 4 })],
      },
      now,
    ),
    post(
      {
        kind: "idea",
        communityId: "ideas",
        title: "להוסיף עמדות טעינה לטלפונים בספרייה",
        body: "הרבה פעמים הטלפון נגמר באמצע היום וצריך אותו ללימודים (למשל לסריקת קוד של משימה). כמה שקעים מסודרים בספרייה היו עוזרים לכולם.",
        author: "מאיה שפירא",
        score: 134,
        minutesAgo: 210,
        comments: [
          comment("אורי לוי", "student", "מצטרף! אפשר גם לתת עדיפות לשקעים לליד השולחנות הארוכים.", 160, now, { score: 9 }),
          comment("אנונימי", "student", "רק שלא יגנבו את המטענים 😅", 120, now, { anonymous: true, score: 2 }),
        ],
      },
      now,
    ),
    post(
      {
        kind: "poll",
        communityId: "polls",
        title: "איזו הפסקה הכי חסרה לכם?",
        body: "המועצה בודקת אם אפשר להאריך אחת ההפסקות ב-10 דקות. מה תבחרו?",
        author: "מועצת התלמידים",
        score: 76,
        minutesAgo: 320,
        poll: [
          ["הפסקת הבוקר (10:00)", 61],
          ["הפסקת הצהריים (12:30)", 112],
          ["הפסקה אחרי שיעור 7", 27],
        ],
        comments: [comment("עידו ברק", "student", "הצבעתי על הצהריים, כי לא מספיקים לאכול ולנוח.", 280, now, { score: 5 })],
      },
      now,
    ),
    post(
      {
        kind: "question",
        communityId: "questions",
        title: "איך מגישים בקשה להשאלת ציוד מהמעבדה?",
        body: "אני רוצה לקחת סט חיישנים לפרויקט בבית. מישהו יודע למי פונים ומה התהליך?",
        author: "אנונימי",
        anonymous: true,
        score: 29,
        minutesAgo: 380,
        comments: [
          comment("דנה לוי", "teacher", "פונים אליי או למעבדן בכתובת lab@ozschool.example. צריך למלא טופס השאלה קצר והחזרה בתוך שבועיים.", 330, now, { authorId: T, score: 11 }),
        ],
      },
      now,
    ),
    post(
      {
        kind: "discussion",
        communityId: "discussions",
        title: "האם צריך לאפשר מחשבים ניידים בכל השיעורים?",
        body: "יש מורים שמרשים ויש שלא. אני מרגיש שבשיעורים עם הרבה כתיבה זה עוזר, אבל מבין גם את החשש מהסחות דעת. מה דעתכם?",
        author: "תומר אלון",
        score: 91,
        minutesAgo: 500,
        comments: [
          shiraComment,
          comment("אבי כהן", "teacher", "רעיון טוב. אשמח שנדון בזה בישיבת הצוות, תכינו סיכום קצר של הדעות.", 400, now, { parentId: shiraComment.id, score: 7 }),
          noaComment,
          comment("אורי לוי", "student", "מסכים, ואפשר להתחיל בניסוי של חודש.", 360, now, { parentId: noaComment.id, score: 1 }),
        ],
      },
      now,
    ),
    post(
      {
        kind: "idea",
        communityId: "ideas",
        title: "יום חונכות: תלמידי י\"ב מלווים כיתות ז'",
        body: "פעם בחודש שעה אחת, תלמידי י\"ב נפגשים עם קבוצה קטנה מכיתה ז' לשיחה ועזרה בלימודים. זה חיזוק לקהילה וגם חוויה טובה לשני הצדדים.",
        author: "אנונימי",
        anonymous: true,
        score: 87,
        minutesAgo: 640,
      },
      now,
    ),
    post(
      {
        kind: "idea",
        communityId: "ideas",
        title: "פינות שקטות ללימוד בזמן ההפסקות",
        body: "כיום אין מקום שבו אפשר להכין שיעורים בשקט. אפשר להקצות כיתה אחת פנויה בכל הפסקה גדולה.",
        author: "ליאור גולן",
        score: 63,
        minutesAgo: 900,
        comments: [comment("מאיה שפירא", "student", "כיתה 214 פנויה בדרך כלל בהפסקת הצהריים.", 800, now, { score: 3 })],
      },
      now,
    ),
    post(
      {
        kind: "idea",
        communityId: "ideas",
        title: "ציוד ספורט נוסף למגרש בהפסקות",
        body: "יש רק שני כדורים לכל בית הספר. אפשר לאסוף תרומות או להקצות תקציב קטן מהמועצה.",
        author: "נדב פרץ",
        score: 45,
        minutesAgo: 1300,
      },
      now,
    ),
    post(
      {
        kind: "poll",
        communityId: "polls",
        title: "איזה אירוע חברתי תרצו בסוף הסמסטר?",
        body: "המועצה מתכננת אירוע אחד גדול. מה הכי מדבר אליכם?",
        author: "מועצת התלמידים",
        score: 58,
        minutesAgo: 1500,
        poll: [
          ["ערב סרטים בחצר", 84],
          ["טורניר ספורט כיתתי", 70],
          ["פסטיבל מוזיקה של התלמידים", 96],
        ],
      },
      now,
    ),
    post(
      {
        kind: "discussion",
        communityId: "discussions",
        title: "טיפים ללמידה לבגרות במדעי המחשב",
        body: "מי שכבר עבר את הבגרות, מה עזר לכם? אשמח לשמוע שיטות עבודה לתרגול שאלות ולחזרה.",
        author: "אנונימי",
        anonymous: true,
        score: 37,
        minutesAgo: 1700,
        comments: [comment("דנה לוי", "teacher", "אני אוסיף לקהילת הבגרות אוסף שאלות מבחינות קודמות עם פתרונות.", 1600, now, { authorId: T, score: 8 })],
      },
      now,
    ),
    // ---- posts written by the demo student (shown in "my posts") ----
    post(
      {
        kind: "idea",
        communityId: "ideas",
        title: "לשדרג את מערכת הכריזה בבית הספר",
        body: "לפעמים אי אפשר להבין את ההודעות בכריזה. אפשר לבדוק רמקולים חדשים או לשלוח את ההודעות גם בצ'אט הזה.",
        author: "נועה כהן",
        authorId: S,
        score: 22,
        minutesAgo: 45,
        comments: [comment("אורי לוי", "student", "רעיון מצוין, גם אני לא שומע כלום בקצה המסדרון.", 30, now, { score: 2 })],
      },
      now,
    ),
    post(
      {
        kind: "question",
        communityId: "questions",
        title: "אפשר לבקש לשנות מקום ישיבה בכיתה?",
        body: "אני לא רואה טוב את הלוח ומתביישת לבקש. למי פונים?",
        author: "נועה כהן",
        authorId: S,
        anonymous: true,
        score: 8,
        minutesAgo: 130,
        comments: [
          comment("דנה לוי", "teacher", "בטח, אפשר לפנות אליי או למחנכת בכל זמן, גם בהודעה פרטית.", 100, now, { authorId: T, score: 5 }),
        ],
      },
      now,
    ),
    post(
      {
        kind: "update",
        communityId: "bagrut",
        title: "מועדי חזרה לבגרות במתמטיקה",
        body: "שיעורי חזרה בימי שני ורביעי בשעה 14:00 בכיתה 3. ההשתתפות בחינם וממליצה בחום.",
        author: "דנה לוי",
        authorId: T,
        role: "teacher",
        score: 14,
        minutesAgo: 600,
        pinned: true,
      },
      now,
    ),
    // ---- Class posts ----
    post(
      {
        kind: "question",
        classId: "math",
        title: "לא הבנתי איך מוצאים נקודות קיצון בלי נגזרת שנייה",
        body: "בשיעור הראינו שתי שיטות ואני מתבלבל מתי להשתמש באיזו. אפשר דוגמה קצרה?",
        author: "אנונימי",
        anonymous: true,
        score: 0,
        minutesAgo: 240,
        meToo: 11,
        comments: [
          comment("דנה לוי", "teacher", "שאלה מצוינת! אם הנגזרת מתחלפת מחיובית לשלילית זה מקסימום, ולהפך מינימום. נעשה דוגמה בשיעור הבא, ועד אז תנסו תרגיל 5 בדף.", 200, now, { authorId: T, score: 6 }),
        ],
      },
      now,
    ),
    post(
      {
        kind: "question",
        classId: "math",
        title: "האם בדף הנוסחאות של המבחן יהיו נוסחאות נגזרות מורכבות?",
        body: "רציתי לדעת אם לדעת בעל פה את כלל השרשרת או שזה יהיה בדף.",
        author: "אנונימי",
        anonymous: true,
        score: 0,
        minutesAgo: 120,
        meToo: 7,
      },
      now,
    ),
    post(
      {
        kind: "question",
        classId: "math",
        title: "מישהו רוצה ללמוד יחד לקראת המבחן?",
        body: "אני מארגן קבוצת למידה ביום ראשון אחרי הלימודים בספרייה.",
        author: "יובל מזרחי",
        score: 0,
        minutesAgo: 60,
        meToo: 4,
        comments: [comment("נועה כהן", "student", "אני בעניין!", 30, now, { authorId: S, score: 2 })],
      },
      now,
    ),
    post(
      {
        kind: "question",
        classId: "history",
        title: "מה ההבדל בין הסיבות הכלכליות לפוליטיות לפרוץ מלחמת העולם הראשונה?",
        body: "אני מסתבך בחלוקה בסיכום, האם אפשר להסביר בקצרה?",
        author: "אנונימי",
        anonymous: true,
        score: 0,
        minutesAgo: 180,
        meToo: 9,
      },
      now,
    ),
    post(
      {
        kind: "question",
        classId: "history",
        title: "האם צריך לדעת תאריכים מדויקים לבוחן?",
        body: "או שמספיק להבין את רצף האירועים?",
        author: "אנונימי",
        anonymous: true,
        score: 0,
        minutesAgo: 90,
        meToo: 14,
        comments: [
          comment("אבי כהן", "teacher", "מספיק להבין רצף ושנים בקירוב. רק שלושה תאריכים מרכזיים שמופיעים בדף העבודה צריך לדעת במדויק.", 50, now, { score: 4 }),
        ],
      },
      now,
    ),
    post(
      {
        kind: "question",
        classId: "cs",
        title: "מה ההבדל בין מחלקה אבסטרקטית לממשק?",
        body: "קראתי בסיכום ולא הבנתי מתי בוחרים באחד על פני השני.",
        author: "אנונימי",
        anonymous: true,
        score: 0,
        minutesAgo: 150,
        meToo: 13,
      },
      now,
    ),
    post(
      {
        kind: "question",
        classId: "cs",
        title: "אפשר להגיש את הפרויקט בפייתון במקום ב-Java?",
        body: "אני מרגיש יותר בנוח עם פייתון ורציתי לוודא שזה מאושר.",
        author: "אורי לוי",
        score: 0,
        minutesAgo: 70,
        meToo: 6,
      },
      now,
    ),
  ];

  return {
    version: 2,
    accounts: demoAccounts(),
    currentUserId: null,
    posts,
    communities: seedCommunities(),
    classes: seedClasses(),
    lessonVotes: {},
  };
}
