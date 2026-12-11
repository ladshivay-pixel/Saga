// import merged above
import {
  Clock,
  TrendingUp,
  Flame,
  BarChart3,
  BookOpen,
  Calendar,
  Layers,
  PieChart,
  MonitorPlay,
  PenTool,
  Download,
  Upload,
} from 'lucide-react';
import React, { useState, useMemo, useRef } from 'react';
import {
  StudySession,
  SyllabusChapter,
  UserProfile,
} from '../types/index.ts';
import { formatDurationHoursMinutes } from '../utils/rules.ts';
import { getISTDate } from '../utils/aiSimulation.ts';

interface ModeMetric {
  pct: number;
  time: string;
  desc: string;
}

interface PeriodData {
  selfStudy: ModeMetric;
  lectures: ModeMetric;
  solving: ModeMetric;
  insight: string;
}

interface SubjectData {
  name: string;
  time: string;
  minutes: number;
  pct: number;
  dotColor: string;
  gradient: string;
}

interface AnalyticsViewProps {
  user: UserProfile;
  todayMinutes: number;
  thisWeekMinutes: number;
  todayDistribution: {
    lectures: number;
    selfStudy: number;
    solving: number;
  };
  sessions?: StudySession[];
  dailyStudyMap?: Record<string, number>;
  chapters?: SyllabusChapter[];
  onExportBackup?: () => void;
  onImportBackup?: (rawJson: string) => { ok: boolean; error?: string; summary?: string };
}

export default function AnalyticsView({
  user,
  todayMinutes,
  thisWeekMinutes,
  todayDistribution,
  sessions = [],
  dailyStudyMap = {},
  chapters = [],
  onExportBackup,
  onImportBackup,
}: AnalyticsViewProps) {
  const [period, setPeriod] = useState<'all' | 'week' | 'today'>('all');
  const [showAllSubjects, setShowAllSubjects] = useState<boolean>(false);
  const [backupFeedback, setBackupFeedback] = useState<{ text: string; ok: boolean } | null>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  void chapters;

  const { istNow, dailyCycleKey } = getISTDate();

  // Real 7-day IST bar chart directly from dailyStudyMap + todayMinutes
  const istDays = useMemo(() => {
    const daysShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const baseDate = new Date(istNow);
    if (istNow.getUTCHours() < 3) {
      baseDate.setUTCDate(baseDate.getUTCDate() - 1);
    }

    const rawDays = Array.from({ length: 7 }, (_, i) => {
      const offset = 6 - i;
      const d = new Date(baseDate);
      d.setUTCDate(baseDate.getUTCDate() - offset);
      const dateKey = d.toISOString().slice(0, 10);
      const isToday = offset === 0 || dateKey === dailyCycleKey;
      const mins = isToday ? todayMinutes : dailyStudyMap[dateKey] || 0;
      return {
        dayName: daysShort[d.getUTCDay()],
        dateKey,
        isToday,
        mins,
      };
    });

    const maxMins = Math.max(120, ...rawDays.map((d) => d.mins));

    return rawDays.map((d) => ({
      dayName: d.dayName,
      isToday: d.isToday,
      timeDisplay: formatDurationHoursMinutes(d.mins),
      heightPct:
        d.mins > 0
          ? `${Math.min(100, Math.max(10, (d.mins / maxMins) * 100)).toFixed(2)}%`
          : '4%',
    }));
  }, [istNow, dailyCycleKey, todayMinutes, dailyStudyMap]);

  const todayDisplay = formatDurationHoursMinutes(todayMinutes);
  const thisWeekDisplay = formatDurationHoursMinutes(thisWeekMinutes);
  const streakDays = user.streakDays || 0;
  const totalFocusDisplay = formatDurationHoursMinutes(user.totalFocusMinutes);
  const totalSessions = user.totalSessions ?? sessions.length;

  const longestSessionMins = useMemo(() => {
    if (sessions.length === 0) return 0;
    return sessions.reduce((max, s) => Math.max(max, s.durationMinutes || 0), 0);
  }, [sessions]);
  const longestSessionDisplay = formatDurationHoursMinutes(longestSessionMins);

  // Real Mode Distribution without synthetic ratios
  const calculateModeData = (filter: 'all' | 'week' | 'today'): PeriodData => {
    if (filter === 'today') {
      const total = todayDistribution.lectures + todayDistribution.selfStudy + todayDistribution.solving;
      const base = Math.max(1, total);
      return {
        lectures: {
          pct: total > 0 ? Math.round((todayDistribution.lectures / base) * 100) : 0,
          time: formatDurationHoursMinutes(todayDistribution.lectures),
          desc: 'Video lectures & concept classes',
        },
        selfStudy: {
          pct: total > 0 ? Math.round((todayDistribution.selfStudy / base) * 100) : 0,
          time: formatDurationHoursMinutes(todayDistribution.selfStudy),
          desc: 'Concept revision, NCERT reading & notes',
        },
        solving: {
          pct:
            total > 0
              ? Math.max(
                  0,
                  100 -
                    Math.round((todayDistribution.lectures / base) * 100) -
                    Math.round((todayDistribution.selfStudy / base) * 100)
                )
              : 0,
          time: formatDurationHoursMinutes(todayDistribution.solving),
          desc: 'DPPs, PYQs, question practice & test papers',
        },
        insight:
          total > 0
            ? 'Authentic daily spread tracked in real-time.'
            : 'Start a focus session to record today’s mode distribution.',
      };
    }

    // Filter sessions for week vs all
    const weekKeys = new Set<string>();
    const baseDate = new Date(istNow);
    if (istNow.getUTCHours() < 3) baseDate.setUTCDate(baseDate.getUTCDate() - 1);
    for (let i = 0; i < 7; i++) {
      const d = new Date(baseDate);
      d.setUTCDate(baseDate.getUTCDate() - i);
      weekKeys.add(d.toISOString().slice(0, 10));
    }

    const relevantSessions =
      filter === 'week'
        ? sessions.filter((s) => !s.dateKey || weekKeys.has(s.dateKey) || s.date === 'Today')
        : sessions;

    let lec = 0;
    let self = 0;
    let sol = 0;
    for (const s of relevantSessions) {
      if (s.studyType === 'Lectures') lec += s.durationMinutes;
      else if (s.studyType === 'Self Study') self += s.durationMinutes;
      else sol += s.durationMinutes;
    }

    // Reconcile any manual today minutes not represented as session rows
    const todaySessionsSum = sessions
      .filter((s) => s.dateKey === dailyCycleKey || s.date === 'Today')
      .reduce((acc, s) => acc + s.durationMinutes, 0);
    const todayDistSum =
      todayDistribution.lectures + todayDistribution.selfStudy + todayDistribution.solving;
    if (todayDistSum > todaySessionsSum) {
      const todaySessionsLec = sessions
        .filter((s) => (s.dateKey === dailyCycleKey || s.date === 'Today') && s.studyType === 'Lectures')
        .reduce((a, s) => a + s.durationMinutes, 0);
      const todaySessionsSelf = sessions
        .filter((s) => (s.dateKey === dailyCycleKey || s.date === 'Today') && s.studyType === 'Self Study')
        .reduce((a, s) => a + s.durationMinutes, 0);
      const todaySessionsSol = sessions
        .filter((s) => (s.dateKey === dailyCycleKey || s.date === 'Today') && s.studyType === 'Solving')
        .reduce((a, s) => a + s.durationMinutes, 0);

      lec += Math.max(0, todayDistribution.lectures - todaySessionsLec);
      self += Math.max(0, todayDistribution.selfStudy - todaySessionsSelf);
      sol += Math.max(0, todayDistribution.solving - todaySessionsSol);
    }

    const total = lec + self + sol;
    const base = Math.max(1, total);

    const lecPct = total > 0 ? Math.round((lec / base) * 100) : 0;
    const selfPct = total > 0 ? Math.round((self / base) * 100) : 0;
    const solPct = total > 0 ? Math.max(0, 100 - lecPct - selfPct) : 0;

    return {
      lectures: {
        pct: lecPct,
        time: formatDurationHoursMinutes(lec),
        desc: 'Video lectures & concept classes',
      },
      selfStudy: {
        pct: selfPct,
        time: formatDurationHoursMinutes(self),
        desc: 'Concept revision, NCERT reading & notes',
      },
      solving: {
        pct: solPct,
        time: formatDurationHoursMinutes(sol),
        desc: 'DPPs, PYQs, question practice & test papers',
      },
      insight:
        total > 0
          ? filter === 'all'
            ? 'Cumulative real metrics from your saved sessions.'
            : 'Real learning rhythm recorded over the past 7 days.'
          : 'Zero sessions logged yet — start a Focus Timer to populate real ratios.',
    };
  };

  const currentMode = calculateModeData(period);

  const { allSubjects } = useMemo(() => {
    const totals = { Physics: 0, Mathematics: 0, Chemistry: 0, Other: 0 };
    for (const s of sessions) {
      if (s.subject === 'Physics') totals.Physics += s.durationMinutes;
      else if (s.subject === 'Mathematics') totals.Mathematics += s.durationMinutes;
      else if (s.subject === 'Chemistry') totals.Chemistry += s.durationMinutes;
      else totals.Other += s.durationMinutes;
    }

    // Reconcile any manually added minutes beyond recorded sessions into Other proportionally
    const sessionSum = totals.Physics + totals.Mathematics + totals.Chemistry + totals.Other;
    if (user.totalFocusMinutes > sessionSum) {
      totals.Other += user.totalFocusMinutes - sessionSum;
    }

    const grandTotal = totals.Physics + totals.Mathematics + totals.Chemistry + totals.Other;
    const pct = (m: number) => (grandTotal > 0 ? Math.round((m / grandTotal) * 100) : 0);

    const rows: SubjectData[] = [
      {
        name: 'Physics',
        minutes: totals.Physics,
        time: formatDurationHoursMinutes(totals.Physics),
        pct: pct(totals.Physics),
        dotColor: 'rgb(0, 212, 255)',
        gradient: 'linear-gradient(90deg, rgb(0, 212, 255), rgb(0, 96, 255))',
      },
      {
        name: 'Mathematics',
        minutes: totals.Mathematics,
        time: formatDurationHoursMinutes(totals.Mathematics),
        pct: pct(totals.Mathematics),
        dotColor: 'rgb(168, 85, 247)',
        gradient: 'linear-gradient(90deg, rgb(168, 85, 247), rgb(124, 58, 237))',
      },
      {
        name: 'Chemistry',
        minutes: totals.Chemistry,
        time: formatDurationHoursMinutes(totals.Chemistry),
        pct: pct(totals.Chemistry),
        dotColor: 'rgb(16, 185, 129)',
        gradient: 'linear-gradient(90deg, rgb(16, 185, 129), rgb(5, 150, 105))',
      },
      {
        name: 'Other / Mixed Revision',
        minutes: totals.Other,
        time: formatDurationHoursMinutes(totals.Other),
        pct: pct(totals.Other),
        dotColor: 'rgb(245, 158, 11)',
        gradient: 'linear-gradient(90deg, rgb(245, 158, 11), rgb(217, 119, 6))',
      },
    ];

    return {
      allSubjects: rows,
    };
  }, [sessions, user.totalFocusMinutes]);

  const displayedSubjects = showAllSubjects ? allSubjects : allSubjects.slice(0, 3);

  return (
    <div className="analytics-page">
      {/* Analytics Hero Section */}
      <div className="analytics-hero" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
        <div className="analytics-hero-left">
          <h1 className="analytics-title">Your Analytics</h1>
          <p className="analytics-subtitle">
            100% real-time study metrics, subject mastery, and mode distribution — auto-saved &amp; exportable
          </p>
        </div>

        {(onExportBackup || onImportBackup) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {onExportBackup && (
              <button
                type="button"
                onClick={() => {
                  onExportBackup();
                  setBackupFeedback({ text: 'Full Save File (.json) downloaded!', ok: true });
                  setTimeout(() => setBackupFeedback(null), 4000);
                }}
                className="px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Download size={14} />
                <span>Download Save File</span>
              </button>
            )}
            {onImportBackup && (
              <>
                <button
                  type="button"
                  onClick={() => backupInputRef.current?.click()}
                  className="px-3.5 py-2 rounded-xl bg-[#0b172d] hover:bg-[#122546] border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Upload size={14} />
                  <span>Load Save File</span>
                </button>
                <input
                  ref={backupInputRef}
                  type="file"
                  accept=".json,application/json"
                  style={{ display: 'none' }}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    const file = e.target.files?.[0];
                    if (!file || !onImportBackup) return;
                    const reader = new FileReader();
                    reader.onload = (ev) => {
                      const text = String(ev.target?.result || '');
                      const result = onImportBackup(text);
                      setBackupFeedback({
                        text: result.ok
                          ? result.summary || 'All saved data restored 100%!'
                          : result.error || 'Failed to load save file.',
                        ok: result.ok,
                      });
                      setTimeout(() => setBackupFeedback(null), 5000);
                    };
                    reader.readAsText(file);
                    e.target.value = '';
                  }}
                />
              </>
            )}
          </div>
        )}
      </div>

      {backupFeedback && (
        <div
          className={`px-4 py-2.5 rounded-xl text-xs font-bold border ${
            backupFeedback.ok
              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
              : 'bg-rose-500/15 border-rose-500/35 text-rose-200'
          }`}
        >
          {backupFeedback.text}
        </div>
      )}

      {/* 6 Top Metric Cards */}
      <div className="analytics-stats">
        {/* Card 1: Today */}
        <div className="analytics-stat-card">
          <div
            className="astat-icon"
            style={{
              background: 'rgba(0, 212, 255, 0.094)',
              border: '1px solid rgba(0, 212, 255, 0.19)',
            }}
          >
            <Clock size={18} style={{ color: 'rgb(0, 212, 255)' }} />
          </div>
          <div className="astat-body">
            <span className="astat-label">Today</span>
            <span className="astat-value" style={{ color: 'rgb(0, 212, 255)' }}>
              {todayDisplay}
            </span>
          </div>
        </div>

        {/* Card 2: This Week */}
        <div className="analytics-stat-card">
          <div
            className="astat-icon"
            style={{
              background: 'rgba(168, 85, 247, 0.094)',
              border: '1px solid rgba(168, 85, 247, 0.19)',
            }}
          >
            <TrendingUp size={18} style={{ color: 'rgb(168, 85, 247)' }} />
          </div>
          <div className="astat-body">
            <span className="astat-label">This Week</span>
            <span className="astat-value" style={{ color: 'rgb(168, 85, 247)' }}>
              {thisWeekDisplay}
            </span>
          </div>
        </div>

        {/* Card 3: Strict Streak */}
        <div className="analytics-stat-card">
          <div
            className="astat-icon"
            style={{
              background: 'rgba(245, 158, 11, 0.094)',
              border: '1px solid rgba(245, 158, 11, 0.19)',
            }}
          >
            <Flame size={18} style={{ color: 'rgb(245, 158, 11)' }} />
          </div>
          <div className="astat-body">
            <span className="astat-label">Strict Streak</span>
            <span className="astat-value" style={{ color: 'rgb(245, 158, 11)' }}>
              {streakDays} days
            </span>
            <span
              style={{
                fontSize: '11px',
                color: 'var(--text-secondary, #94a3b8)',
                marginTop: '2px',
                opacity: 0.85,
              }}
            >
              Min 2h/day
            </span>
          </div>
        </div>

        {/* Card 4: Total Focus */}
        <div className="analytics-stat-card">
          <div
            className="astat-icon"
            style={{
              background: 'rgba(16, 185, 129, 0.094)',
              border: '1px solid rgba(16, 185, 129, 0.19)',
            }}
          >
            <BarChart3 size={18} style={{ color: 'rgb(16, 185, 129)' }} />
          </div>
          <div className="astat-body">
            <span className="astat-label">Total Focus</span>
            <span className="astat-value" style={{ color: 'rgb(16, 185, 129)' }}>
              {totalFocusDisplay}
            </span>
          </div>
        </div>

        {/* Card 5: Sessions */}
        <div className="analytics-stat-card">
          <div
            className="astat-icon"
            style={{
              background: 'rgba(96, 165, 250, 0.094)',
              border: '1px solid rgba(96, 165, 250, 0.19)',
            }}
          >
            <BookOpen size={18} style={{ color: 'rgb(96, 165, 250)' }} />
          </div>
          <div className="astat-body">
            <span className="astat-label">Sessions</span>
            <span className="astat-value" style={{ color: 'rgb(96, 165, 250)' }}>
              {totalSessions}
            </span>
          </div>
        </div>

        {/* Card 6: Longest Session */}
        <div className="analytics-stat-card">
          <div
            className="astat-icon"
            style={{
              background: 'rgba(251, 113, 133, 0.094)',
              border: '1px solid rgba(251, 113, 133, 0.19)',
            }}
          >
            <Calendar size={18} style={{ color: 'rgb(251, 113, 133)' }} />
          </div>
          <div className="astat-body">
            <span className="astat-label">Longest Session</span>
            <span className="astat-value" style={{ color: 'rgb(251, 113, 133)' }}>
              {longestSessionDisplay}
            </span>
          </div>
        </div>
      </div>

      {/* Daily Activity — Last 7 Days Card */}
      <div className="analytics-card">
        <div className="analytics-card-header">
          <div>
            <h2 className="analytics-card-title">Daily Activity — Last 7 Days</h2>
            <p className="analytics-card-sub">Authentic daily focused study hours tracked from your live log</p>
          </div>
        </div>
        <div className="bar-chart">
          {istDays.map((d, index) => (
            <div className="bar-col" key={`${d.dayName}-${index}`}>
              <div className="bar-time">{d.timeDisplay}</div>
              <div className="bar-track">
                <div
                  className={`bar-fill ${d.isToday ? 'today' : ''}`}
                  style={{ height: d.heightPct }}
                />
              </div>
              <div className={`bar-label ${d.isToday ? 'today' : ''}`}>{d.dayName}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Study Mode Distribution Card */}
      <div className="analytics-card study-mode-card">
        <div className="analytics-card-header">
          <div>
            <div className="title-with-badge">
              <h2 className="analytics-card-title">Study Mode Distribution</h2>
              <span className="analytics-badge mode-badge">
                <Layers size={12} /> Mode Ratio
              </span>
            </div>
            <p className="analytics-card-sub">{currentMode.insight}</p>
          </div>
          <div className="period-pill-toggle">
            <button
              type="button"
              className={`period-pill ${period === 'all' ? 'active' : ''}`}
              onClick={() => setPeriod('all')}
            >
              All Time
            </button>
            <button
              type="button"
              className={`period-pill ${period === 'week' ? 'active' : ''}`}
              onClick={() => setPeriod('week')}
            >
              This Week
            </button>
            <button
              type="button"
              className={`period-pill ${period === 'today' ? 'active' : ''}`}
              onClick={() => setPeriod('today')}
            >
              Today
            </button>
          </div>
        </div>

        {/* Stacked Segment Bar */}
        <div className="mode-stacked-bar">
          <div
            className="mode-stacked-seg"
            title={`Self Study: ${currentMode.selfStudy.pct}% (${currentMode.selfStudy.time})`}
            style={{
              width: `${currentMode.selfStudy.pct}%`,
              background: 'linear-gradient(135deg, rgb(16, 185, 129), rgb(5, 150, 105))',
            }}
          />
          <div
            className="mode-stacked-seg"
            title={`Lectures: ${currentMode.lectures.pct}% (${currentMode.lectures.time})`}
            style={{
              width: `${currentMode.lectures.pct}%`,
              background: 'linear-gradient(135deg, rgb(59, 130, 246), rgb(29, 78, 216))',
            }}
          />
          <div
            className="mode-stacked-seg"
            title={`Problem Solving: ${currentMode.solving.pct}% (${currentMode.solving.time})`}
            style={{
              width: `${currentMode.solving.pct}%`,
              background: 'linear-gradient(135deg, rgb(168, 85, 247), rgb(124, 58, 237))',
            }}
          />
        </div>

        {/* Mode Grid Cards */}
        <div className="mode-grid">
          {/* Box 1: Self Study */}
          <div className="mode-box" style={{ borderColor: 'rgba(16, 185, 129, 0.19)' }}>
            <div className="mode-box-top">
              <div
                className="mode-icon-badge"
                style={{
                  background: 'rgba(16, 185, 129, 0.082)',
                  color: 'rgb(16, 185, 129)',
                  border: '1px solid rgba(16, 185, 129, 0.208)',
                }}
              >
                <BookOpen size={18} />
              </div>
              <span className="mode-pct" style={{ color: 'rgb(16, 185, 129)' }}>
                {currentMode.selfStudy.pct}%
              </span>
            </div>
            <div className="mode-box-main">
              <div className="mode-name">Self Study</div>
              <div className="mode-time">{currentMode.selfStudy.time}</div>
              <div className="mode-desc">{currentMode.selfStudy.desc}</div>
            </div>
            <div className="mode-mini-track">
              <div
                className="mode-mini-fill"
                style={{
                  width: `${currentMode.selfStudy.pct}%`,
                  background: 'linear-gradient(135deg, rgb(16, 185, 129), rgb(5, 150, 105))',
                }}
              />
            </div>
          </div>

          {/* Box 2: Lectures */}
          <div className="mode-box" style={{ borderColor: 'rgba(59, 130, 246, 0.19)' }}>
            <div className="mode-box-top">
              <div
                className="mode-icon-badge"
                style={{
                  background: 'rgba(59, 130, 246, 0.082)',
                  color: 'rgb(59, 130, 246)',
                  border: '1px solid rgba(59, 130, 246, 0.208)',
                }}
              >
                <MonitorPlay size={18} />
              </div>
              <span className="mode-pct" style={{ color: 'rgb(59, 130, 246)' }}>
                {currentMode.lectures.pct}%
              </span>
            </div>
            <div className="mode-box-main">
              <div className="mode-name">Lectures</div>
              <div className="mode-time">{currentMode.lectures.time}</div>
              <div className="mode-desc">{currentMode.lectures.desc}</div>
            </div>
            <div className="mode-mini-track">
              <div
                className="mode-mini-fill"
                style={{
                  width: `${currentMode.lectures.pct}%`,
                  background: 'linear-gradient(135deg, rgb(59, 130, 246), rgb(29, 78, 216))',
                }}
              />
            </div>
          </div>

          {/* Box 3: Problem Solving */}
          <div className="mode-box" style={{ borderColor: 'rgba(168, 85, 247, 0.19)' }}>
            <div className="mode-box-top">
              <div
                className="mode-icon-badge"
                style={{
                  background: 'rgba(168, 85, 247, 0.082)',
                  color: 'rgb(168, 85, 247)',
                  border: '1px solid rgba(168, 85, 247, 0.208)',
                }}
              >
                <PenTool size={18} />
              </div>
              <span className="mode-pct" style={{ color: 'rgb(168, 85, 247)' }}>
                {currentMode.solving.pct}%
              </span>
            </div>
            <div className="mode-box-main">
              <div className="mode-name">Problem Solving</div>
              <div className="mode-time">{currentMode.solving.time}</div>
              <div className="mode-desc">{currentMode.solving.desc}</div>
            </div>
            <div className="mode-mini-track">
              <div
                className="mode-mini-fill"
                style={{
                  width: `${currentMode.solving.pct}%`,
                  background: 'linear-gradient(135deg, rgb(168, 85, 247), rgb(124, 58, 237))',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Subject Breakdown Card */}
      <div className="analytics-card">
        <div className="analytics-card-header">
          <div>
            <div className="title-with-badge">
              <h2 className="analytics-card-title">Subject Breakdown</h2>
              <span className="analytics-badge subject-count-badge">
                <PieChart size={12} /> {showAllSubjects ? 'All 4 Categories' : 'Core PCM'}
              </span>
            </div>
            <p className="analytics-card-sub">
              Real subject hours accumulated from your saved focus sessions
            </p>
          </div>
        </div>

        <div className="subject-list">
          {displayedSubjects.map((sub) => (
            <div className="subject-row" key={sub.name}>
              <div className="subject-header">
                <div className="subject-name-group">
                  <span
                    className="subject-indicator-dot"
                    style={{
                      background: sub.dotColor,
                      boxShadow: `${sub.dotColor}66 0px 0px 8px`,
                    }}
                  />
                  <span className="subject-name">{sub.name}</span>
                </div>
                <span className="subject-meta">
                  <span className="subject-hours">{sub.time}</span>
                  <span className="subject-pct">{sub.pct}%</span>
                </span>
              </div>
              <div className="subject-track">
                <div
                  className="subject-fill"
                  style={{
                    width: `${sub.pct}%`,
                    background: sub.gradient,
                    boxShadow: `${sub.dotColor}40 0px 0px 10px`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="subjects-expand-wrapper">
          <button
            type="button"
            className="show-more-subjects-btn"
            onClick={() => setShowAllSubjects((prev) => !prev)}
          >
            {showAllSubjects ? 'Show Core PCM' : 'View All (4) Categories'}
          </button>
        </div>
      </div>
    </div>
  );
}
