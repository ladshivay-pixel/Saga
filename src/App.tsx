/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import Sidebar from './components/Sidebar.tsx';
import DashboardView from './components/DashboardView.tsx';
import TimerView from './components/TimerView.tsx';
import DailyTargetsView from './components/DailyTargetsView.tsx';
import GroupsView from './components/GroupsView.tsx';
import StudyCasinoView from './components/StudyCasinoView.tsx';
import SyllabusTrackerView from './components/SyllabusTrackerView.tsx';
import AnalyticsView from './components/AnalyticsView.tsx';
import HistoryView from './components/HistoryView.tsx';

import SettingsView from './components/SettingsView.tsx';
import AdminView from './components/AdminView.tsx';
import Mission52View from './components/Mission52View.tsx';
import { LoginView } from './components/LoginView.tsx';
import UserProfileModal from './components/UserProfileModal.tsx';

import {
  NavTab,
  UserProfile,
  StudySession,
  DailyTarget,
  GroupMember,
  GroupChatMessage,
  CasinoWager,
  SyllabusChapter,
  FlashcardDeck,
  Subject,
  StudyType,
  DailyAiPlan,
} from './types/index.ts';

import {
  INITIAL_USER,
  INITIAL_CHAT_MESSAGES,
  INITIAL_DAILY_TARGETS,
  INITIAL_CASINO_WAGERS,
  createFreshGroupMembers,
  createFreshSyllabusChapters,
} from './data/mockData.ts';

import { calculateCoinsEarned } from './utils/rules.ts';
import { safeReadStorageJson } from './utils/storage.ts';
import {
  FRESH_EPOCH_VERSION,
  getISTDate,
  syncSimulatedMembersWithTime,
  advanceSimulationStep,
  getAiMemberReply,
  findAllMembersByMention,
  stopMemberStudyTimer,
  startMemberStudyTimer,
  updateMemberHours,
  updateMemberStudyActivity,
  parseActiveSessionMinutes,
  ensureThreeToppersPresent,
  resetAllMembersFresh,
  commitMemberStudyMinutes,
  triggerAiStudyWave,
  clearNonManualAiActivity,
  generateWholeDayAiPlan,
  applyDailyPlanStep,
  MEMBER_PROFILES,
  PERSONALITY_PLAN_VERSION,
  syncMemberPersonalityMetadata,
  checkAndApplyISTResets,
} from './utils/aiSimulation.ts';
import {
  CurrentUserMemberSnapshot,
  getSharedMembersForServerSave,
  mergeServerMembersWithLocalUser,
  syncCurrentUserIntoMembers,
} from './utils/memberSync.ts';
import {
  buildFullBackupPayload,
  formatBackupFilename,
  parseAndValidateBackupPayload,
} from './utils/backupSync.ts';
import {
  MISSION52_CUSTOM_SCHEDULE_KEY,
  MISSION52_STORAGE_KEY,
} from './utils/mission52.ts';

const STUDY_STORAGE_KEYS = [
  'pwx_user',
  'pwx_members',
  'pwx_targets',
  'pwx_chapters',
  'pwx_sessions',
  'pwx_wagers',
  'pwx_decks',
  'pwx_distribution',
  'pwx_distribution_date_key',
  'pwx_daily_study_map',
  'pwx_last_daily_reset_key',
  'pwx_last_weekly_reset_key',
];

function runEpochResetIfNeeded(): boolean {
  try {
    if (localStorage.getItem('pwx_epoch_version') !== FRESH_EPOCH_VERSION) {
      STUDY_STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
      localStorage.setItem('pwx_epoch_version', FRESH_EPOCH_VERSION);
      return true;
    }
  } catch {
    // ignore storage errors
  }
  return false;
}

const JUST_MIGRATED_EPOCH = runEpochResetIfNeeded();

function computeRealStreakDays(
  map: Record<string, number>,
  todayKey: string,
  todayMinutes: number
): number {
  const merged: Record<string, number> = { ...map, [todayKey]: todayMinutes };
  const [y, m, d] = todayKey.split('-').map(Number);
  if (!y || !m || !d) {
    return Object.values(merged).filter((v) => v >= 120).length;
  }

  let cursor = new Date(Date.UTC(y, m - 1, d));
  if ((merged[todayKey] || 0) < 120) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const key = cursor.toISOString().slice(0, 10);
    if ((merged[key] || 0) >= 120) {
      streak++;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

function ensureAllMembersPresent(loaded: GroupMember[]): GroupMember[] {
  const baseFresh = createFreshGroupMembers();
  const map = new Map<string, GroupMember>();

  for (const initMem of baseFresh) {
    map.set(initMem.id, initMem);
  }

  for (const m of loaded) {
    const existingKey = Array.from(map.keys()).find((k) => {
      const item = map.get(k);
      if (m.isCurrentUser || m.id === 'user-me') {
        return Boolean(item?.isCurrentUser || item?.id === 'user-me');
      }
      if (item?.isCurrentUser || item?.id === 'user-me') {
        return false;
      }
      return (
        item?.id === m.id ||
        item?.name.toLowerCase() === m.name.toLowerCase()
      );
    });

    if (existingKey) {
      const existing = map.get(existingKey)!;
      const isTopperMember =
        existing.isTopper ||
        m.name === 'Saksham Jindal' ||
        m.name === 'Kabeer Chhillar' ||
        m.name === 'Shubham Kumar';
      map.set(existingKey, {
        ...existing,
        ...m,
        id: existing.id, // preserve canonical unique ID
        avatar: isTopperMember ? existing.avatar : m.avatar || existing.avatar,
        isTopper: isTopperMember || existing.isTopper,
        isCurrentUser: existing.isCurrentUser || m.isCurrentUser,
        role: isTopperMember ? undefined : m.role || existing.role,
      });
    } else {
      const safeId = m.id || `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      map.set(safeId, { ...m, id: safeId });
    }
  }

  return syncMemberPersonalityMetadata(
    syncSimulatedMembersWithTime(ensureThreeToppersPresent(Array.from(map.values())), 0, false)
  );
}

function getAuthHeaders(extra: Record<string, string> = {}): Record<string, string> {
  try {
    const token = sessionStorage.getItem('sagabwx_session_token');
    if (token) {
      return { ...extra, Authorization: `Bearer ${token}` };
    }
  } catch {
    // ignore storage errors
  }
  return extra;
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authChecked, setAuthChecked] = useState<boolean>(false);
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const migratedEpochRef = useRef<boolean>(JUST_MIGRATED_EPOCH);
  const appStateHydratedRef = useRef<boolean>(false);

  useEffect(() => {
    try {
      localStorage.removeItem('sagabwx_auth');
    } catch {
      // ignore
    }
    fetch('/api/auth/session', {
      credentials: 'include',
      headers: getAuthHeaders(),
    })
      .then((res) => (res.ok ? res.json() : { authenticated: false }))
      .then((data) => {
        setIsAuthenticated(Boolean(data?.authenticated));
      })
      .catch(() => {
        setIsAuthenticated(false);
      })
      .finally(() => {
        setAuthChecked(true);
      });
  }, []);

  const handleSignOut = () => {
    try {
      sessionStorage.removeItem('sagabwx_session_token');
      localStorage.removeItem('sagabwx_auth');
    } catch {
      // ignore
    }
    fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    setIsAuthenticated(false);
  };

  // Application state — 100% clean real data from this epoch forward
  const [user, setUser] = useState<UserProfile>(() => {
    if (JUST_MIGRATED_EPOCH) return INITIAL_USER;
    const parsed = safeReadStorageJson<Partial<UserProfile>>('pwx_user', {});
    return {
      ...INITIAL_USER,
      ...parsed,
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : INITIAL_USER.name,
      avatarUrl:
        typeof parsed.avatarUrl === 'string' && parsed.avatarUrl.trim()
          ? parsed.avatarUrl
          : INITIAL_USER.avatarUrl,
      privacy: {
        ...INITIAL_USER.privacy,
        ...(parsed.privacy && typeof parsed.privacy === 'object' ? parsed.privacy : {}),
      },
    };
  });

  const [members, setMembers] = useState<GroupMember[]>(() => {
    if (JUST_MIGRATED_EPOCH) {
      return checkAndApplyISTResets(
        syncMemberPersonalityMetadata(clearNonManualAiActivity(createFreshGroupMembers()))
      );
    }
    const parsed = safeReadStorageJson<GroupMember[]>('pwx_members', []);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return checkAndApplyISTResets(
        syncMemberPersonalityMetadata(clearNonManualAiActivity(ensureAllMembersPresent(parsed)))
      );
    }
    return checkAndApplyISTResets(
      syncMemberPersonalityMetadata(clearNonManualAiActivity(createFreshGroupMembers()))
    );
  });

  const [typingMember, setTypingMember] = useState<string | null>(null);
  const [lastChatGreetingTime, setLastChatGreetingTime] = useState<number>(0);

  const [messages, setMessages] = useState<GroupChatMessage[]>(() => {
    const parsed = safeReadStorageJson<GroupChatMessage[]>('pwx_messages', []);
    if (Array.isArray(parsed) && parsed.length >= 20) {
      return parsed;
    }
    return INITIAL_CHAT_MESSAGES;
  });

  const [dailyTargets, setDailyTargets] = useState<DailyTarget[]>(() => {
    if (JUST_MIGRATED_EPOCH) return INITIAL_DAILY_TARGETS;
    return safeReadStorageJson<DailyTarget[]>('pwx_targets', INITIAL_DAILY_TARGETS);
  });

  const [chapters, setChapters] = useState<SyllabusChapter[]>(() => {
    if (JUST_MIGRATED_EPOCH) return createFreshSyllabusChapters();
    const parsed = safeReadStorageJson<SyllabusChapter[]>('pwx_chapters', []);
    if (Array.isArray(parsed) && parsed.length >= 110) {
      return parsed;
    }
    return createFreshSyllabusChapters();
  });

  const [sessions, setSessions] = useState<StudySession[]>(() => {
    if (JUST_MIGRATED_EPOCH) return [];
    const rawSessions = safeReadStorageJson<StudySession[]>('pwx_sessions', []);
    const { dailyCycleKey, yesterdayCycleKey } = getISTDate();
    return rawSessions.map((s) => ({
      ...s,
      date: s.dateKey === dailyCycleKey ? 'Today' : s.dateKey === yesterdayCycleKey ? 'Yesterday' : s.date,
    }));
  });

  const [wagers, setWagers] = useState<CasinoWager[]>(() => {
    if (JUST_MIGRATED_EPOCH) return INITIAL_CASINO_WAGERS;
    return safeReadStorageJson<CasinoWager[]>('pwx_wagers', INITIAL_CASINO_WAGERS);
  });

  const [decks, setDecks] = useState<FlashcardDeck[]>(() => {
    if (JUST_MIGRATED_EPOCH) return [];
    return safeReadStorageJson<FlashcardDeck[]>('pwx_decks', []);
  });

  const [userDailyStudyMap, setUserDailyStudyMap] = useState<Record<string, number>>(() => {
    if (JUST_MIGRATED_EPOCH) return {};
    const map = safeReadStorageJson<Record<string, number>>('pwx_daily_study_map', {});
    const { dailyCycleKey } = getISTDate();
    const storedDistDate = localStorage.getItem('pwx_distribution_date_key');
    if (storedDistDate && storedDistDate !== dailyCycleKey) {
      const dist = safeReadStorageJson('pwx_distribution', { lectures: 0, selfStudy: 0, solving: 0 });
      const distTotal = (Number(dist.lectures) || 0) + (Number(dist.selfStudy) || 0) + (Number(dist.solving) || 0);
      if (distTotal > 0 && !map[storedDistDate]) {
        map[storedDistDate] = distTotal;
      }
    }
    return map;
  });

  // Today study mode distribution (starts fresh at 0 every day after 3:00 AM IST)
  const [todayDistribution, setTodayDistribution] = useState<{
    lectures: number;
    selfStudy: number;
    solving: number;
  }>(() => {
    const fallback = { lectures: 0, selfStudy: 0, solving: 0 };
    if (JUST_MIGRATED_EPOCH) return fallback;
    const { dailyCycleKey } = getISTDate();
    const storedDateKey = localStorage.getItem('pwx_distribution_date_key');
    if (storedDateKey && storedDateKey !== dailyCycleKey) {
      return fallback;
    }
    const lastDailyReset = localStorage.getItem('pwx_last_daily_reset_key');
    if (!storedDateKey && lastDailyReset && lastDailyReset === dailyCycleKey) {
      return fallback;
    }
    const parsed = safeReadStorageJson('pwx_distribution', fallback);
    return {
      lectures: Number(parsed.lectures) || 0,
      selfStudy: Number(parsed.selfStudy) || 0,
      solving: Number(parsed.solving) || 0,
    };
  });

  const currentTotalToday =
    (todayDistribution?.lectures || 0) +
    (todayDistribution?.selfStudy || 0) +
    (todayDistribution?.solving || 0);

  // Live timer tracking status for AI Co-Study Squad synchronization
  const [isUserStudying, setIsUserStudying] = useState(false);
  const [activeUserSubject, setActiveUserSubject] = useState<string>('Physics');
  const [activeUserElapsedMins, setActiveUserElapsedMins] = useState<number>(0);

  // Active Modals
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedMemberForProfile, setSelectedMemberForProfile] = useState<GroupMember | null>(null);
  const [casinoPreselectedOpponentId, setCasinoPreselectedOpponentId] = useState<string | null>(null);

  const [chatDisabled, setChatDisabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('sagabwx_chat_disabled');
    return saved !== null ? saved === 'true' : true;
  });

  useEffect(() => {
    localStorage.setItem('sagabwx_chat_disabled', String(chatDisabled));
  }, [chatDisabled]);

  const [leaderboardDisabled, setLeaderboardDisabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('pwx_leaderboard_disabled');
    return saved === 'true';
  });

  useEffect(() => {
    localStorage.setItem('pwx_leaderboard_disabled', String(leaderboardDisabled));
  }, [leaderboardDisabled]);

  // Whole-day AI study plan generated ONCE per IST day (with brief 45s entry buffer)
  const [dailyAiPlan, setDailyAiPlan] = useState<DailyAiPlan>(() => {
    const { dailyCycleKey: initialCycleKey } = getISTDate();
    if (!JUST_MIGRATED_EPOCH) {
      const savedPlan = localStorage.getItem('sagabwx_daily_ai_plan');
      if (savedPlan) {
        try {
          const parsed = JSON.parse(savedPlan) as DailyAiPlan;
          if (
            parsed &&
            parsed.version === PERSONALITY_PLAN_VERSION &&
            parsed.dateKey === initialCycleKey &&
            Array.isArray(parsed.blocks) &&
            parsed.blocks.length > 0
          ) {
            return {
              ...parsed,
              // Brief 45s idle buffer on entry so AI never starts instantly at t=0, then begins competing right after
              entryLockUntilMs: Date.now() + 45 * 1000,
            };
          }
        } catch {
          // generate fresh below
        }
      }
    }
    const generated = generateWholeDayAiPlan(
      syncMemberPersonalityMetadata(createFreshGroupMembers()),
      initialCycleKey,
      Date.now(),
      undefined,
      1
    );
    return { ...generated, entryLockUntilMs: Date.now() + 45 * 1000 };
  });

  const dailyAiPlanRef = useRef<DailyAiPlan>(dailyAiPlan);
  useEffect(() => {
    dailyAiPlanRef.current = dailyAiPlan;
    localStorage.setItem('sagabwx_daily_ai_plan', JSON.stringify(dailyAiPlan));
  }, [dailyAiPlan]);

  // Persist user & study data to localStorage
  useEffect(() => {
    localStorage.setItem('pwx_user', JSON.stringify(user));
  }, [user]);

  useEffect(() => {
    localStorage.setItem('pwx_daily_study_map', JSON.stringify(userDailyStudyMap));
  }, [userDailyStudyMap]);

  // On mount/unlock: sync server JSON DB only after verified authentication
  useEffect(() => {
    if (!isAuthenticated) return;
    if (migratedEpochRef.current) {
      migratedEpochRef.current = false;
      fetch('/api/reset-all-data', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
      }).catch(() => {});
      return;
    }
    const hadLocalUserBeforeFetch = Boolean(localStorage.getItem('pwx_user'));
    fetch('/api/members-db', {
      credentials: 'include',
      headers: getAuthHeaders(),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.members) && data.members.length > 0) {
          setMembers(
            checkAndApplyISTResets(
              mergeServerMembersWithLocalUser(
                data.members,
                (nonSelfServerMembers) =>
                  clearNonManualAiActivity(ensureAllMembersPresent(nonSelfServerMembers)),
                currentUserSnapshotRef.current
              )
            )
          );
        }
      })
      .catch(() => {});

    // Hydrate saved app state upon verified authentication
    fetch('/api/app-state', {
      credentials: 'include',
      headers: getAuthHeaders(),
    })
      .then((res) => res.json())
      .then((data) => {
        const st = data?.success ? data.state : null;
        if (!st || typeof st !== 'object') {
          appStateHydratedRef.current = true;
          return;
        }
        if (Array.isArray(st.chapters) && st.chapters.length >= 110) setChapters(st.chapters);
        if (Array.isArray(st.dailyTargets)) setDailyTargets(st.dailyTargets);
        const { dailyCycleKey: currentDayKey, yesterdayCycleKey: currentYestKey } = getISTDate();
        if (Array.isArray(st.sessions)) {
          setSessions(
            st.sessions.map((s: StudySession) => ({
              ...s,
              date:
                s.dateKey === currentDayKey
                  ? 'Today'
                  : s.dateKey === currentYestKey
                  ? 'Yesterday'
                  : s.date,
            }))
          );
        }
        if (st.todayDistribution && typeof st.todayDistribution === 'object') {
          const serverDateKey = st.todayDistributionDateKey;
          if (serverDateKey === currentDayKey) {
            setTodayDistribution({
              lectures: Number(st.todayDistribution.lectures) || 0,
              selfStudy: Number(st.todayDistribution.selfStudy) || 0,
              solving: Number(st.todayDistribution.solving) || 0,
            });
          } else {
            setTodayDistribution({ lectures: 0, selfStudy: 0, solving: 0 });
          }
        }
        if (st.userDailyStudyMap && typeof st.userDailyStudyMap === 'object') {
          setUserDailyStudyMap((prev) => ({ ...st.userDailyStudyMap, ...prev }));
        }
        if (typeof st.chatDisabled === 'boolean') setChatDisabled(st.chatDisabled);
        if (typeof st.leaderboardDisabled === 'boolean') setLeaderboardDisabled(st.leaderboardDisabled);
        if (st.user && typeof st.user === 'object') {
          setUser((prev) => ({
            ...prev,
            name:
              typeof prev.name === 'string' && prev.name.trim() && prev.name !== 'Shiv Sagá 🎵'
                ? prev.name
                : st.user.name || prev.name,
            coins: Math.max(prev.coins, Number(st.user.coins) || 0),
            totalFocusMinutes: Math.max(prev.totalFocusMinutes, Number(st.user.totalFocusMinutes) || 0),
            totalSessions: Math.max(prev.totalSessions, Number(st.user.totalSessions) || 0),
            streakDays: Math.max(prev.streakDays, Number(st.user.streakDays) || 0),
          }));
        }
        appStateHydratedRef.current = true;
      })
      .catch(() => {
        appStateHydratedRef.current = true;
      });
  }, [isAuthenticated]);

  // Debounced persist shared AI/peer members & app state to server-side JSON DB when authenticated
  useEffect(() => {
    localStorage.setItem('pwx_members', JSON.stringify(members));
    if (!isAuthenticated || !appStateHydratedRef.current) return;

    const timeout = setTimeout(() => {
      const sharedMembers = getSharedMembersForServerSave(members, user.id);
      if (sharedMembers.length > 0) {
        fetch('/api/members-db', {
          method: 'POST',
          credentials: 'include',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ members: sharedMembers }),
        }).catch(() => {});
      }

      fetch('/api/app-state', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          state: {
            user,
            chapters,
            dailyTargets,
            sessions,
            todayDistribution,
            todayDistributionDateKey: dailyCycleKey,
            userDailyStudyMap,
            chatDisabled,
            leaderboardDisabled,
          },
        }),
      }).catch(() => {});
    }, 1200);

    return () => clearTimeout(timeout);
  }, [
    isAuthenticated,
    members,
    user,
    chapters,
    dailyTargets,
    sessions,
    todayDistribution,
    userDailyStudyMap,
    chatDisabled,
    leaderboardDisabled,
  ]);

  useEffect(() => {
    localStorage.setItem('pwx_messages', JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    localStorage.setItem('pwx_targets', JSON.stringify(dailyTargets));
  }, [dailyTargets]);

  useEffect(() => {
    localStorage.setItem('pwx_chapters', JSON.stringify(chapters));
  }, [chapters]);

  useEffect(() => {
    localStorage.setItem('pwx_sessions', JSON.stringify(sessions));
  }, [sessions]);

  useEffect(() => {
    localStorage.setItem('pwx_wagers', JSON.stringify(wagers));
  }, [wagers]);

  useEffect(() => {
    const { dailyCycleKey: currentCycleKey } = getISTDate();
    localStorage.setItem('pwx_distribution', JSON.stringify(todayDistribution));
    localStorage.setItem('pwx_distribution_date_key', currentCycleKey);
  }, [todayDistribution]);

  useEffect(() => {
    localStorage.setItem('pwx_decks', JSON.stringify(decks));
  }, [decks]);

  // Compute weekly minutes from last 7 IST days in userDailyStudyMap + currentTotalToday
  const { istNow, dailyCycleKey, yesterdayCycleKey } = getISTDate();
  const thisWeekMinutes = (() => {
    const baseDate = new Date(istNow);
    if (istNow.getUTCHours() < 3) baseDate.setUTCDate(baseDate.getUTCDate() - 1);
    let total = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(baseDate);
      d.setUTCDate(baseDate.getUTCDate() - i);
      const key = d.toISOString().slice(0, 10);
      total += key === dailyCycleKey ? currentTotalToday : userDailyStudyMap[key] || 0;
    }
    return total;
  })();

  const buildCurrentUserSnapshot = (
    overrideUser?: Partial<Pick<UserProfile, 'name' | 'avatarUrl'>>
  ): CurrentUserMemberSnapshot => {
    const yesterdayMinutes = userDailyStudyMap[yesterdayCycleKey] || 0;
    const mergedDailyMap: Record<string, number> = { ...userDailyStudyMap };
    if (currentTotalToday > 0) {
      mergedDailyMap[dailyCycleKey] = currentTotalToday;
    }

    return {
      id: user.id,
      name: overrideUser?.name ?? user.name,
      avatarUrl: overrideUser?.avatarUrl ?? user.avatarUrl,
      coins: user.coins,
      todayMinutes: currentTotalToday,
      yesterdayMinutes,
      thisWeekMinutes,
      totalFocusMinutes: user.totalFocusMinutes,
      sessionsCount: user.totalSessions,
      streakDays: user.streakDays,
      dailyStudyMap: mergedDailyMap,
      studyDistribution: todayDistribution,
      syllabusState: {
        fullConfIds: chapters.filter((c) => c.status === 'full-confidence').map((c) => c.id),
        needsRevIds: chapters.filter((c) => c.status === 'needs-revision').map((c) => c.id),
      },
      studyingActivity: isUserStudying
        ? `${activeUserSubject} • ${activeUserElapsedMins}m`
        : undefined,
    };
  };

  const currentUserSnapshotRef = useRef<CurrentUserMemberSnapshot>(buildCurrentUserSnapshot());
  currentUserSnapshotRef.current = buildCurrentUserSnapshot();

  // Active 3:00 AM IST Daily Rollover Engine
  // Automatically saves yesterday's hours into history and resets today's hours for user and all members at 3:00 AM IST
  const activeCycleKeyRef = useRef<string>(dailyCycleKey);
  useEffect(() => {
    const handleIstRollover = () => {
      const {
        dailyCycleKey: currentKey,
        yesterdayCycleKey: currentYestKey,
        weeklyCycleKey: currentWeekKey,
      } = getISTDate();
      const lastDailyReset = localStorage.getItem('pwx_last_daily_reset_key');

      if (currentKey !== activeCycleKeyRef.current || (lastDailyReset && lastDailyReset !== currentKey)) {
        activeCycleKeyRef.current = currentKey;
        const previousDayKey = lastDailyReset || currentYestKey;
        localStorage.setItem('pwx_last_daily_reset_key', currentKey);
        localStorage.setItem('pwx_distribution_date_key', currentKey);

        // 1. Commit user's previous day distribution into userDailyStudyMap
        setTodayDistribution((prevDist) => {
          const prevTotal =
            (Number(prevDist?.lectures) || 0) +
            (Number(prevDist?.selfStudy) || 0) +
            (Number(prevDist?.solving) || 0);

          if (prevTotal > 0) {
            setUserDailyStudyMap((prevMap) => ({
              ...prevMap,
              [previousDayKey]: Math.max(prevMap[previousDayKey] || 0, prevTotal),
            }));
          }
          return { lectures: 0, selfStudy: 0, solving: 0 };
        });
        localStorage.setItem('pwx_distribution', JSON.stringify({ lectures: 0, selfStudy: 0, solving: 0 }));

        // 2. Clear any active user live study session
        setIsUserStudying(false);
        setActiveUserElapsedMins(0);

        // 3. Update session date labels (Today -> Yesterday)
        setSessions((prev) =>
          prev.map((s) => ({
            ...s,
            date: s.dateKey === currentKey ? 'Today' : s.dateKey === currentYestKey ? 'Yesterday' : s.date,
          }))
        );

        // 4. Reset members (save yesterdayMinutes, set todayMinutes to 0)
        setMembers((prevMembers) =>
          checkAndApplyISTResets(prevMembers, currentKey, currentYestKey, currentWeekKey)
        );

        // 5. Generate fresh daily plan for new IST day
        setDailyAiPlan(
          generateWholeDayAiPlan(
            syncMemberPersonalityMetadata(createFreshGroupMembers()),
            currentKey,
            Date.now(),
            undefined,
            1
          )
        );
      }
    };

    handleIstRollover();
    const interval = setInterval(handleIstRollover, 10000);
    window.addEventListener('focus', handleIstRollover);
    document.addEventListener('visibilitychange', handleIstRollover);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleIstRollover);
      document.removeEventListener('visibilitychange', handleIstRollover);
    };
  }, []);

  // Synchronize current user's live profile, heatmap, syllabus, & study stats 100% into the GroupMember record (`user-me`)
  useEffect(() => {
    const snapshot = buildCurrentUserSnapshot();
    setMembers((prev) => {
      const { members: next, changed } = syncCurrentUserIntoMembers(prev, snapshot);
      return changed ? next : prev;
    });
  }, [
    user,
    chapters,
    currentTotalToday,
    thisWeekMinutes,
    todayDistribution,
    userDailyStudyMap,
    dailyCycleKey,
    yesterdayCycleKey,
    isUserStudying,
    activeUserSubject,
    activeUserElapsedMins,
  ]);

  // Helper to commit minutes into self (updates user, map, streak, distribution, session log)
  const recordSelfMinutes = (
    deltaMinutes: number,
    subject: Subject = 'Physics',
    studyType: StudyType = 'Self Study',
    countAsSession: boolean = true
  ) => {
    const coinsEarned = deltaMinutes > 0 ? calculateCoinsEarned(deltaMinutes) : 0;
    const nextTodayTotal = Math.max(0, currentTotalToday + deltaMinutes);
    const { dailyCycleKey: cycleKey } = getISTDate();

    const nextMap = { ...userDailyStudyMap, [cycleKey]: nextTodayTotal };
    setUserDailyStudyMap(nextMap);

    const newStreak = computeRealStreakDays(nextMap, cycleKey, nextTodayTotal);

    setUser((prev) => ({
      ...prev,
      totalFocusMinutes: Math.max(0, prev.totalFocusMinutes + deltaMinutes),
      totalSessions: prev.totalSessions + (countAsSession && deltaMinutes > 0 ? 1 : 0),
      coins: Math.max(0, prev.coins + coinsEarned),
      streakDays: newStreak,
    }));

    setTodayDistribution((prev) => {
      if (studyType === 'Lectures') {
        return { ...prev, lectures: Math.max(0, prev.lectures + deltaMinutes) };
      }
      if (studyType === 'Self Study') {
        return { ...prev, selfStudy: Math.max(0, prev.selfStudy + deltaMinutes) };
      }
      return { ...prev, solving: Math.max(0, prev.solving + deltaMinutes) };
    });

    if (countAsSession && deltaMinutes > 0) {
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }).toLowerCase();
      const newSession: StudySession = {
        id: `sess-${Date.now()}`,
        date: 'Today',
        dateKey: cycleKey,
        timestamp: timeStr,
        subject,
        studyType,
        durationMinutes: deltaMinutes,
      };
      setSessions((prev) => [newSession, ...prev]);
    } else if (deltaMinutes < 0) {
      // Keep session logs & subject breakdown mathematically aligned when deducting accidental minutes
      let toDeduct = Math.abs(deltaMinutes);
      setSessions((prev) => {
        const next: StudySession[] = [];
        for (const s of prev) {
          if (toDeduct > 0 && (s.dateKey === cycleKey || s.date === 'Today')) {
            if (s.durationMinutes <= toDeduct) {
              toDeduct -= s.durationMinutes;
              continue;
            }
            next.push({ ...s, durationMinutes: s.durationMinutes - toDeduct });
            toDeduct = 0;
          } else {
            next.push(s);
          }
        }
        return next;
      });
    }
  };

  // Admin Tool Handlers
  const handleUpdateMemberHours = (memberId: string, newTotalMinutes: number) => {
    const isMe = memberId === user.id || memberId === 'user-me';
    if (isMe) {
      const diff = newTotalMinutes - currentTotalToday;
      recordSelfMinutes(diff, 'Physics', 'Self Study', false);
      return;
    }
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? updateMemberHours(m, newTotalMinutes) : m))
    );
  };

  const handleUpdateMemberCoins = (memberId: string, newCoins: number) => {
    const isMe = memberId === user.id || memberId === 'user-me';
    if (isMe) {
      setUser((prev) => ({ ...prev, coins: Math.max(0, newCoins) }));
    }
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, coins: Math.max(0, newCoins), isManualOverride: true } : m))
    );
  };

  const handleUpdateMemberName = (memberId: string, newName: string) => {
    const isMe = memberId === user.id || memberId === 'user-me';
    if (isMe) {
      setUser((prev) => ({ ...prev, name: newName }));
    }
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, name: newName, isManualOverride: true } : m))
    );
  };

  const handleUpdateMemberAvatar = (memberId: string, newAvatarUrl: string) => {
    const isMe = memberId === user.id || memberId === 'user-me';
    if (isMe) {
      setUser((prev) => ({ ...prev, avatarUrl: newAvatarUrl }));
    }
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, avatar: newAvatarUrl, isManualOverride: true } : m))
    );
  };

  const handleToggleMemberOnlineStatus = (memberId: string, isOnline: boolean) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, isOnline, isManualOverride: true } : m))
    );
  };

  const handleUpdateMemberRole = (memberId: string, role?: 'ADMIN' | 'OWNER') => {
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, role, isManualOverride: true } : m))
    );
  };

  const handleUpdateMemberActivity = (memberId: string, activityType?: string) => {
    const isMe = memberId === user.id || memberId === 'user-me';
    const trimmed = (activityType || '').trim();

    if (isMe && (trimmed === 'Active Now' || trimmed === 'Active Now in Chat' || trimmed === 'Break')) {
      const m = members.find((mem) => mem.id === memberId);
      if (m && m.studyingActivity) {
        const elapsed = m.activeSessionMinutes ?? parseActiveSessionMinutes(m.studyingActivity);
        if (elapsed > 0) {
          recordSelfMinutes(elapsed, 'Physics', 'Self Study', true);
        }
      }
      setIsUserStudying(false);
    }

    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? updateMemberStudyActivity(m, activityType || 'Active Now') : m))
    );
  };

  const handleStopMemberTimer = (memberId: string) => {
    const isMe = memberId === user.id || memberId === 'user-me';
    if (isMe) {
      const m = members.find((mem) => mem.id === memberId);
      if (m && m.studyingActivity) {
        const elapsed = m.activeSessionMinutes ?? parseActiveSessionMinutes(m.studyingActivity);
        if (elapsed > 0) {
          recordSelfMinutes(elapsed, 'Physics', 'Self Study', true);
        }
      }
      setIsUserStudying(false);
    }
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? stopMemberStudyTimer(m) : m))
    );
  };

  const handleStartMemberTimer = (memberId: string, subject: string, startMinutes: number = 0) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? startMemberStudyTimer(m, subject, startMinutes) : m))
    );
  };

  const handleRemoveMember = (memberId: string) => {
    setMembers((prev) => prev.filter((m) => m.id !== memberId));
  };

  const handleAddMember = (newMember: {
    name: string;
    description: string;
    dailyTargetHours: number;
    avatar: string;
    role?: 'ADMIN' | 'OWNER';
    preferredSubject?: 'Physics' | 'Mathematics' | 'Chemistry';
  }) => {
    const newM: GroupMember = {
      id: `m-custom-${Date.now()}`,
      name: newMember.name,
      avatar: newMember.avatar,
      description: newMember.description,
      dailyTargetHours: newMember.dailyTargetHours,
      role: newMember.role,
      todayMinutes: 0,
      yesterdayMinutes: 0,
      thisWeekMinutes: 0,
      totalFocusMinutes: 0,
      sessionsCount: 0,
      streakDays: 0,
      coins: 0,
      isOnline: true,
      isManualOverride: true,
      dailyStudyMap: {},
      studyDistribution: { lectures: 0, selfStudy: 0, solving: 0 },
      syllabusState: { fullConfIds: [], needsRevIds: [] },
      subjectBreakdown: { physicsMinutes: 0, mathsMinutes: 0, chemistryMinutes: 0 },
      joinedDate: 'Nov 2026',
    };
    setMembers((prev) => [...prev, newM]);
  };

  const handleWipeAllData = () => {
    STUDY_STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
    localStorage.setItem('pwx_epoch_version', FRESH_EPOCH_VERSION);
    setUser(INITIAL_USER);
    const freshMembers = syncMemberPersonalityMetadata(resetAllMembersFresh(createFreshGroupMembers()));
    setMembers(freshMembers);
    setDailyTargets([]);
    setChapters(createFreshSyllabusChapters());
    setSessions([]);
    setWagers([]);
    setDecks([]);
    setUserDailyStudyMap({});
    setTodayDistribution({ lectures: 0, selfStudy: 0, solving: 0 });
    setIsUserStudying(false);
    const { dailyCycleKey: freshKey } = getISTDate();
    const freshPlan = generateWholeDayAiPlan(freshMembers, freshKey, Date.now(), undefined, 1);
    setDailyAiPlan({ ...freshPlan, entryLockUntilMs: Date.now() + 45 * 1000 });
    fetch('/api/reset-all-data', {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders(),
    }).catch(() => {});
  };

  const handleRegenerateDailyPlan = () => {
    const { dailyCycleKey: cycleKey } = getISTDate();
    const syncedMembers = syncMemberPersonalityMetadata(members);
    const newPlan = generateWholeDayAiPlan(syncedMembers, cycleKey, Date.now(), undefined, 1);
    setDailyAiPlan({ ...newPlan, entryLockUntilMs: Date.now() + 45 * 1000 });
    setMembers((prev) => syncMemberPersonalityMetadata(clearNonManualAiActivity(prev)));
  };

  const handleTriggerAiWave = (mins: number = 35) => {
    setMembers((prev) => triggerAiStudyWave(prev, mins, Date.now()));
  };

  const handleExportBackup = () => {
    const payload = buildFullBackupPayload({
      user,
      members,
      messages,
      dailyTargets,
      chapters,
      sessions,
      wagers,
      decks,
      todayDistribution,
      userDailyStudyMap,
      dailyAiPlan,
      chatDisabled,
      leaderboardDisabled,
    });
    const jsonString = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = formatBackupFilename();
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleImportBackup = (rawJsonText: string): { ok: boolean; error?: string; summary?: string } => {
    const validated = parseAndValidateBackupPayload(rawJsonText);
    if (validated.ok === false) {
      return { ok: false, error: validated.error };
    }
    const { payload } = validated;

    try {
      localStorage.setItem('pwx_user', JSON.stringify(payload.user));
      localStorage.setItem('pwx_members', JSON.stringify(payload.members));
      localStorage.setItem('pwx_messages', JSON.stringify(payload.messages));
      localStorage.setItem('pwx_targets', JSON.stringify(payload.dailyTargets));
      localStorage.setItem('pwx_chapters', JSON.stringify(payload.chapters));
      localStorage.setItem('pwx_sessions', JSON.stringify(payload.sessions));
      localStorage.setItem('pwx_wagers', JSON.stringify(payload.wagers));
      localStorage.setItem('pwx_decks', JSON.stringify(payload.decks));
      localStorage.setItem('pwx_distribution', JSON.stringify(payload.todayDistribution));
      localStorage.setItem('pwx_daily_study_map', JSON.stringify(payload.userDailyStudyMap));
      localStorage.setItem('sagabwx_chat_disabled', String(payload.chatDisabled));
      localStorage.setItem('pwx_leaderboard_disabled', String(payload.leaderboardDisabled));
      localStorage.setItem(MISSION52_STORAGE_KEY, JSON.stringify(payload.mission52Progress || {}));
      if (payload.mission52CustomSchedule) {
        localStorage.setItem(
          MISSION52_CUSTOM_SCHEDULE_KEY,
          JSON.stringify(payload.mission52CustomSchedule)
        );
      } else {
        localStorage.removeItem(MISSION52_CUSTOM_SCHEDULE_KEY);
      }
      if (payload.dailyAiPlan) {
        localStorage.setItem('sagabwx_daily_ai_plan', JSON.stringify(payload.dailyAiPlan));
      }
      localStorage.setItem('pwx_epoch_version', FRESH_EPOCH_VERSION);
      Object.entries(payload.extraStorageKeys || {}).forEach(([k, v]) => {
        if (k !== 'pwx_epoch_version' && typeof v === 'string') {
          localStorage.setItem(k, v);
        }
      });
    } catch {
      // ignore storage errors
    }

    setUser(payload.user);
    setMembers(clearNonManualAiActivity(payload.members));
    setMessages(payload.messages);
    setDailyTargets(payload.dailyTargets);
    if (payload.chapters.length > 0) setChapters(payload.chapters);
    setSessions(payload.sessions);
    setWagers(payload.wagers);
    setDecks(payload.decks);
    setTodayDistribution(payload.todayDistribution);
    setUserDailyStudyMap(payload.userDailyStudyMap);
    if (payload.dailyAiPlan) setDailyAiPlan(payload.dailyAiPlan);
    setChatDisabled(payload.chatDisabled);
    setLeaderboardDisabled(payload.leaderboardDisabled);
    setIsUserStudying(false);

    if (isAuthenticated) {
      const sharedMembers = getSharedMembersForServerSave(payload.members, payload.user.id);
      fetch('/api/members-db', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ members: sharedMembers }),
      }).catch(() => {});
      fetch('/api/app-state', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          state: {
            user: payload.user,
            chapters: payload.chapters,
            dailyTargets: payload.dailyTargets,
            sessions: payload.sessions,
            todayDistribution: payload.todayDistribution,
            userDailyStudyMap: payload.userDailyStudyMap,
            chatDisabled: payload.chatDisabled,
            leaderboardDisabled: payload.leaderboardDisabled,
          },
        }),
      }).catch(() => {});
    }

    return {
      ok: true,
      summary: `Restored "${payload.user.name}", ${payload.members.length} squad members, ${payload.sessions.length} sessions, and Mission 52 progress!`,
    };
  };

  const handleRestoreToppers = () => {
    setMembers((prev) => ensureThreeToppersPresent(prev));
  };

  const handleAiBoostMember = (memberId: string, mins: number = 25) => {
    const isMe = memberId === user.id || memberId === 'user-me';
    if (isMe) {
      recordSelfMinutes(mins, 'Physics', 'Solving', true);
      return;
    }
    setMembers((prev) =>
      prev.map((m) => {
        if (m.id !== memberId) return m;
        const pref = MEMBER_PROFILES[m.name]?.preferredSubject || 'Physics';
        return commitMemberStudyMinutes(m, mins, pref, 'Solving', undefined, true);
      })
    );
  };

  // Handler: When a timer session finishes
  const handleSaveSession = ({
    subject,
    studyType,
    durationMinutes,
  }: {
    subject: Subject;
    studyType: StudyType;
    durationMinutes: number;
    durationSeconds: number;
  }) => {
    const coinsEarned = calculateCoinsEarned(durationMinutes);
    recordSelfMinutes(durationMinutes, subject, studyType, true);
    setIsUserStudying(false);

    if (!chatDisabled && durationMinutes >= 25) {
      const chatMsg: GroupChatMessage = {
        id: `msg-${Date.now()}`,
        senderId: user.id,
        senderName: user.name,
        senderAvatar: user.avatarUrl,
        text: `🔥 Completed a ${durationMinutes}m focus session in ${subject} (${studyType})! +🪙 ${coinsEarned} coins earned.`,
        timestamp: 'Just now',
        reactions: { '🔥': 2, '👏': 1 },
      };
      setMessages((prev) => [...prev, chatMsg]);
    }
  };

  // Handler: Manual add missing time
  const handleAddManualTime = (minutes: number) => {
    recordSelfMinutes(minutes, 'Physics', 'Self Study', true);
  };

  // Handler: Remove accidental time
  const handleRemoveAccidentalTime = (minutes: number) => {
    recordSelfMinutes(-minutes, 'Physics', 'Self Study', false);
  };

  // Handler: Timer status change syncs AI Co-Study Squad live
  const handleTimerStatusChange = (
    studying: boolean,
    subjectName?: string,
    elapsedMinutes?: number
  ) => {
    setIsUserStudying(studying);
    if (subjectName) setActiveUserSubject(subjectName);
    if (typeof elapsedMinutes === 'number') setActiveUserElapsedMins(elapsedMinutes);
    if (studying) {
      setMembers((prev) => syncSimulatedMembersWithTime(prev, currentTotalToday, true));
    }
  };

  // Live sleep-window safety sync on mount/focus (NO random AI studying on site entry)
  useEffect(() => {
    setMembers((prev) => syncSimulatedMembersWithTime(prev, currentTotalToday, isUserStudying));

    const handleFocus = () => {
      setMembers((prev) => syncSimulatedMembersWithTime(prev, currentTotalToday, isUserStudying));
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [currentTotalToday, isUserStudying]);

  // Apply the once-per-day pre-generated schedule every 10s (zero continuous AI rolling or API calls)
  useEffect(() => {
    if (!isAuthenticated) return;

    const timer = setInterval(() => {
      const nowMs = Date.now();
      const { dailyCycleKey: activeKey } = getISTDate();
      let pendingPlanUpdate: DailyAiPlan | null = null;

      setMembers((prevMembers) => {
        let activePlan = dailyAiPlanRef.current;
        if (activePlan.dateKey !== activeKey || activePlan.version !== PERSONALITY_PLAN_VERSION) {
          activePlan = generateWholeDayAiPlan(
            syncMemberPersonalityMetadata(prevMembers),
            activeKey,
            nowMs,
            undefined,
            1
          );
          activePlan = { ...activePlan, entryLockUntilMs: nowMs + 45 * 1000 };
        }
        const { members: nextMembers, plan: updatedPlan } = applyDailyPlanStep(
          prevMembers,
          activePlan,
          nowMs
        );
        // Also advance any admin-triggered manual timers
        const withManualAdvanced = nextMembers.map((m) => {
          if (!m.isManualOverride || !m.studyingActivity) return m;
          const [advanced] = advanceSimulationStep([m], currentTotalToday, isUserStudying, nowMs);
          return advanced || m;
        });
        pendingPlanUpdate = updatedPlan;
        return withManualAdvanced;
      });

      queueMicrotask(() => {
        if (pendingPlanUpdate) {
          setDailyAiPlan(pendingPlanUpdate);
        }
      });
    }, 10000);

    return () => clearInterval(timer);
  }, [isAuthenticated, currentTotalToday, isUserStudying]);

  // Auto-greeting when user clicks "Group Chat" tab
  const handleGroupChatActive = () => {
    if (chatDisabled) return;
    const now = Date.now();
    if (now - lastChatGreetingTime < 45000) return;

    const eligibleOnline = members.filter((m) => !m.isCurrentUser && m.isOnline);
    if (eligibleOnline.length === 0) return;

    setLastChatGreetingTime(now);
    const greeter = eligibleOnline[Math.floor(Math.random() * eligibleOnline.length)];

    setTimeout(async () => {
      setTypingMember(greeter.name);
      try {
        const text = await getAiMemberReply({
          sender: greeter,
          userMessage: `yo guys, ${user.name} just joined the group chat!`,
          isMentioned: false,
          recentMessages: messages,
        });

        const timeStr =
          'Today, ' +
          new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).toLowerCase();
        const botMsg: GroupChatMessage = {
          id: `msg-${Date.now()}`,
          senderId: greeter.id,
          senderName: greeter.name,
          senderAvatar: greeter.avatar,
          role: greeter.role,
          text,
          timestamp: timeStr,
          reactions: { '🔥': 1 },
        };
        setMessages((prev) => [...prev, botMsg]);
      } catch (err) {
        console.error('Error generating AI greeting:', err);
      } finally {
        setTypingMember(null);
      }
    }, 600);
  };

  // Group chat message send with 24x7 AI personas & instant mention replies
  const handleSendChatMessage = async (text: string, replyTo?: { senderName: string; text: string }) => {
    if (chatDisabled) return;
    const now = new Date();
    const timeStr =
      'Today, ' + now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).toLowerCase();
    const userMsg: GroupChatMessage = {
      id: `msg-${Date.now()}`,
      senderId: user.id,
      senderName: user.name,
      senderAvatar: user.avatarUrl,
      text,
      timestamp: timeStr,
      isMe: true,
      replyTo,
    };

    setMessages((prev) => [...prev, userMsg]);
    const updatedHistory = [...messages, userMsg];

    const targetedMap = new Map<string, GroupMember>();

    if (replyTo?.senderName) {
      const sLower = replyTo.senderName.toLowerCase();
      const repliedMember = members.find((m) => {
        if (m.isCurrentUser) return false;
        const mLower = m.name.toLowerCase();
        if (mLower.includes(sLower) || sLower.includes(mLower)) return true;
        const meta = MEMBER_PROFILES[m.name];
        if (meta && meta.aliases) {
          return meta.aliases.some((alias) => sLower.includes(alias.toLowerCase()));
        }
        return false;
      });
      if (repliedMember) {
        targetedMap.set(repliedMember.id, repliedMember);
      }
    }

    const mentionedMembers = findAllMembersByMention(text, members);
    for (const m of mentionedMembers) {
      targetedMap.set(m.id, m);
    }

    const targetedList = Array.from(targetedMap.values());

    if (targetedList.length > 0) {
      const targetIds = new Set(targetedList.map((t) => t.id));

      setMembers((prev) =>
        prev.map((m) =>
          targetIds.has(m.id)
            ? {
                ...m,
                isOnline: true,
                studyingActivity: undefined,
                isPaused: false,
              }
            : m
        )
      );

      targetedList.forEach((respondingMember, index) => {
        const typingDelay = 80 + index * 850;
        const replyDelay = 450 + index * 950;

        setTimeout(() => setTypingMember(respondingMember.name), typingDelay);

        setTimeout(async () => {
          try {
            const replyText = await getAiMemberReply({
              sender: respondingMember,
              userMessage: text,
              replyTo: index === 0 ? replyTo : undefined,
              isMentioned: true,
              recentMessages: updatedHistory,
            });

            const botMsg: GroupChatMessage = {
              id: `msg-${Date.now() + index + 2}`,
              senderId: respondingMember.id,
              senderName: respondingMember.name,
              senderAvatar: respondingMember.avatar,
              role: respondingMember.role,
              text: replyText,
              timestamp: 'Just now',
              replyTo: {
                senderName: user.name,
                text: text.slice(0, 45) + (text.length > 45 ? '...' : ''),
              },
              reactions: { '🔥': 1 },
            };

            setMessages((prev) => [...prev, botMsg]);
          } catch (err) {
            console.error('Error generating AI reply:', err);
          } finally {
            setTypingMember((curr) => (curr === respondingMember.name ? null : curr));
          }
        }, replyDelay);
      });

      return;
    }

    const nonUserMembers = members.filter((m) => !m.isCurrentUser);
    // Pick 2 active/topper members (e.g., Saksham Jindal and Kabeer Chhillar or random) to make chat lively
    const responder1 =
      nonUserMembers.find((m) => m.name === 'Saksham Jindal') ||
      nonUserMembers[Math.floor(Math.random() * nonUserMembers.length)];
    const responder2 =
      nonUserMembers.find((m) => m.name === 'Kabeer Chhillar' && m.id !== responder1?.id) ||
      nonUserMembers.find((m) => m.id !== responder1?.id) ||
      responder1;

    const responders = [responder1, responder2].filter(Boolean) as GroupMember[];

    responders.forEach((respondingMember, index) => {
      const typingDelay = 150 + index * 900;
      const replyDelay = 600 + index * 1100;

      setMembers((prev) =>
        prev.map((m) => (m.id === respondingMember.id ? { ...m, isOnline: true, studyingActivity: undefined } : m))
      );

      setTimeout(() => setTypingMember(respondingMember.name), typingDelay);

      setTimeout(async () => {
        try {
          const replyText = await getAiMemberReply({
            sender: respondingMember,
            userMessage: text,
            replyTo: index === 0 ? replyTo : undefined,
            isMentioned: false,
            recentMessages: updatedHistory,
          });

          const botMsg: GroupChatMessage = {
            id: `msg-${Date.now() + index + 5}`,
            senderId: respondingMember.id,
            senderName: respondingMember.name,
            senderAvatar: respondingMember.avatar,
            role: respondingMember.role,
            text: replyText,
            timestamp: 'Just now',
            reactions: { '🔥': 1 },
          };

          setMessages((prev) => [...prev, botMsg]);
        } catch (err) {
          console.error('Error generating AI reply:', err);
        } finally {
          setTypingMember((curr) => (curr === respondingMember.name ? null : curr));
        }
      }, replyDelay);
    });
  };

  // Inter-AI chat loop (strictly disabled when chatDisabled is true)
  useEffect(() => {
    if (chatDisabled) return;

    const interAiInterval = setInterval(async () => {
      if (chatDisabled) return;

      const activeAiMembers = members.filter(
        (m) => !m.isCurrentUser && m.isOnline && !m.studyingActivity
      );

      if (activeAiMembers.length < 2) return;
      if (Math.random() > 0.45) return;

      const sender = activeAiMembers[Math.floor(Math.random() * activeAiMembers.length)];
      const targetList = activeAiMembers.filter((m) => m.id !== sender.id);
      if (targetList.length === 0) return;
      const target = targetList[Math.floor(Math.random() * targetList.length)];

      try {
        const res = await fetch('/api/ai/inter-ai-chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            senderName: sender.name,
            targetName: target.name,
            recentMessages: messages.slice(-5),
          }),
        });

        if (res.ok) {
          const data = await res.json();
          if (data.text) {
            const timeStr =
              'Today, ' +
              new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).toLowerCase();
            const msgA: GroupChatMessage = {
              id: `msg-${Date.now()}`,
              senderId: sender.id,
              senderName: sender.name,
              senderAvatar: sender.avatar,
              role: sender.role,
              text: data.text,
              timestamp: timeStr,
              reactions: { '🔥': 1 },
            };
            setMessages((prev) => [...prev, msgA]);

            setTimeout(async () => {
              setTypingMember(target.name);
              setTimeout(async () => {
                try {
                  const replyRes = await fetch('/api/ai/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      senderName: target.name,
                      senderRole: target.role,
                      userMessage: data.text,
                      replyTo: { senderName: sender.name, text: data.text },
                      recentMessages: [...messages.slice(-5), msgA],
                    }),
                  });
                  if (replyRes.ok) {
                    const replyData = await replyRes.json();
                    if (replyData.text) {
                      const msgB: GroupChatMessage = {
                        id: `msg-${Date.now() + 1}`,
                        senderId: target.id,
                        senderName: target.name,
                        senderAvatar: target.avatar,
                        role: target.role,
                        text: replyData.text,
                        timestamp: 'Just now',
                        replyTo: { senderName: sender.name, text: data.text },
                        reactions: { '😂': 1 },
                      };
                      setMessages((prev) => [...prev, msgB]);
                    }
                  }
                } catch (e) {
                  console.warn('Target reply failed:', e);
                } finally {
                  setTypingMember(null);
                }
              }, 1200);
            }, 2000);
          }
        }
      } catch (err) {
        console.warn('Inter-AI conversation failed:', err);
      }
    }, 20000);

    return () => clearInterval(interAiInterval);
  }, [members, messages, chatDisabled]);

  const handleDeleteMessage = (msgId: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== msgId));
  };

  const handleEditMessage = (msgId: string, newText: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, text: newText, isEdited: true } : m))
    );
  };

  const handleToggleReaction = (msgId: string, emoji: string) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== msgId) return m;
        const currentReactions = m.reactions || {};
        const currentCount = currentReactions[emoji] || 0;
        return {
          ...m,
          reactions: {
            ...currentReactions,
            [emoji]: currentCount + 1,
          },
        };
      })
    );
  };

  const handleToggleTarget = (id: string) => {
    setDailyTargets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const handleAddTarget = (text: string) => {
    const newT: DailyTarget = {
      id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text,
      completed: false,
    };
    setDailyTargets((prev) => [...prev, newT]);
  };

  const handleDeleteTarget = (id: string) => {
    setDailyTargets((prev) => prev.filter((t) => t.id !== id));
  };

  const handleUpdateChapterStatus = (id: string, status: SyllabusChapter['status']) => {
    setChapters((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
  };

  const handleResetTracker = () => {
    setChapters(createFreshSyllabusChapters());
  };

  const handleCreateWager = (wagerData: Omit<CasinoWager, 'id' | 'createdAt'>) => {
    const newWager: CasinoWager = {
      ...wagerData,
      id: `wager-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: 'Just now',
    };
    setUser((prev) => ({ ...prev, coins: prev.coins - wagerData.stakedCoins }));
    setWagers((prev) => [newWager, ...prev]);
  };

  const handleSaveFlashcardDeck = (deck: FlashcardDeck) => {
    setDecks((prev) => [deck, ...prev]);
  };

  const handleDeleteFlashcardDeck = (deckId: string) => {
    setDecks((prev) => prev.filter((d) => d.id !== deckId));
  };

  // Wallpaper mapping
  const wallpaperMap: Record<string, string | null> = {
    'Atmospheric Minimalist': '/background/3.jpeg',
    'Cyber Neon Grid': '/background/1.jpeg',
    'Deep Focus Nebula': '/background/2.jpeg',
    'Midnight Galaxy': '/background/4.jpeg',
    'Cosmic Dark': null,
  };
  const activeWallpaperUrl =
    wallpaperMap[user.wallpaper] !== undefined ? wallpaperMap[user.wallpaper] : '/background/3.jpeg';

  if (!authChecked) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#070e1b] text-slate-200 p-4">
        <div className="flex flex-col items-center gap-3">
          <img
            src="/bwx-logo.png"
            alt="SagaBWX"
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-2xl object-cover shadow-[0_0_25px_rgba(0,212,255,0.28)]"
          />
          <p className="text-xs font-bold tracking-wider uppercase text-cyan-300/80">
            Verifying private room session...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <LoginView
        initialName={user.name}
        initialAvatarUrl={user.avatarUrl}
        onLogin={(profile) => {
          if (profile?.sessionToken) {
            try {
              sessionStorage.setItem('sagabwx_session_token', profile.sessionToken);
            } catch {
              // ignore
            }
          }
          const nextName = profile?.name?.trim() || user.name;
          const nextAvatar = profile?.avatarUrl || user.avatarUrl;
          if (profile?.name || profile?.avatarUrl) {
            setUser((prev) => ({
              ...prev,
              name: profile.name?.trim() || prev.name,
              avatarUrl: profile.avatarUrl || prev.avatarUrl,
            }));
          }
          const loginSnapshot = buildCurrentUserSnapshot({
            name: nextName,
            avatarUrl: nextAvatar,
          });
          currentUserSnapshotRef.current = loginSnapshot;
          // Ensure zero AI members immediately start studying at t=0 when unlocking; begins after 45s entry buffer
          setMembers((prev) =>
            syncCurrentUserIntoMembers(clearNonManualAiActivity(prev), loginSnapshot).members
          );
          setDailyAiPlan((prev) => ({
            ...prev,
            entryLockUntilMs: Date.now() + 45 * 1000,
          }));
          setIsAuthenticated(true);
          setCurrentTab('dashboard');
        }}
      />
    );
  }

  return (
    <div className="relative h-[100dvh] max-h-[100dvh] w-full flex bg-[#050811] text-slate-100 overflow-hidden">
      {/* Background Wallpaper Backdrop */}
      {activeWallpaperUrl && (
        <div
          className="fixed inset-0 bg-cover bg-center pointer-events-none transition-all duration-700"
          style={{
            backgroundImage: `url(${activeWallpaperUrl})`,
            filter: 'brightness(0.85) contrast(1.05) saturate(1.1)',
          }}
        />
      )}
      <div className="fixed inset-0 bg-gradient-to-b from-[#070d1e]/40 via-[#050914]/35 to-[#03060d]/45 backdrop-blur-[2px] pointer-events-none" />

      {/* Collapsible Left Sidebar */}
      {currentTab !== 'timer' && (
        <Sidebar
          currentTab={currentTab}
          onSelectTab={(tab) => setCurrentTab(tab)}
          user={user}
          onOpenProfile={() => {
            setSelectedMemberForProfile(null);
            setShowProfileModal(true);
          }}
        />
      )}

      {/* Main Content Area */}
      <main
        className={`app-main relative z-10 flex-1 min-w-0 h-full ${
          currentTab === 'timer'
            ? '!p-0 !overflow-hidden'
            : currentTab === 'groups'
            ? '!p-3 sm:!p-5 lg:!p-6 !overflow-hidden flex flex-col'
            : 'overflow-y-auto'
        }`}
      >
        {currentTab === 'dashboard' && (
          <DashboardView
            user={user}
            todayStudyMinutes={currentTotalToday}
            thisWeekMinutes={thisWeekMinutes}
            todayDistribution={todayDistribution}
            chapters={chapters}
            isTimerActive={isUserStudying}
            onNavigate={(tab) => setCurrentTab(tab)}
            onStartSession={() => setCurrentTab('timer')}
            onOpenProfile={() => {
              setSelectedMemberForProfile(null);
              setShowProfileModal(true);
            }}
            onAddManualTimeType={(type, mins) => {
              recordSelfMinutes(mins, 'Physics', type, true);
            }}
          />
        )}

        {currentTab === 'timer' && (
          <TimerView
            user={user}
            members={members}
            dailyTargets={dailyTargets}
            leaderboardDisabled={leaderboardDisabled}
            onToggleTarget={handleToggleTarget}
            onAddTarget={handleAddTarget}
            onDeleteTarget={handleDeleteTarget}
            onSaveSession={handleSaveSession}
            onAddManualTime={handleAddManualTime}
            onRemoveAccidentalTime={handleRemoveAccidentalTime}
            onTimerStatusChange={handleTimerStatusChange}
            onBack={() => setCurrentTab('dashboard')}
            onOpenMemberProfile={(m) => {
              setSelectedMemberForProfile(m);
              setShowProfileModal(true);
            }}
          />
        )}

        {currentTab === 'targets' && (
          <DailyTargetsView
            targets={dailyTargets}
            chapters={chapters}
            onToggleTarget={handleToggleTarget}
            onAddTarget={handleAddTarget}
            onDeleteTarget={handleDeleteTarget}
            onStartTimer={() => setCurrentTab('timer')}
          />
        )}

        {currentTab === 'groups' && (
          <GroupsView
            user={user}
            members={members}
            messages={messages}
            chatDisabled={chatDisabled}
            leaderboardDisabled={leaderboardDisabled}
            onSendMessage={handleSendChatMessage}
            onDeleteMessage={handleDeleteMessage}
            onEditMessage={handleEditMessage}
            onToggleReaction={handleToggleReaction}
            onStartTimer={() => setCurrentTab('timer')}
            onStopMemberTimer={handleStopMemberTimer}
            onOpenMemberProfile={(m) => {
              setSelectedMemberForProfile(m);
              setShowProfileModal(true);
            }}
            onBack={() => setCurrentTab('dashboard')}
            onNavigateToCasino={(m) => {
              if (m) setCasinoPreselectedOpponentId(m.id);
              setCurrentTab('casino');
            }}
            typingMember={typingMember}
            onGroupChatActive={handleGroupChatActive}
          />
        )}

        {currentTab === 'casino' && (
          <StudyCasinoView
            user={user}
            members={members}
            wagers={wagers}
            onCreateWager={handleCreateWager}
            initialOpponentId={casinoPreselectedOpponentId}
            onOpenMemberProfile={(m) => {
              setSelectedMemberForProfile(m);
              setShowProfileModal(true);
            }}
          />
        )}

        {currentTab === 'syllabus' && (
          <SyllabusTrackerView
            chapters={chapters}
            todayMinutes={currentTotalToday}
            onUpdateChapterStatus={handleUpdateChapterStatus}
            onResetTracker={handleResetTracker}
            onAddTarget={handleAddTarget}
          />
        )}

        {currentTab === 'mission52' && <Mission52View />}

        {currentTab === 'analytics' && (
          <AnalyticsView
            user={user}
            todayMinutes={currentTotalToday}
            thisWeekMinutes={thisWeekMinutes}
            todayDistribution={todayDistribution}
            sessions={sessions}
            dailyStudyMap={userDailyStudyMap}
            chapters={chapters}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
          />
        )}

        {currentTab === 'history' && <HistoryView sessions={sessions} />}

        {currentTab === 'settings' && (
          <SettingsView
            user={user}
            onUpdateUser={(updated) => setUser((prev) => ({ ...prev, ...updated }))}
            onClearData={handleWipeAllData}
            onSignOut={handleSignOut}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
          />
        )}

        {currentTab === 'admin' && (
          <AdminView
            user={user}
            members={members}
            chatDisabled={chatDisabled}
            onToggleChatDisabled={setChatDisabled}
            leaderboardDisabled={leaderboardDisabled}
            onToggleLeaderboardDisabled={setLeaderboardDisabled}
            onResyncSchedule={() =>
              setMembers((prev) => syncSimulatedMembersWithTime(prev, currentTotalToday, isUserStudying))
            }
            onUpdateMemberHours={handleUpdateMemberHours}
            onUpdateMemberCoins={handleUpdateMemberCoins}
            onUpdateMemberName={handleUpdateMemberName}
            onUpdateMemberAvatar={handleUpdateMemberAvatar}
            onToggleMemberOnlineStatus={handleToggleMemberOnlineStatus}
            onUpdateMemberRole={handleUpdateMemberRole}
            onUpdateMemberActivity={handleUpdateMemberActivity}
            onStopMemberTimer={handleStopMemberTimer}
            onStartMemberTimer={handleStartMemberTimer}
            onRemoveMember={handleRemoveMember}
            onAddMember={handleAddMember}
            onWipeAllData={handleWipeAllData}
            onTriggerAiWave={handleTriggerAiWave}
            onRestoreToppers={handleRestoreToppers}
            onAiBoostMember={handleAiBoostMember}
            dailyAiPlan={dailyAiPlan}
            onRegenerateDailyPlan={handleRegenerateDailyPlan}
          />
        )}
      </main>

      {/* User Profile Modal */}
      {showProfileModal && (
        <UserProfileModal
          user={user}
          selectedMember={selectedMemberForProfile}
          chapters={chapters}
          userTodayMinutes={currentTotalToday}
          userTodayDistribution={todayDistribution}
          userDailyStudyMap={userDailyStudyMap}
          onClose={() => setShowProfileModal(false)}
          onChallengeWager={(member) => {
            setShowProfileModal(false);
            setCasinoPreselectedOpponentId(member.id);
            setCurrentTab('casino');
          }}
          onOpenSyllabusTracker={() => {
            setShowProfileModal(false);
            setCurrentTab('syllabus');
          }}
          onOpenSettings={() => {
            setShowProfileModal(false);
            setCurrentTab('settings');
          }}
          onSignOut={() => {
            setShowProfileModal(false);
            handleSignOut();
          }}
        />
      )}
    </div>
  );
}
