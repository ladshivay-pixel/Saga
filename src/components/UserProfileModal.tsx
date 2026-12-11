import { useState, useMemo, useEffect, useRef } from 'react';
import {
  X,
  Settings,
  Mail,
  Target,
  ArrowRight,
  LogOut,
} from 'lucide-react';
import {
  GroupMember,
  UserProfile,
  SyllabusChapter,
} from '../types/index.ts';
import { formatDurationHoursMinutes } from '../utils/rules.ts';
import { INITIAL_SYLLABUS_CHAPTERS } from '../data/syllabusData.ts';
import { getISTDate, getMemberPersonality } from '../utils/aiSimulation.ts';

interface UserProfileModalProps {
  user: UserProfile;
  selectedMember: GroupMember | null;
  chapters?: SyllabusChapter[];
  userTodayMinutes?: number;
  userTodayDistribution?: { lectures: number; selfStudy: number; solving: number };
  userDailyStudyMap?: Record<string, number>;
  onClose: () => void;
  onChallengeWager?: (member: GroupMember) => void;
  onOpenSyllabusTracker: () => void;
  onOpenSettings?: () => void;
  onSignOut?: () => void;
}

function getInitialLetter(name: string): string {
  if (!name) return 'P';
  const clean = name.replace(/^[\p{Emoji}\s\p{P}]+/u, '').trim();
  if (clean.length > 0) return clean[0].toUpperCase();
  return name.trim()[0]?.toUpperCase() || 'P';
}

function getIntensityLevel(mins: number): number {
  if (mins <= 0) return 0;
  if (mins < 60) return 1;
  if (mins < 150) return 2;
  if (mins < 270) return 3;
  if (mins < 420) return 4;
  return 5;
}

function computeMemberSyllabusStats(
  fullIds: string[],
  revIds: string[],
  allChapters: SyllabusChapter[]
) {
  const fullSet = new Set(fullIds);
  const revSet = new Set(revIds);
  const totalCh = allChapters.length || 110;
  const fullConf = allChapters.filter((c) => fullSet.has(c.id)).length;
  const needsRev = allChapters.filter((c) => revSet.has(c.id) && !fullSet.has(c.id)).length;
  const coveredCh = fullConf + needsRev;
  const coveredPct = Math.round((coveredCh / totalCh) * 100);
  const marks = Math.min(
    300,
    Math.round(
      allChapters
        .filter((c) => fullSet.has(c.id))
        .reduce((sum, c) => sum + c.weightagePercent * 3, 0)
    )
  );
  const jeePct = Math.round((fullConf / totalCh) * 100);
  const hpChapters = allChapters.filter((c) => c.highPriority);
  const hpTotal = hpChapters.length || 28;
  const hpMastered = hpChapters.filter((c) => fullSet.has(c.id)).length;
  const hpPct = Math.round((hpMastered / hpTotal) * 100);

  const countSub = (sub: 'Physics' | 'Chemistry' | 'Mathematics') => {
    const subList = allChapters.filter((c) => c.subject === sub);
    const total = subList.length || 1;
    const fullCount = subList.filter((c) => fullSet.has(c.id)).length;
    const revCount = subList.filter((c) => revSet.has(c.id) && !fullSet.has(c.id)).length;
    return {
      total,
      fullCount,
      revCount,
      pct: Math.round(((fullCount + revCount) / total) * 100),
      fullPct: Math.round((fullCount / total) * 100),
      revPct: Math.round((revCount / total) * 100),
    };
  };

  return {
    totalCh,
    fullConf,
    needsRev,
    coveredCh,
    coveredPct,
    marks,
    jeePct,
    hpMastered,
    hpTotal,
    hpPct,
    phy: countSub('Physics'),
    chem: countSub('Chemistry'),
    math: countSub('Mathematics'),
  };
}

export default function UserProfileModal({
  user,
  selectedMember,
  chapters = [],
  userTodayMinutes = 0,
  userTodayDistribution = { lectures: 0, selfStudy: 0, solving: 0 },
  userDailyStudyMap = {},
  onClose,
  onChallengeWager,
  onOpenSyllabusTracker,
  onOpenSettings,
  onSignOut,
}: UserProfileModalProps) {
  const [imgError, setImgError] = useState(false);
  const heatmapScrollRef = useRef<HTMLDivElement>(null);

  const isViewingSelf =
    !selectedMember ||
    selectedMember.isCurrentUser ||
    selectedMember.id === user.id ||
    selectedMember.id === 'user-me';

  const activeName = isViewingSelf ? user.name : selectedMember?.name || 'Member';
  const activeAvatar = isViewingSelf ? user.avatarUrl : selectedMember?.avatar || '';
  const memberPersonality = useMemo(
    () => (!isViewingSelf && selectedMember ? getMemberPersonality(selectedMember) : null),
    [isViewingSelf, selectedMember]
  );

  useEffect(() => {
    setImgError(false);
  }, [activeName, activeAvatar]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (heatmapScrollRef.current) {
      heatmapScrollRef.current.scrollLeft = heatmapScrollRef.current.scrollWidth;
    }
  }, [activeName]);

  const fallbackLetter = useMemo(() => getInitialLetter(activeName), [activeName]);

  const stats = useMemo(() => {
    const allChapters = chapters.length > 0 ? chapters : INITIAL_SYLLABUS_CHAPTERS;

    if (isViewingSelf) {
      const totalFocusMin = user.totalFocusMinutes || 0;
      const lecMin = userTodayDistribution.lectures || 0;
      const selfMin = userTodayDistribution.selfStudy || 0;
      const solMin = userTodayDistribution.solving || 0;
      const todaySum = lecMin + selfMin + solMin;
      const distBase = Math.max(1, todaySum);

      const lecPct = todaySum > 0 ? Math.round((lecMin / distBase) * 100) : 0;
      const selfPct = todaySum > 0 ? Math.round((selfMin / distBase) * 100) : 0;
      const solPct = todaySum > 0 ? Math.max(0, 100 - lecPct - selfPct) : 0;

      const fullIds = allChapters.filter((c) => c.status === 'full-confidence').map((c) => c.id);
      const revIds = allChapters.filter((c) => c.status === 'needs-revision').map((c) => c.id);
      const syl = computeMemberSyllabusStats(fullIds, revIds, allChapters);

      return {
        joinedText: user.joinedDate || 'Nov 2026',
        totalFocusStr: formatDurationHoursMinutes(totalFocusMin),
        totalFocusMinutes: totalFocusMin,
        todayMinutes: userTodayMinutes || 0,
        sessions: user.totalSessions || 0,
        coins: user.coins || 0,
        lecTimeStr: formatDurationHoursMinutes(lecMin),
        selfTimeStr: formatDurationHoursMinutes(selfMin),
        solTimeStr: formatDurationHoursMinutes(solMin),
        lecPct,
        selfPct,
        solPct,
        syl,
      };
    }

    // Any other member (online, studying, OR offline — 100% real tracked data!)
    const member = selectedMember!;
    const todayMins = member.todayMinutes || 0;
    const dist = member.studyDistribution || { lectures: 0, selfStudy: 0, solving: 0 };
    const distRawSum = dist.lectures + dist.selfStudy + dist.solving;

    const lecMin = distRawSum > 0 ? dist.lectures : 0;
    const selfMin = distRawSum > 0 ? dist.selfStudy : 0;
    const solMin = distRawSum > 0 ? dist.solving : 0;
    const distBase = Math.max(1, lecMin + selfMin + solMin);

    const lecPct = todayMins > 0 && distRawSum > 0 ? Math.round((lecMin / distBase) * 100) : 0;
    const selfPct = todayMins > 0 && distRawSum > 0 ? Math.round((selfMin / distBase) * 100) : 0;
    const solPct =
      todayMins > 0 && distRawSum > 0 ? Math.max(0, 100 - lecPct - selfPct) : 0;

    const totalFocusMinutes = member.totalFocusMinutes ?? member.thisWeekMinutes ?? member.todayMinutes ?? 0;
    const fullIds = member.syllabusState?.fullConfIds || [];
    const revIds = member.syllabusState?.needsRevIds || [];
    const syl = computeMemberSyllabusStats(fullIds, revIds, INITIAL_SYLLABUS_CHAPTERS);

    return {
      joinedText: member.joinedDate || 'Nov 2026',
      totalFocusStr: formatDurationHoursMinutes(totalFocusMinutes),
      totalFocusMinutes,
      todayMinutes: todayMins,
      sessions: member.sessionsCount || 0,
      coins: member.coins || 0,
      lecTimeStr: formatDurationHoursMinutes(lecMin),
      selfTimeStr: formatDurationHoursMinutes(selfMin),
      solTimeStr: formatDurationHoursMinutes(solMin),
      lecPct,
      selfPct,
      solPct,
      syl,
    };
  }, [isViewingSelf, selectedMember, user, chapters, userTodayMinutes, userTodayDistribution]);

  // Real 9-Month Heatmap driven 100% by actual logged study maps (0 synthetic fake cells)
  const heatmapWeeks = useMemo(() => {
    const totalDays = 280;
    const weeksCount = 40;
    const { istNow, dailyCycleKey } = getISTDate();
    const dayOfWeek = istNow.getUTCDay();
    const startDate = new Date(istNow);
    const offsetDays = 279 - (6 - dayOfWeek);
    startDate.setUTCDate(startDate.getUTCDate() - offsetDays);

    const activeMap: Record<string, number> = isViewingSelf
      ? userDailyStudyMap
      : selectedMember?.dailyStudyMap || {};

    const dayCells: Array<{
      dateKey: string;
      dateStr: string;
      isFuture: boolean;
      totalMins: number;
      intensity: number;
    }> = [];

    for (let i = 0; i < totalDays; i++) {
      const cur = new Date(startDate);
      cur.setUTCDate(startDate.getUTCDate() + i);
      const dateKey = cur.toISOString().slice(0, 10);
      const isFuture = dateKey > dailyCycleKey;
      const dateStr = cur.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      });

      if (isFuture) {
        dayCells.push({ dateKey, dateStr, isFuture: true, totalMins: 0, intensity: 0 });
        continue;
      }

      let totalMins = 0;
      if (dateKey === dailyCycleKey) {
        totalMins = isViewingSelf ? userTodayMinutes || 0 : selectedMember?.todayMinutes || 0;
      } else {
        totalMins = activeMap[dateKey] || 0;
      }

      dayCells.push({
        dateKey,
        dateStr,
        isFuture: false,
        totalMins,
        intensity: getIntensityLevel(totalMins),
      });
    }

    const cols: typeof dayCells[] = [];
    for (let w = 0; w < weeksCount; w++) {
      cols.push(dayCells.slice(w * 7, w * 7 + 7));
    }
    return cols;
  }, [isViewingSelf, selectedMember, userTodayMinutes, userDailyStudyMap]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl p-3 sm:p-6 bg-[#070e1c] border border-cyan-500/30 shadow-2xl custom-scrollbar">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-30 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-all cursor-pointer shadow-lg"
          title="Close Profile"
          aria-label="Close Profile"
        >
          <X size={18} />
        </button>

        <div className="profile-page" style={{ margin: 0, maxWidth: '100%' }}>
          {/* 1. PROFILE HERO CARD */}
          <div className="profile-hero-card">
            {isViewingSelf && onOpenSettings && (
              <button
                type="button"
                className="profile-settings-btn"
                onClick={() => {
                  onClose();
                  onOpenSettings();
                }}
                title="Settings"
                aria-label="Settings"
              >
                <Settings size={20} />
              </button>
            )}

            <div className="profile-orb profile-orb-1"></div>
            <div className="profile-orb profile-orb-2"></div>

            <div className="profile-avatar-wrap">
              {activeAvatar && !imgError ? (
                <img
                  src={activeAvatar}
                  alt={activeName}
                  className="profile-avatar-img"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                />
              ) : (
                <div className="profile-avatar-fallback">{fallbackLetter}</div>
              )}
              <div className="avatar-status-ring"></div>
            </div>

            <div className="profile-identity">
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <h1 className="profile-name">{activeName}</h1>
                {!isViewingSelf && selectedMember?.isTopper && (
                  <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] font-black uppercase tracking-wider">
                    TOPPER
                  </span>
                )}
              </div>
              {isViewingSelf && user.email && (
                <div className="profile-email">
                  <Mail size={13} />
                  <span>{user.email}</span>
                </div>
              )}
              {!isViewingSelf && selectedMember && (
                <div style={{ marginTop: '0.4rem', display: 'flex', justifyContent: 'center' }}>
                  {selectedMember.studyingActivity ? (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '3px 10px',
                        borderRadius: '9999px',
                        background: 'rgba(16, 185, 129, 0.15)',
                        border: '1px solid rgba(16, 185, 129, 0.35)',
                        color: '#6ee7b7',
                        fontSize: '11px',
                        fontWeight: 600,
                      }}
                    >
                      <span
                        style={{
                          width: '7px',
                          height: '7px',
                          borderRadius: '50%',
                          background: selectedMember.isPaused ? '#f59e0b' : '#10b981',
                        }}
                      />
                      {selectedMember.isPaused ? 'Paused • ' : 'Studying Live • '}
                      {selectedMember.studyingActivity}
                    </span>
                  ) : selectedMember.isOnline ? (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '3px 10px',
                        borderRadius: '9999px',
                        background: 'rgba(6, 182, 212, 0.15)',
                        border: '1px solid rgba(6, 182, 212, 0.35)',
                        color: '#67e8f9',
                        fontSize: '11px',
                        fontWeight: 600,
                      }}
                    >
                      <span
                        style={{
                          width: '7px',
                          height: '7px',
                          borderRadius: '50%',
                          background: '#06b6d4',
                        }}
                      />
                      Active Now in Chat
                    </span>
                  ) : (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '3px 10px',
                        borderRadius: '9999px',
                        background: 'rgba(100, 116, 139, 0.2)',
                        border: '1px solid rgba(100, 116, 139, 0.35)',
                        color: '#94a3b8',
                        fontSize: '11px',
                        fontWeight: 500,
                      }}
                    >
                      Offline • Saved Real Stats
                    </span>
                  )}
                </div>
              )}
              <div className="profile-joined">
                <span>Active Since {stats.joinedText}</span>
              </div>
            </div>

            <div className="profile-stats">
              <div className="profile-stat">
                <div className="pstat-icon cyan">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10"></circle>
                    <path d="M12 6v6l4 2"></path>
                  </svg>
                </div>
                <span className="pstat-value">{stats.totalFocusStr}</span>
                <span className="pstat-label">Total Focus</span>
              </div>

              <div className="pstat-divider"></div>

              <div className="profile-stat">
                <div className="pstat-icon gold">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"></path>
                  </svg>
                </div>
                <span className="pstat-value">{stats.sessions}</span>
                <span className="pstat-label">Sessions</span>
              </div>

              <div className="pstat-divider"></div>

              <div className="profile-stat">
                <div
                  className="pstat-icon gold"
                  style={{ background: 'rgba(245, 158, 11, 0.15)', color: 'rgb(251, 191, 36)' }}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M13.744 17.736a6 6 0 1 1-7.48-7.48"></path>
                    <path d="M15 6h1v4"></path>
                    <path d="m6.134 14.768.866-.5 2 3.464"></path>
                    <circle cx="16" cy="8" r="6"></circle>
                  </svg>
                </div>
                <span className="pstat-value">{stats.coins}</span>
                <span className="pstat-label">SagaBWX Coins</span>
              </div>
            </div>

            {/* Today's Real Distribution */}
            <div className="study-type-breakdown">
              <h4>Today&apos;s Distribution ({formatDurationHoursMinutes(stats.todayMinutes)})</h4>
              <div className="st-bars-container">
                <div className="st-bar-row">
                  <div className="st-label-group">
                    <span className="st-name">Lectures</span>
                  </div>
                  <div className="st-bar-bg">
                    <div
                      className="st-bar-fill"
                      style={{ width: `${stats.lecPct}%`, backgroundColor: 'rgb(59, 130, 246)' }}
                    ></div>
                  </div>
                  <span className="st-time">{stats.lecTimeStr}</span>
                </div>

                <div className="st-bar-row">
                  <div className="st-label-group">
                    <span className="st-name">Self Study</span>
                  </div>
                  <div className="st-bar-bg">
                    <div
                      className="st-bar-fill"
                      style={{ width: `${stats.selfPct}%`, backgroundColor: 'rgb(16, 185, 129)' }}
                    ></div>
                  </div>
                  <span className="st-time">{stats.selfTimeStr}</span>
                </div>

                <div className="st-bar-row">
                  <div className="st-label-group">
                    <span className="st-name">Solving</span>
                  </div>
                  <div className="st-bar-bg">
                    <div
                      className="st-bar-fill"
                      style={{ width: `${stats.solPct}%`, backgroundColor: 'rgb(139, 92, 246)' }}
                    ></div>
                  </div>
                  <span className="st-time">{stats.solTimeStr}</span>
                </div>
              </div>
            </div>

            {!isViewingSelf && selectedMember && onChallengeWager && (
              <button
                type="button"
                style={{
                  marginTop: '1.1rem',
                  width: '100%',
                  padding: '0.85rem',
                  borderRadius: '14px',
                  background: 'linear-gradient(135deg, rgb(245, 158, 11) 0%, rgb(217, 119, 6) 100%)',
                  color: 'rgb(0, 0, 0)',
                  fontSize: '0.92rem',
                  fontWeight: 800,
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  boxShadow: 'rgba(245, 158, 11, 0.35) 0px 4px 15px',
                }}
                onClick={() => onChallengeWager(selectedMember)}
              >
                Challenge {activeName} to a Study Casino Wager!
              </button>
            )}
          </div>

          {/* 2. REAL STUDY JOURNEY HEATMAP GRID */}
          <div className="study-heatmap-container">
            <div className="heatmap-header">
              <h3 className="heatmap-title">Study Journey (Real Tracked Log)</h3>
              <span className="heatmap-subtitle">Last 9 Months</span>
            </div>

            <div className="heatmap-scroll-wrapper" ref={heatmapScrollRef}>
              <div className="heatmap-grid-container">
                <div className="heatmap-day-labels">
                  <span></span>
                  <span>Mon</span>
                  <span></span>
                  <span>Wed</span>
                  <span></span>
                  <span>Fri</span>
                  <span></span>
                </div>

                <div className="heatmap-grid">
                  {heatmapWeeks.map((week, wIdx) => (
                    <div key={wIdx} className="heatmap-column">
                      {week.map((day, dIdx) => (
                        <div
                          key={dIdx}
                          className={`heatmap-cell level-${day.intensity} ${
                            day.isFuture ? 'future-cell' : ''
                          }`}
                          title={
                            day.isFuture
                              ? ''
                              : `${formatDurationHoursMinutes(day.totalMins)} studied on ${day.dateStr}`
                          }
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="heatmap-footer">
              <div className="heatmap-legend">
                <span>Less</span>
                <div className="heatmap-cell level-0" title="0h"></div>
                <div className="heatmap-cell level-1" title="1m - 1h"></div>
                <div className="heatmap-cell level-2" title="1h - 2.5h"></div>
                <div className="heatmap-cell level-3" title="2.5h - 4.5h"></div>
                <div className="heatmap-cell level-4" title="4.5h - 7h"></div>
                <div className="heatmap-cell level-5" title="7h+"></div>
                <span>More</span>
              </div>
            </div>
          </div>

          {/* 3. 60 DAYS JEE 2027: SYLLABUS READINESS */}
          <div className="profile-syllabus-card">
            <div className="psy-header">
              <div className="psy-title-wrap">
                <div className="psy-icon-badge">
                  <Target size={20} className="psy-icon" />
                </div>
                <div>
                  <div className="psy-tag">60 DAYS JEE 2027 • {isViewingSelf ? 'YOUR PLAN' : 'MEMBER PLAN'}</div>
                  <h2 className="psy-title">SYLLABUS READINESS</h2>
                </div>
              </div>

              <button
                type="button"
                className="psy-open-btn"
                onClick={() => {
                  onClose();
                  onOpenSyllabusTracker();
                }}
              >
                <span>{isViewingSelf ? 'Manage Tracker' : 'Open Syllabus'}</span>
                <ArrowRight size={14} />
              </button>
            </div>

            <div className="psy-stats-grid">
              <div className="psy-stat-item">
                <span className="psy-stat-num highlight-cyan">{stats.syl.coveredPct}%</span>
                <span className="psy-stat-label">Syllabus Covered</span>
                <span className="psy-stat-sub">
                  {stats.syl.coveredCh} / {stats.syl.totalCh} Ch.
                </span>
              </div>

              <div className="psy-stat-item">
                <span className="psy-stat-num highlight-green">{stats.syl.fullConf}</span>
                <span className="psy-stat-label">Full Confidence</span>
                <span className="psy-stat-sub">
                  ~{stats.syl.jeePct}% JEE ({stats.syl.marks}/300M)
                </span>
              </div>

              <div className="psy-stat-item">
                <span className="psy-stat-num highlight-amber">{stats.syl.needsRev}</span>
                <span className="psy-stat-label">Needs Revision</span>
                <span className="psy-stat-sub">Completed, low conf</span>
              </div>

              <div className="psy-stat-item">
                <span className="psy-stat-num highlight-purple">
                  {stats.syl.hpMastered}/{stats.syl.hpTotal}
                </span>
                <span className="psy-stat-label">High Priority</span>
                <span className="psy-stat-sub">{stats.syl.hpPct}% Mastered</span>
              </div>
            </div>

            <div className="psy-bar-container">
              <div className="psy-bar-track">
                <div
                  className="psy-bar-fill full"
                  style={{ width: `${(stats.syl.fullConf / stats.syl.totalCh) * 100}%` }}
                ></div>
                <div
                  className="psy-bar-fill revise"
                  style={{ width: `${(stats.syl.needsRev / stats.syl.totalCh) * 100}%` }}
                ></div>
              </div>
              <div className="psy-legend-row">
                <div className="psy-legend-tag">
                  <span className="dot dot-full"></span>
                  <span>
                    Full Confidence: <strong>{stats.syl.fullConf}</strong>
                  </span>
                </div>
                <div className="psy-legend-tag">
                  <span className="dot dot-revise"></span>
                  <span>
                    Needs Revision: <strong>{stats.syl.needsRev}</strong>
                  </span>
                </div>
                <div className="psy-legend-tag">
                  <span className="dot dot-unstarted" style={{ background: '#334155' }}></span>
                  <span>
                    Not Started:{' '}
                    <strong>{Math.max(0, stats.syl.totalCh - stats.syl.fullConf - stats.syl.needsRev)}</strong>
                  </span>
                </div>
              </div>
            </div>

            <div className="psy-subjects-row">
              {[
                { label: 'Physics', icon: '⚡', s: stats.syl.phy },
                { label: 'Chemistry', icon: '🧪', s: stats.syl.chem },
                { label: 'Mathematics', icon: '📐', s: stats.syl.math },
              ].map((item) => (
                <div className="psy-sub-col" key={item.label}>
                  <div className="psy-sub-col-head">
                    <div className="psy-sub-title-left">
                      <span className="psy-sub-icon">{item.icon}</span>
                      <span className="psy-sub-name">{item.label}</span>
                    </div>
                    <span className="psy-sub-pct">{item.s.pct}%</span>
                  </div>
                  <div className="psy-sub-bar-wrapper">
                    <div className="psy-sub-bar-bg">
                      <div className="psy-sub-seg-full" style={{ width: `${item.s.fullPct}%` }}></div>
                      <div className="psy-sub-seg-rev" style={{ width: `${item.s.revPct}%` }}></div>
                    </div>
                  </div>
                  <div className="psy-sub-counts" style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                    <span>
                      <strong style={{ color: 'rgb(16, 185, 129)' }}>{item.s.fullCount}</strong> full
                    </span>
                    <span>•</span>
                    <span>
                      <strong style={{ color: 'rgb(245, 158, 11)' }}>{item.s.revCount}</strong> rev
                    </span>
                    <span>•</span>
                    <span style={{ color: 'rgb(100, 116, 139)' }}>
                      {Math.max(0, item.s.total - item.s.fullCount - item.s.revCount)} left
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {isViewingSelf && onSignOut && (
            <button
              type="button"
              className="sign-out-btn"
              onClick={onSignOut}
              style={{ marginTop: '0.5rem' }}
            >
              <LogOut size={16} />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
