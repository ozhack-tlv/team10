import type {
  Account,
  AppState,
  Club,
  Comment,
  Forum,
  IdeaCategory,
  LessonChoice,
  Post,
  PostKind,
  Role,
} from "./types";

export const STORAGE_KEY = "ozchat-state-v1";

export const DEMO_STUDENT_ID = "demo-student";
export const DEMO_TEACHER_ID = "demo-teacher";

export const IDEA_CATEGORIES: IdeaCategory[] = ["חברה וקהילה", "סביבת לימודים", "ציוד והפסקות"];

export const COMMUNITIES = [
  { name: "רעיונות", description: "הצעות לשיפור החיים בבית הספר", members: 412 },
  { name: "שאלות", description: "שאלות לכל הקהילה ולמורים", members: 366 },
  { name: "דיונים", description: "שיחות פתוחות על כל נושא", members: 298 },
  { name: "סקרים", description: "מצביעים ורואים מה כולם חושבים", members: 254 },
  { name: "עדכוני-מורים", description: "הודעות רשמיות מהצוות", members: 520 },
];

export const CLUBS: Club[] = [
  { id: "robotics", name: "רובוטיקה", emoji: "🤖", description: "בונים רובוטים ומתחרים בתחרות הארצית. מפגש כל יום שלישי בשעה 15:00.", baseMembers: 24 },
  { id: "basketball", name: "כדורסל הפסקות", emoji: "🏀", description: "משחקים 3 על 3 במגרש בכל הפסקה גדולה. כל הרמות מוזמנות.", baseMembers: 38 },
  { id: "gaming", name: "גיימינג ואנימה", emoji: "🎮", description: "טורנירים, צפייה משותפת בסדרות ושיחות על המשחקים האהובים.", baseMembers: 52 },
  { id: "photo", name: "צילום", emoji: "📷", description: "יוצאים לצלם בעיר, מעבדים יחד ומכינים תערוכה שנתית.", baseMembers: 17 },
  { id: "music", name: "להקת בית הספר", emoji: "🎸", description: "מנגנים, שרים ומופיעים באירועי בית הספר. מחפשים גם בסיסטים!", baseMembers: 21 },
  { id: "chess", name: "שחמט", emoji: "♟️", description: "משחקים, מנתחים משחקים ומארגנים ליגה פנימית.", baseMembers: 15 },
];

export const FORUMS: Forum[] = [
  { id: "math", name: "מתמטיקה י'2", teacher: "דנה לוי", lessonBase: { got: 9, confused: 6, help: 3 } },
  { id: "history", name: "היסטוריה", teacher: "אבי כהן", lessonBase: { got: 12, confused: 4, help: 1 } },
  { id: "cs", name: "מדעי המחשב", teacher: "רונית שמעוני", lessonBase: { got: 14, confused: 5, help: 2 } },
];

export const LESSON_CHOICES: { id: LessonChoice; label: string }[] = [
  { id: "got", label: "הבנתי לגמרי" },
  { id: "confused", label: "קצת מבולבל" },
  { id: "help", label: "צריך עזרה" },
];

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

const MIN = 60_000;

function comment(
  authorName: string,
  role: Role,
  text: string,
  minutesAgo: number,
  now: number,
  anonymous = false,
): Comment {
  return { id: uid(), authorName, role, anonymous, text, createdAt: now - minutesAgo * MIN };
}

interface PostInit {
  kind: PostKind;
  community: string;
  title: string;
  body: string;
  author: string;
  role?: Role;
  anonymous?: boolean;
  score: number;
  minutesAgo: number;
  category?: IdeaCategory;
  forumId?: string;
  pinned?: boolean;
  comments?: Comment[];
  poll?: [string, number][];
  meToo?: number;
}

function post(init: PostInit, now: number): Post {
  return {
    id: uid(),
    kind: init.kind,
    community: init.community,
    category: init.category,
    forumId: init.forumId,
    title: init.title,
    body: init.body,
    authorId: null,
    authorName: init.author,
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

export function makeSeed(now: number): AppState {
  const posts: Post[] = [
    post(
      {
        kind: "update",
        community: "עדכוני-מורים",
        title: "יום שישי: מבחן במתמטיקה נדחה בשבוע",
        body: "בעקבות יום הפעילות של השכבה, המבחן ביחידה 4 עובר ליום שישי הבא. מחר נעשה שיעור חזרה ואפשר להגיש שאלות מראש בפורום הכיתתי.",
        author: "דנה לוי",
        role: "teacher",
        score: 48,
        minutesAgo: 95,
        pinned: true,
        comments: [comment("יובל מזרחי", "student", "תודה על ההודעה! אפשר לקבל דף נוסחאות לחזרה?", 70, now)],
      },
      now,
    ),
    post(
      {
        kind: "idea",
        community: "רעיונות",
        category: "ציוד והפסקות",
        title: "להוסיף עמדות טעינה לטלפונים בספרייה",
        body: "הרבה פעמים הטלפון נגמר באמצע היום וצריך אותו ללימודים (למשל לסריקת קוד של משימה). כמה שקעים מסודרים בספרייה היו עוזרים לכולם.",
        author: "מאיה שפירא",
        score: 134,
        minutesAgo: 210,
        comments: [
          comment("אורי לוי", "student", "מצטרף! אפשר גם לתת עדיפות לשקעים לליד השולחנות הארוכים.", 160, now),
          comment("אנונימי", "student", "רק שלא יגנבו את המטענים 😅", 120, now, true),
        ],
      },
      now,
    ),
    post(
      {
        kind: "poll",
        community: "סקרים",
        category: "סביבת לימודים",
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
        comments: [comment("עידו ברק", "student", "הצבעתי על הצהריים, כי לא מספיקים לאכול ולנוח.", 280, now)],
      },
      now,
    ),
    post(
      {
        kind: "question",
        community: "שאלות",
        title: "איך מגישים בקשה להשאלת ציוד מהמעבדה?",
        body: "אני רוצה לקחת סט חיישנים לפרויקט בבית. מישהו יודע למי פונים ומה התהליך?",
        author: "אנונימי",
        anonymous: true,
        score: 29,
        minutesAgo: 380,
        comments: [
          comment("רונית שמעוני", "teacher", "פונים אליי או למעבדן בכתובת lab@ozschool.example. צריך למלא טופס השאלה קצר והחזרה בתוך שבועיים.", 330, now),
        ],
      },
      now,
    ),
    post(
      {
        kind: "discussion",
        community: "דיונים",
        title: "האם צריך לאפשר מחשבים ניידים בכל השיעורים?",
        body: "יש מורים שמרשים ויש שלא. אני מרגיש שבשיעורים עם הרבה כתיבה זה עוזר, אבל מבין גם את החשש מהסחות דעת. מה דעתכם?",
        author: "תומר אלון",
        score: 91,
        minutesAgo: 500,
        comments: [
          comment("שירה דהן", "student", "אפשר להסכים על כללים ברורים לכל כיתה בתחילת השנה.", 450, now),
          comment("אבי כהן", "teacher", "רעיון טוב. אשמח שנדון בזה בישיבת הצוות, תכינו סיכום קצר של הדעות.", 400, now),
        ],
      },
      now,
    ),
    post(
      {
        kind: "idea",
        community: "רעיונות",
        category: "חברה וקהילה",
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
        community: "רעיונות",
        category: "סביבת לימודים",
        title: "פינות שקטות ללימוד בזמן ההפסקות",
        body: "כיום אין מקום שבו אפשר להכין שיעורים בשקט. אפשר להקצות כיתה אחת פנויה בכל הפסקה גדולה.",
        author: "ליאור גולן",
        score: 63,
        minutesAgo: 900,
        comments: [comment("מאיה שפירא", "student", "כיתה 214 פנויה בדרך כלל בהפסקת הצהריים.", 800, now)],
      },
      now,
    ),
    post(
      {
        kind: "idea",
        community: "רעיונות",
        category: "ציוד והפסקות",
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
        community: "סקרים",
        category: "חברה וקהילה",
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
        community: "דיונים",
        title: "טיפים ללמידה לבגרות במדעי המחשב",
        body: "מי שכבר עבר את הבגרות, מה עזר לכם? אשמח לשמוע שיטות עבודה לתרגול שאלות ולחזרה.",
        author: "אנונימי",
        anonymous: true,
        score: 37,
        minutesAgo: 1700,
        comments: [comment("רונית שמעוני", "teacher", "אני אוסיף לפורום המחשבים אוסף שאלות מבחינות קודמות עם פתרונות.", 1600, now)],
      },
      now,
    ),
    // ---- Class forums ----
    post(
      {
        kind: "question",
        community: "שאלות",
        forumId: "math",
        title: "לא הבנתי איך מוצאים נקודות קיצון בלי נגזרת שנייה",
        body: "בשיעור הראינו שתי שיטות ואני מתבלבל מתי להשתמש באיזו. אפשר דוגמה קצרה?",
        author: "אנונימי",
        anonymous: true,
        score: 0,
        minutesAgo: 240,
        meToo: 11,
        comments: [
          comment("דנה לוי", "teacher", "שאלה מצוינת! אם הנגזרת מתחלפת מחיובית לשלילית זה מקסימום, ולהפך מינימום. נעשה דוגמה בשיעור הבא, ועד אז תנסו תרגיל 5 בדף.", 200, now),
        ],
      },
      now,
    ),
    post(
      {
        kind: "question",
        community: "שאלות",
        forumId: "math",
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
        community: "שאלות",
        forumId: "math",
        title: "מישהו רוצה ללמוד יחד לקראת המבחן?",
        body: "אני מארגן קבוצת למידה ביום ראשון אחרי הלימודים בספרייה.",
        author: "יובל מזרחי",
        score: 0,
        minutesAgo: 60,
        meToo: 4,
        comments: [comment("נועה כהן", "student", "אני בעניין!", 30, now)],
      },
      now,
    ),
    post(
      {
        kind: "question",
        community: "שאלות",
        forumId: "history",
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
        community: "שאלות",
        forumId: "history",
        title: "האם צריך לדעת תאריכים מדויקים לבוחן?",
        body: "או שמספיק להבין את רצף האירועים?",
        author: "אנונימי",
        anonymous: true,
        score: 0,
        minutesAgo: 90,
        meToo: 14,
        comments: [
          comment("אבי כהן", "teacher", "מספיק להבין רצף ושנים בקירוב. רק שלושה תאריכים מרכזיים שמופיעים בדף העבודה צריך לדעת במדויק.", 50, now),
        ],
      },
      now,
    ),
    post(
      {
        kind: "question",
        community: "שאלות",
        forumId: "cs",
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
        community: "שאלות",
        forumId: "cs",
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
    version: 1,
    accounts: demoAccounts(),
    currentUserId: null,
    posts,
    clubMembers: {},
    lessonVotes: {},
  };
}
