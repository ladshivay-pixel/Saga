export type NavTab =
  | 'dashboard'
  | 'timer'
  | 'targets'
  | 'groups'
  | 'casino'
  | 'syllabus'
  | 'mission52'
  | 'analytics'
  | 'history'
  | 'settings'
  | 'admin';

export type Subject = 'Physics' | 'Mathematics' | 'Chemistry' | 'Other';
export type StudyType = 'Lectures' | 'Self Study' | 'Solving';

export type AccentTheme = 'cyber-cyan' | 'neon-purple' | 'emerald' | 'rose';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  joinedDate: string;
  totalFocusMinutes: number;
  totalSessions: number;
  coins: number;
  weeklyGoalHours: number;
  streakDays: number;
  streakShieldActive: boolean;
  studyCompanion: 'Rohan' | 'Aria';
  accentTheme: AccentTheme;
  wallpaper: string;
  privacy: {
    showStudyActivity: boolean;
    appearInRankings: boolean;
    showProfilePicture: boolean;
  };
}

export interface StudySession {
  id: string;
  date: string; // ISO date "YYYY-MM-DD" or label
  dateKey?: string; // "YYYY-MM-DD" IST cycle key
  timestamp: string; // "04:00 pm"
  subject: Subject;
  studyType: StudyType;
  durationMinutes: number;
  topic?: string;
}

export interface DailyTarget {
  id: string;
  text: string;
  completed: boolean;
  createdAt?: string;
  isAiSuggested?: boolean;
}

export interface SpacedRepetitionItem {
  id: string;
  topic: string;
  subject?: string;
  addedDate: string;
  nextReviewDate: string;
  intervalDays: number;
  reviewedCount: number;
}

export interface MemberSyllabusState {
  fullConfIds: string[];
  needsRevIds: string[];
}

export interface StudyDistribution {
  lectures: number;
  selfStudy: number;
  solving: number;
}

export interface GroupMember {
  id: string;
  name: string;
  avatar: string;
  role?: 'ADMIN' | 'OWNER';
  isCurrentUser?: boolean;
  isTopper?: boolean;
  joinedDate?: string;
  todayMinutes: number;
  yesterdayMinutes: number;
  thisWeekMinutes: number;
  totalFocusMinutes?: number;
  sessionsCount?: number;
  streakDays?: number;
  coins: number;
  isOnline?: boolean;
  isPaused?: boolean;
  manualTimeAdded?: number;
  studyingActivity?: string; // e.g. "Mathematics • 21m"
  activeSessionMinutes?: number;
  activeSessionSubject?: string;
  activeSessionStudyType?: StudyType;
  activeSessionStartedAt?: number;
  activeSessionLastCreditedAt?: number;
  sessionTargetMins?: number;
  cooldownUntil?: number;
  description?: string;
  dailyTargetHours?: number;
  isManualOverride?: boolean;
  dailyStudyMap?: Record<string, number>;
  studyDistribution?: StudyDistribution;
  syllabusState?: MemberSyllabusState;
  aiLastChapter?: string;
  aiCoachSummary?: string;
  subjectBreakdown?: {
    physicsMinutes: number;
    mathsMinutes: number;
    chemistryMinutes: number;
  };
  personality?: {
    archetype: string;
    maxDailyHours: number;
    disciplinePct: number;
    rhythmLabel: string;
  };
}

export interface GroupChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  avatarFallback?: string;
  role?: 'ADMIN' | 'OWNER';
  text: string;
  timestamp: string;
  replyTo?: {
    id?: string;
    senderName: string;
    text: string;
  };
  reactions?: { [emoji: string]: number };
  isAi?: boolean;
  isMe?: boolean;
  grouped?: boolean;
  mentionsMe?: boolean;
  isEdited?: boolean;
  isSystem?: boolean;
  systemText?: string;
}

export interface CasinoWager {
  id: string;
  opponentId: string;
  opponentName: string;
  durationHours: 12 | 24;
  stakedCoins: number;
  matchPot: number;
  status: 'active' | 'completed' | 'cancelled';
  userMinutes: number;
  opponentMinutes: number;
  createdAt: string;
  result?: {
    winner: 'user' | 'opponent' | 'tie';
    coinsEarned: number;
    refunded: number;
  };
}

export interface SyllabusChapter {
  id: string;
  name: string;
  subject: 'Physics' | 'Chemistry' | 'Mathematics';
  weightagePercent: number;
  status: 'full-confidence' | 'needs-revision' | 'not-started';
  highPriority?: boolean;
  priority?: 'High' | 'Medium' | 'Low';
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  question?: string;
  answer?: string;
  latex?: string;
  type?: 'formula' | 'concept' | 'trick';
}

export interface FlashcardDeck {
  id: string;
  title: string;
  subject: string;
  cardCount: number;
  cardsCount?: number;
  difficulty?: string;
  isAiGenerated?: boolean;
  cards: Flashcard[];
  createdAt: string;
}

export interface AiStudyInsights {
  headline: string;
  strength: string;
  nextAction: string;
  predictedPercentile: string;
  coachNote: string;
  source?: 'gemini' | 'adaptive-engine';
}

export interface AiSyllabusPlan {
  strategySummary: string;
  recommendedChapters: Array<{
    id: string;
    name: string;
    subject: 'Physics' | 'Chemistry' | 'Mathematics';
    reason: string;
    weightagePercent: number;
  }>;
  suggestedTargets: string[];
}

export interface DailyAiStudyBlock {
  id: string;
  memberId: string;
  memberName: string;
  subject: 'Physics' | 'Mathematics' | 'Chemistry';
  studyType: StudyType;
  chapterName: string;
  startMinuteOfDay: number; // IST minutes since 00:00 (0..1439)
  endMinuteOfDay: number; // IST minutes since 00:00 (0..1439)
  durationMinutes: number;
  completed?: boolean;
}

export interface DailyAiPlan {
  version?: number;
  dateKey: string;
  generatedAtMs: number;
  entryLockUntilMs: number;
  entryIstMinute: number;
  blocks: DailyAiStudyBlock[];
}

