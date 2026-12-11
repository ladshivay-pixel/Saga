import {
  UserProfile,
  GroupMember,
  GroupChatMessage,
  DailyTarget,
  SyllabusChapter,
  StudySession,
  CasinoWager,
} from '../types/index.ts';
import { INITIAL_SYLLABUS_CHAPTERS as RAW_SYLLABUS_CHAPTERS } from './syllabusData.ts';
import { AUTHENTIC_CHAT_MESSAGES } from './chatMessagesData.ts';

export const INITIAL_USER: UserProfile = {
  id: 'user-me',
  name: 'Shiv Sagá 🎵',
  email: 'ladsaga9@gmail.com',
  avatarUrl:
    'https://lh3.googleusercontent.com/a/ACg8ocJfQT_zwsMccouP8gaSy1q7reSSHnYUuDrVyQEWejAnhpnoxQ=s96-c',
  joinedDate: 'Nov 2026',
  totalFocusMinutes: 0,
  totalSessions: 0,
  coins: 0,
  weeklyGoalHours: 40,
  streakDays: 0,
  streakShieldActive: false,
  studyCompanion: 'Rohan',
  accentTheme: 'cyber-cyan',
  wallpaper: 'Atmospheric Minimalist',
  privacy: {
    showStudyActivity: true,
    appearInRankings: true,
    showProfilePicture: true,
  },
};

export const TOPPERS_ROSTER_SEED: Array<{
  id: string;
  name: string;
  avatar: string;
  description: string;
  coins: number;
  dailyTargetHours: number;
}> = [
  {
    id: 'm-saksham',
    name: 'Saksham Jindal',
    avatar: '/assets/aistudio/USER1_dc2cf97c.jpg',
    description: 'AIR 1 • AIR 1 Machine • 5:25 AM riser, 85m deep Physics blocks, 10m micro-breaks',
    coins: 0,
    dailyTargetHours: 13,
  },
  {
    id: 'm-kabeer',
    name: 'Kabeer Chhillar',
    avatar: '/assets/aistudio/USER2_58277245.jpg',
    description: 'AIR 2 • Speedrunner • 5:35 AM riser, relentless Calculus & Vector-3D sprints',
    coins: 0,
    dailyTargetHours: 12.5,
  },
  {
    id: 'm-shubham',
    name: 'Shubham Kumar',
    avatar: '/assets/aistudio/USER3_f57b704d.jpg',
    description: 'AIR 1 • Perfectionist • Early riser, NCERT & Chemistry 100%ile marathoner',
    coins: 0,
    dailyTargetHours: 12.5,
  },
];

export function createFreshSyllabusChapters(): SyllabusChapter[] {
  return RAW_SYLLABUS_CHAPTERS.map((ch) => ({
    ...ch,
    status: 'not-started' as const,
  }));
}

export const INITIAL_SYLLABUS_CHAPTERS: SyllabusChapter[] = createFreshSyllabusChapters();

export function createFreshGroupMembers(): GroupMember[] {
  const freshBase = (
    overrides: Partial<GroupMember> & Pick<GroupMember, 'id' | 'name' | 'avatar'>
  ): GroupMember => ({
    todayMinutes: 0,
    yesterdayMinutes: 0,
    thisWeekMinutes: 0,
    totalFocusMinutes: 0,
    sessionsCount: 0,
    streakDays: 0,
    coins: 0,
    isOnline: false,
    manualTimeAdded: 0,
    dailyStudyMap: {},
    studyDistribution: { lectures: 0, selfStudy: 0, solving: 0 },
    syllabusState: { fullConfIds: [], needsRevIds: [] },
    subjectBreakdown: { physicsMinutes: 0, mathsMinutes: 0, chemistryMinutes: 0 },
    joinedDate: 'Nov 2026',
    ...overrides,
  });

  return [
    freshBase({
      id: 'user-me',
      name: 'Shiv Sagá 🎵',
      avatar:
        'https://lh3.googleusercontent.com/a/ACg8ocJfQT_zwsMccouP8gaSy1q7reSSHnYUuDrVyQEWejAnhpnoxQ=s96-c',
      isCurrentUser: true,
      coins: 0,
      isOnline: true,
      description: 'JEE 2027 Aspirant',
      dailyTargetHours: 10,
    }),
    // 3 Previous-Year Toppers
    ...TOPPERS_ROSTER_SEED.map((topper) =>
      freshBase({
        id: topper.id,
        name: topper.name,
        avatar: topper.avatar,
        isTopper: true,
        isOnline: false,
        coins: 0,
        description: topper.description,
        dailyTargetHours: topper.dailyTargetHours,
      })
    ),
    freshBase({
      id: 'm-punjabii',
      name: 'Punjabii dubre aa gye oyeeee🕺',
      avatar: '',
      role: 'ADMIN',
      coins: 0,
      isOnline: false,
      description: 'High-Energy Grinder • Heavy Chemistry & PYQ sets (60–75m bursts)',
      dailyTargetHours: 9,
    }),
    freshBase({
      id: 'm-gourav',
      name: 'Gourav Saini',
      avatar:
        'https://lh3.googleusercontent.com/a/ACg8ocJ5ojtIWqLMMyMUcwPTpI-ky0vXoiei2ePaZLyfI_P1EwNhzTSl=s288-c-no',
      role: 'OWNER',
      coins: 0,
      isOnline: false,
      description: 'Consistent Captain • Disciplined 50–60m Electrostatics & PYQ blocks',
      dailyTargetHours: 7.5,
    }),
    freshBase({
      id: 'm-captain',
      name: 'Captain Self-Sabotage😮‍💨',
      avatar:
        'https://lh3.googleusercontent.com/a/ACg8ocJAAzYnMQyQR9jLP5i7zdfAx5lxq3Y7ExUI4YhX59XMtpL4Nw=s96-c',
      role: 'ADMIN',
      coins: 0,
      isOnline: false,
      description: 'Chronic Procrastinator • Late starter, 20–30m sprints with long breaks',
      dailyTargetHours: 2.5,
    }),
    freshBase({
      id: 'm-sarthak',
      name: 'Sarthak Rai',
      avatar: 'https://i.ibb.co/SXQrMYfD/image-jpg.jpg',
      coins: 0,
      isOnline: false,
      description: 'Chai-Break Strategist • Organic Chemistry solver with relaxed chai breaks',
      dailyTargetHours: 7,
    }),
    freshBase({
      id: 'm-sneha',
      name: 'Sneha Yadav',
      avatar:
        'https://lh3.googleusercontent.com/a/ACg8ocLG06x8mN7sBWDEKjlXYCn7WlTe6iZIMC6T7k_UaYFxa5ZqfsKGow=s96-c',
      coins: 0,
      isOnline: false,
      description: 'Competitive Sprinter • Evening Calculus & Study Casino challenger',
      dailyTargetHours: 7,
    }),
    freshBase({
      id: 'm-sunandan',
      name: 'Sunandan Jandial',
      avatar:
        'https://lh3.googleusercontent.com/a/ACg8ocKUadanBMyBqpnPE9zOmzHMZUnSelrRmfZGc27xzn9cESLux20C=s96-c',
      coins: 0,
      isOnline: false,
      description: 'Evening Tactician • Rotational Mechanics & Vector 3D balanced pace',
      dailyTargetHours: 6.5,
    }),
    freshBase({
      id: 'm-gunvardhan',
      name: 'Gunvardhan Sharma',
      avatar:
        'https://lh3.googleusercontent.com/a/ACg8ocIEgm4_erOw778DL7UXE-9rO3nQooHVnRyFbrpR3B_021b6rw=s96-c',
      coins: 0,
      isOnline: false,
      description: 'Steady Concept Builder • Moderate 45m Kinematics & Modern Physics blocks',
      dailyTargetHours: 5.5,
    }),
    freshBase({
      id: 'm-kavya',
      name: 'Kavya Rai',
      avatar:
        'https://lh3.googleusercontent.com/a/ACg8ocJqlJNN_jPk9B6d5n9jwbhsdm14ePdKGgdxG87TY39Hsy0AKBy9=s96-c',
      coins: 0,
      isOnline: false,
      description: 'Neat Note-Maker • Organized NCERT Organic notes & afternoon revisions',
      dailyTargetHours: 5.5,
    }),
    freshBase({
      id: 'm-seraphic',
      name: 'Seraphic 🌸',
      avatar:
        'https://lh3.googleusercontent.com/a/ACg8ocK0BClWy5we1ejbevlFHtrBT-y-_QDFbjXwFoJ_I38O0m3puy0=s96-c',
      coins: 0,
      isOnline: false,
      description: 'Calm Lofi Scholar • Peaceful 40m lofi Maths blocks, sleeps early',
      dailyTargetHours: 4.5,
    }),
    freshBase({
      id: 'm-ghazi',
      name: 'GHAZI ABBAS ♡',
      avatar:
        'https://lh3.googleusercontent.com/a/ACg8ocI_lgd2IU0fGqb8aT0QWy8TveEL57OON4pvJa-oJ7OfAURCkQ=s96-c',
      coins: 0,
      isOnline: false,
      description: 'Night Marathoner • Strong evening Physics & Coordinate Geometry push',
      dailyTargetHours: 8,
    }),
    freshBase({
      id: 'm-rudransh',
      name: 'Rudransh Ranka',
      avatar:
        'https://lh3.googleusercontent.com/a/ACg8ocKIsswpNQfumwj6q6DwRm7uWP8XuGA_cgl9g4-fN_3yrDIfxw=s96-c',
      coins: 0,
      isOnline: false,
      description: 'Afternoon Starter • Starts near noon, casual 35–45m Chemistry drills',
      dailyTargetHours: 4,
    }),
    freshBase({
      id: 'm-gorilla',
      name: '💢Angry Gorilla🦍!!',
      avatar:
        'https://lh3.googleusercontent.com/a/ACg8ocJYhhSDhfzc6zVD7WNEKJqzabH5jyAbrFio52oZ_QxD4DeSw3c=s96-c',
      coins: 0,
      isOnline: false,
      description: 'Burst Rage-Solver • High-intensity Mechanics sprints with cooldowns',
      dailyTargetHours: 6,
    }),
    freshBase({
      id: 'm-beast',
      name: 'Beast',
      avatar:
        'https://lh3.googleusercontent.com/a/ACg8ocIIlRryyGIbIT1LQVu2u0hN2hJGLDGRbOJDbb8u3LXjgmxjzQ=s96-c',
      coins: 0,
      isOnline: false,
      description: 'Late-Night Owl • Sleeps through mornings, wakes at 2 PM for night Algebra',
      dailyTargetHours: 3.5,
    }),
    freshBase({
      id: 'm-zara',
      name: 'Zara Is bac',
      avatar:
        'https://lh3.googleusercontent.com/a/ACg8ocImfXK59oSi-MurBJF8GKDtLxXGFuxaksdgEnNzAbJCpnpnDA=s96-c',
      coins: 0,
      isOnline: false,
      description: 'Comeback Pacer • Steady low-burnout 35m comeback revision blocks',
      dailyTargetHours: 4,
    }),
    freshBase({
      id: 'm-worrior',
      name: 'worrior',
      avatar:
        'https://lh3.googleusercontent.com/a/ACg8ocIVQvzoryHyk7ptzzrDaLR-455ZbnL-Ebeam1cPnGoXrMXllg=s96-c',
      coins: 0,
      isOnline: false,
      description: 'Mock-Test Analyst • Afternoon & evening PYQ analysis blocks',
      dailyTargetHours: 5,
    }),
  ];
}

export const INITIAL_GROUP_MEMBERS: GroupMember[] = createFreshGroupMembers();

export const INITIAL_CHAT_MESSAGES: GroupChatMessage[] = AUTHENTIC_CHAT_MESSAGES;

export const INITIAL_DAILY_TARGETS: DailyTarget[] = [];

export const INITIAL_STUDY_SESSIONS: StudySession[] = [];

export const INITIAL_CASINO_WAGERS: CasinoWager[] = [];
