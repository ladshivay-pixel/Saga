import {
  CasinoWager,
  DailyAiPlan,
  DailyTarget,
  FlashcardDeck,
  GroupChatMessage,
  GroupMember,
  StudySession,
  SyllabusChapter,
  UserProfile,
} from '../types/index.ts';
import {
  MISSION52_CUSTOM_SCHEDULE_KEY,
  MISSION52_STORAGE_KEY,
  Mission52DaySchedule,
  normalizeMission52DaySchedule,
} from './mission52.ts';
import { FRESH_EPOCH_VERSION } from './aiSimulation.ts';

export const BACKUP_SCHEMA_VERSION = 1;

export interface SagaBackupPayload {
  schemaVersion: number;
  appName: 'SagaBWX';
  exportedAt: string;
  epochVersion: string;
  user: UserProfile;
  members: GroupMember[];
  messages: GroupChatMessage[];
  dailyTargets: DailyTarget[];
  chapters: SyllabusChapter[];
  sessions: StudySession[];
  wagers: CasinoWager[];
  decks: FlashcardDeck[];
  todayDistribution: { lectures: number; selfStudy: number; solving: number };
  userDailyStudyMap: Record<string, number>;
  dailyAiPlan: DailyAiPlan | null;
  chatDisabled: boolean;
  leaderboardDisabled: boolean;
  mission52Progress: Record<string, boolean>;
  mission52CustomSchedule: Mission52DaySchedule[] | null;
  extraStorageKeys: Record<string, string>;
}

export interface BackupStateInput {
  user: UserProfile;
  members: GroupMember[];
  messages: GroupChatMessage[];
  dailyTargets: DailyTarget[];
  chapters: SyllabusChapter[];
  sessions: StudySession[];
  wagers: CasinoWager[];
  decks: FlashcardDeck[];
  todayDistribution: { lectures: number; selfStudy: number; solving: number };
  userDailyStudyMap: Record<string, number>;
  dailyAiPlan: DailyAiPlan | null;
  chatDisabled: boolean;
  leaderboardDisabled: boolean;
}

const KNOWN_EXTRA_KEYS = [
  'pwx_last_daily_reset_key',
  'pwx_last_weekly_reset_key',
  'pwx_epoch_version',
];

export function buildFullBackupPayload(
  state: BackupStateInput,
  readStorage?: (key: string) => string | null
): SagaBackupPayload {
  const reader =
    readStorage ||
    ((k: string) => (typeof localStorage !== 'undefined' ? localStorage.getItem(k) : null));

  let mission52Progress: Record<string, boolean> = {};
  try {
    const raw = reader(MISSION52_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        mission52Progress = parsed;
      }
    }
  } catch {
    mission52Progress = {};
  }

  let mission52CustomSchedule: Mission52DaySchedule[] | null = null;
  try {
    const rawCustom = reader(MISSION52_CUSTOM_SCHEDULE_KEY);
    if (rawCustom) {
      const parsedCustom = JSON.parse(rawCustom);
      if (Array.isArray(parsedCustom) && parsedCustom.length > 0) {
        mission52CustomSchedule = parsedCustom.map((item, idx) =>
          normalizeMission52DaySchedule(item, idx)
        );
      }
    }
  } catch {
    mission52CustomSchedule = null;
  }

  const extraStorageKeys: Record<string, string> = {};
  for (const k of KNOWN_EXTRA_KEYS) {
    const v = reader(k);
    if (typeof v === 'string') {
      extraStorageKeys[k] = v;
    }
  }

  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    appName: 'SagaBWX',
    exportedAt: new Date().toISOString(),
    epochVersion: reader('pwx_epoch_version') || FRESH_EPOCH_VERSION,
    user: state.user,
    members: state.members,
    messages: state.messages,
    dailyTargets: state.dailyTargets,
    chapters: state.chapters,
    sessions: state.sessions,
    wagers: state.wagers,
    decks: state.decks,
    todayDistribution: {
      lectures: Number(state.todayDistribution?.lectures) || 0,
      selfStudy: Number(state.todayDistribution?.selfStudy) || 0,
      solving: Number(state.todayDistribution?.solving) || 0,
    },
    userDailyStudyMap: state.userDailyStudyMap || {},
    dailyAiPlan: state.dailyAiPlan || null,
    chatDisabled: Boolean(state.chatDisabled),
    leaderboardDisabled: Boolean(state.leaderboardDisabled),
    mission52Progress,
    mission52CustomSchedule,
    extraStorageKeys,
  };
}

export function parseAndValidateBackupPayload(rawText: string): {
  ok: true;
  payload: SagaBackupPayload;
} | {
  ok: false;
  error: string;
} {
  try {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Invalid save file format: expected JSON object.' };
    }

    if (parsed.appName && parsed.appName !== 'SagaBWX') {
      return { ok: false, error: 'This file is not a valid SagaBWX save file.' };
    }

    if (!parsed.user || typeof parsed.user !== 'object' || typeof parsed.user.name !== 'string') {
      return { ok: false, error: 'Save file is missing user profile data.' };
    }

    if (!Array.isArray(parsed.members)) {
      return { ok: false, error: 'Save file is missing squad members data.' };
    }

    const dist = parsed.todayDistribution || {};
    const mission52Progress =
      parsed.mission52Progress &&
      typeof parsed.mission52Progress === 'object' &&
      !Array.isArray(parsed.mission52Progress)
        ? parsed.mission52Progress
        : {};

    const mission52CustomSchedule = Array.isArray(parsed.mission52CustomSchedule)
      ? parsed.mission52CustomSchedule.map((item: any, idx: number) =>
          normalizeMission52DaySchedule(item, idx)
        )
      : null;

    const payload: SagaBackupPayload = {
      schemaVersion: Number(parsed.schemaVersion) || BACKUP_SCHEMA_VERSION,
      appName: 'SagaBWX',
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
      epochVersion:
        typeof parsed.epochVersion === 'string' ? parsed.epochVersion : FRESH_EPOCH_VERSION,
      user: parsed.user as UserProfile,
      members: parsed.members as GroupMember[],
      messages: Array.isArray(parsed.messages) ? (parsed.messages as GroupChatMessage[]) : [],
      dailyTargets: Array.isArray(parsed.dailyTargets)
        ? (parsed.dailyTargets as DailyTarget[])
        : [],
      chapters: Array.isArray(parsed.chapters) ? (parsed.chapters as SyllabusChapter[]) : [],
      sessions: Array.isArray(parsed.sessions) ? (parsed.sessions as StudySession[]) : [],
      wagers: Array.isArray(parsed.wagers) ? (parsed.wagers as CasinoWager[]) : [],
      decks: Array.isArray(parsed.decks) ? (parsed.decks as FlashcardDeck[]) : [],
      todayDistribution: {
        lectures: Math.max(0, Number(dist.lectures) || 0),
        selfStudy: Math.max(0, Number(dist.selfStudy) || 0),
        solving: Math.max(0, Number(dist.solving) || 0),
      },
      userDailyStudyMap:
        parsed.userDailyStudyMap && typeof parsed.userDailyStudyMap === 'object'
          ? (parsed.userDailyStudyMap as Record<string, number>)
          : {},
      dailyAiPlan:
        parsed.dailyAiPlan && typeof parsed.dailyAiPlan === 'object'
          ? (parsed.dailyAiPlan as DailyAiPlan)
          : null,
      chatDisabled: Boolean(parsed.chatDisabled),
      leaderboardDisabled: Boolean(parsed.leaderboardDisabled),
      mission52Progress,
      mission52CustomSchedule,
      extraStorageKeys:
        parsed.extraStorageKeys && typeof parsed.extraStorageKeys === 'object'
          ? (parsed.extraStorageKeys as Record<string, string>)
          : {},
    };

    return { ok: true, payload };
  } catch {
    return { ok: false, error: 'Could not parse save file. Please choose a valid .json backup.' };
  }
}

export function formatBackupFilename(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `sagabwx-full-save-${yyyy}-${mm}-${dd}-${hh}${min}.json`;
}
