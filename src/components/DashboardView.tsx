import React, { useState, useEffect } from 'react';
import { UserProfile, NavTab, SyllabusChapter } from '../types/index.ts';
import { formatDurationHoursMinutes } from '../utils/rules.ts';
import { safeReadStorageJson } from '../utils/storage.ts';
import confetti from 'canvas-confetti';
import {
  X,
  Share2,
  Clock,
  Trophy,
  Flame,
  Zap,
  Download,
  Target,
  ExternalLink,
} from 'lucide-react';

interface DashboardViewProps {
  user: UserProfile;
  todayStudyMinutes: number;
  thisWeekMinutes: number;
  todayDistribution: {
    lectures: number;
    selfStudy: number;
    solving: number;
  };
  chapters?: SyllabusChapter[];
  isTimerActive: boolean;
  onNavigate: (tab: NavTab) => void;
  onStartSession: () => void;
  onOpenProfile: () => void;
  onAddManualTimeType?: (type: 'Lectures' | 'Self Study' | 'Solving', mins: number) => void;
}

export default function DashboardView({
  user,
  todayStudyMinutes,
  thisWeekMinutes,
  todayDistribution,
  chapters = [],
  onNavigate,
  onStartSession,
  onOpenProfile,
  onAddManualTimeType,
}: DashboardViewProps) {
  const [dailyGoalHours, setDailyGoalHours] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('pwx_daily_goal_hours');
      const parsed = saved ? parseInt(saved, 10) : 10;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 10;
    } catch {
      return 10;
    }
  });

  const [showShareModal, setShowShareModal] = useState(false);
  const [showEditTimerModal, setShowEditTimerModal] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [shareToast, setShareToast] = useState<string | null>(null);

  // Exam Target Timer state with persistence
  const [examName, setExamName] = useState<string>(() => {
    try {
      return localStorage.getItem('pwx_exam_name') || 'JEE Mains 2027';
    } catch {
      return 'JEE Mains 2027';
    }
  });

  const [countdown, setCountdown] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  }>(() => {
    const fallback = { days: 72, hours: 9, minutes: 44, seconds: 36 };
    const parsed = safeReadStorageJson('pwx_exam_countdown', fallback);
    return {
      days: Number.isFinite(Number(parsed.days)) ? Number(parsed.days) : fallback.days,
      hours: Number.isFinite(Number(parsed.hours)) ? Number(parsed.hours) : fallback.hours,
      minutes: Number.isFinite(Number(parsed.minutes)) ? Number(parsed.minutes) : fallback.minutes,
      seconds: Number.isFinite(Number(parsed.seconds)) ? Number(parsed.seconds) : fallback.seconds,
    };
  });

  // Modal edit temp values
  const [editExamName, setEditExamName] = useState(examName);
  const [editDays, setEditDays] = useState(countdown.days);
  const [editHours, setEditHours] = useState(countdown.hours);
  const [editMinutes, setEditMinutes] = useState(countdown.minutes);
  const [editSeconds, setEditSeconds] = useState(countdown.seconds);

  // Sync modal when opening
  useEffect(() => {
    if (showEditTimerModal) {
      setEditExamName(examName);
      setEditDays(countdown.days);
      setEditHours(countdown.hours);
      setEditMinutes(countdown.minutes);
      setEditSeconds(countdown.seconds);
    }
  }, [showEditTimerModal, examName, countdown]);

  // Live countdown timer ticking
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        let { days, hours, minutes, seconds } = prev;
        if (seconds > 0) {
          return { ...prev, seconds: seconds - 1 };
        }
        if (minutes > 0) {
          return { ...prev, minutes: minutes - 1, seconds: 59 };
        }
        if (hours > 0) {
          return { ...prev, hours: hours - 1, minutes: 59, seconds: 59 };
        }
        if (days > 0) {
          return { ...prev, days: days - 1, hours: 23, minutes: 59, seconds: 59 };
        }
        return prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const totalTodayMins =
    todayDistribution.lectures + todayDistribution.selfStudy + todayDistribution.solving ||
    todayStudyMinutes;
  const goalMinutes = dailyGoalHours * 60;
  const progressPercent = Math.min(100, Math.round((totalTodayMins / goalMinutes) * 100));

  const handleGoalHourSelect = (hours: number) => {
    setDailyGoalHours(hours);
    localStorage.setItem('pwx_daily_goal_hours', String(hours));
  };

  const handleSaveTimer = () => {
    const newCountdown = {
      days: Math.max(0, editDays),
      hours: Math.max(0, Math.min(23, editHours)),
      minutes: Math.max(0, Math.min(59, editMinutes)),
      seconds: Math.max(0, Math.min(59, editSeconds)),
    };
    setExamName(editExamName.trim() || 'JEE Mains 2027');
    setCountdown(newCountdown);
    localStorage.setItem('pwx_exam_name', editExamName.trim() || 'JEE Mains 2027');
    localStorage.setItem('pwx_exam_countdown', JSON.stringify(newCountdown));
    setShowEditTimerModal(false);
  };

  const handleShareCard = () => {
    confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
    setShowShareModal(true);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(
        `🔥 ${user.name}'s JEE 2027 Streak: ${user.streakDays} Days | Today: ${formatDurationHoursMinutes(
          totalTodayMins
        )} studied on SagaBWX!`
      );
    }
  };

  const handleRefreshDashboard = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 600);
  };

  const getGreeting = () => {
    const hr = new Date().getHours();
    if (hr < 12) return { text: 'Good morning', emoji: '🌅' };
    if (hr < 17) return { text: 'Good afternoon', emoji: '☀️' };
    return { text: 'Good evening', emoji: '🌙' };
  };

  const greeting = getGreeting();
  const formatHoursDecimal = (mins: number) => (mins / 60).toFixed(1);
  void chapters;

  return (
    <div className="dashboard">
      {/* JEE Countdown Banner */}
      <div
        className="jee-countdown-banner"
        title="Click to edit target timer"
        onClick={() => setShowEditTimerModal(true)}
      >
        <div className="jee-countdown-header">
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
            className="lucide lucide-target jee-icon"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10"></circle>
            <circle cx="12" cy="12" r="6"></circle>
            <circle cx="12" cy="12" r="2"></circle>
          </svg>
          <span>{examName} </span>
        </div>
        <div className="jee-countdown-timer">
          <div className="jee-time-box">
            <span className="jee-time-num">{countdown.days}</span>
            <span className="jee-time-label">Days</span>
          </div>
          <span className="jee-time-sep">:</span>
          <div className="jee-time-box">
            <span className="jee-time-num">{String(countdown.hours).padStart(2, '0')}</span>
            <span className="jee-time-label">Hrs</span>
          </div>
          <span className="jee-time-sep">:</span>
          <div className="jee-time-box">
            <span className="jee-time-num">{String(countdown.minutes).padStart(2, '0')}</span>
            <span className="jee-time-label">Min</span>
          </div>
          <span className="jee-time-sep">:</span>
          <div className="jee-time-box">
            <span className="jee-time-num">{String(countdown.seconds).padStart(2, '0')}</span>
            <span className="jee-time-label">Sec</span>
          </div>
        </div>
      </div>

      {/* Hero Header */}
      <header className="dashboard-hero">
        <div className="hero-left">
          <div className="hero-top-row">
            <div className="hero-greeting">
              <span className="greeting-emoji">{greeting.emoji}</span>
              <span className="greeting-time">{greeting.text}</span>
            </div>
            <div className="hero-mobile-top-actions">
              <div className="hero-avatar mobile-avatar" onClick={onOpenProfile}>
                <img alt="Profile" referrerPolicy="no-referrer" src={user.avatarUrl} />
                <div className="avatar-ring"></div>
              </div>
            </div>
          </div>
          <h1 className="hero-title">{(user?.name || 'Scholar').split(' ')[0]}</h1>
          <p className="hero-subtitle">Ready to dominate today's session?</p>
        </div>

        <div className="hero-right">
          <div className="hero-actions-container">
            <button className="cta-btn" onClick={onStartSession}>
              <div className="cta-icon-wrap">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="lucide lucide-play"
                  aria-hidden="true"
                >
                  <path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"></path>
                </svg>
              </div>
              <span className="cta-label">Start Session</span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="lucide lucide-arrow-right cta-arrow"
                aria-hidden="true"
              >
                <path d="M5 12h14"></path>
                <path d="m12 5 7 7-7 7"></path>
              </svg>
            </button>
            <div className="hero-secondary-btns">
              <a
                href={window.location.href}
                target="_blank"
                rel="noopener noreferrer"
                className="share-card-btn"
                style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px' }}
                title="Open App in New Tab"
              >
                <ExternalLink size={15} />
                <span>Open Site</span>
              </a>
              <button
                className={`refresh-btn ${isRefreshing ? 'animate-spin' : ''}`}
                title="Refresh Dashboard"
                onClick={handleRefreshDashboard}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="lucide lucide-refresh-cw"
                  aria-hidden="true"
                >
                  <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"></path>
                  <path d="M21 3v5h-5"></path>
                  <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"></path>
                  <path d="M8 16H3v5"></path>
                </svg>
                <span>Refresh</span>
              </button>
              <button
                className="share-card-btn"
                title="Share Report Card"
                onClick={handleShareCard}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="lucide lucide-share2 lucide-share-2"
                  aria-hidden="true"
                >
                  <circle cx="18" cy="5" r="3"></circle>
                  <circle cx="6" cy="12" r="3"></circle>
                  <circle cx="18" cy="19" r="3"></circle>
                  <line x1="8.59" x2="15.42" y1="13.51" y2="17.49"></line>
                  <line x1="15.41" x2="8.59" y1="6.51" y2="10.49"></line>
                </svg>
                <span>Share Card</span>
              </button>
            </div>
          </div>
          <div className="hero-avatar desktop-avatar" onClick={onOpenProfile}>
            <img alt="Profile" referrerPolicy="no-referrer" src={user.avatarUrl} />
            <div className="avatar-ring"></div>
          </div>
        </div>
      </header>

      {/* Stats Row */}
      <section className="stats-row">
        <div className="stat-card stat-today">
          <div
            className="stat-icon-wrap"
            style={{
              background: 'linear-gradient(135deg, rgba(0, 212, 255, 0.2), rgba(0, 96, 255, 0.1))',
            }}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="lucide lucide-clock"
              aria-hidden="true"
              style={{ color: 'var(--color-accent-primary)' }}
            >
              <circle cx="12" cy="12" r="10"></circle>
              <path d="M12 6v6l4 2"></path>
            </svg>
          </div>
          <div className="stat-body" style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <span className="stat-label">Today</span>
            <span className="stat-value">{formatDurationHoursMinutes(totalTodayMins)}</span>
          </div>
          <div className="stat-glow" style={{ background: 'var(--color-accent-primary)' }}></div>
        </div>

        <div className="stat-card stat-week">
          <div
            className="stat-icon-wrap"
            style={{
              background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.2), rgba(0, 96, 255, 0.1))',
            }}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="lucide lucide-trending-up"
              aria-hidden="true"
              style={{ color: 'var(--color-accent-purple)' }}
            >
              <path d="M16 7h6v6"></path>
              <path d="m22 7-8.5 8.5-5-5L2 17"></path>
            </svg>
          </div>
          <div className="stat-body" style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <span className="stat-label">This Week</span>
            <span className="stat-value">{formatDurationHoursMinutes(thisWeekMinutes)}</span>
          </div>
          <div className="stat-glow" style={{ background: 'var(--color-accent-purple)' }}></div>
        </div>

        <div className="stat-card stat-streak">
          <div
            className="stat-icon-wrap"
            style={{
              background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.2), rgba(239, 68, 68, 0.1))',
            }}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="lucide lucide-flame"
              aria-hidden="true"
              style={{ color: 'var(--color-accent-gold)' }}
            >
              <path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"></path>
            </svg>
          </div>
          <div className="stat-body">
            <span className="stat-label">Streak</span>
            <span className="stat-value streak-val">
              {user.streakDays} <small>days</small>
            </span>
          </div>
          <div className="stat-glow" style={{ background: 'var(--color-accent-gold)' }}></div>
        </div>
      </section>

      {/* Focus Section */}
      <section className="dashboard-focus-section">
        <div className="focus-left-col">
          <div className="daily-goal-card">
            <div className="daily-goal-left">
              <div className="ring-container">
                <svg className="ring-svg" viewBox="0 0 100 100">
                  <circle className="ring-bg" cx="50" cy="50" r="42"></circle>
                  <circle
                    className="ring-fill"
                    cx="50"
                    cy="50"
                    r="42"
                    style={{
                      strokeDasharray: 264,
                      strokeDashoffset: 264 - (264 * progressPercent) / 100,
                    }}
                  ></circle>
                </svg>
                <div className="ring-text">
                  <span className="ring-pct">{progressPercent}%</span>
                  <span className="ring-sub">Done</span>
                </div>
              </div>
              <div className="daily-goal-info">
                <div className="goal-title-wrap">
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
                    className="lucide lucide-target goal-icon"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10"></circle>
                    <circle cx="12" cy="12" r="6"></circle>
                    <circle cx="12" cy="12" r="2"></circle>
                  </svg>
                  <h3>Daily Focus Target</h3>
                </div>
                <p className="goal-desc">
                  {formatDurationHoursMinutes(totalTodayMins)} / {dailyGoalHours}h completed today
                </p>
                <div className="goal-selector-pills">
                  {[6, 8, 10, 12].map((hours) => (
                    <button
                      key={hours}
                      onClick={() => handleGoalHourSelect(hours)}
                      className={`goal-pill ${dailyGoalHours === hours ? 'active' : ''}`}
                    >
                      {hours} Hours
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="dashboard-distribution">
            <div className="dist-header">
              <div className="dist-title-wrap">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="lucide lucide-chart-pie dist-icon"
                  aria-hidden="true"
                >
                  <path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z"></path>
                  <path d="M21.21 15.89A10 10 0 1 1 8 2.83"></path>
                </svg>
                <h4>Today's Distribution</h4>
              </div>
            </div>
            <div className="dist-bars">
              <div
                className="dist-row"
                onClick={() => onAddManualTimeType?.('Lectures', 30)}
                style={{ cursor: 'pointer' }}
                title="Click to log 30m Lectures"
              >
                <div className="dist-label-group">
                  <span style={{ color: 'rgb(59, 130, 246)', display: 'flex' }}>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="lucide lucide-monitor-play"
                      aria-hidden="true"
                    >
                      <path d="M15.033 9.44a.647.647 0 0 1 0 1.12l-4.065 2.352a.645.645 0 0 1-.968-.56V7.648a.645.645 0 0 1 .967-.56z"></path>
                      <path d="M12 17v4"></path>
                      <path d="M8 21h8"></path>
                      <rect x="2" y="3" width="20" height="14" rx="2"></rect>
                    </svg>
                  </span>
                  <span className="dist-name">Lectures</span>
                </div>
                <div className="dist-bar-bg">
                  <div
                    className="dist-bar-fill"
                    style={{
                      width: `${
                        totalTodayMins > 0
                          ? Math.round((todayDistribution.lectures / totalTodayMins) * 100)
                          : 0
                      }%`,
                      background: 'rgb(59, 130, 246)',
                    }}
                  ></div>
                </div>
                <span className="dist-time">
                  {formatDurationHoursMinutes(todayDistribution.lectures)}
                </span>
              </div>

              <div
                className="dist-row"
                onClick={() => onAddManualTimeType?.('Self Study', 30)}
                style={{ cursor: 'pointer' }}
                title="Click to log 30m Self Study"
              >
                <div className="dist-label-group">
                  <span style={{ color: 'rgb(16, 185, 129)', display: 'flex' }}>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="lucide lucide-book-open"
                      aria-hidden="true"
                    >
                      <path d="M12 5v16"></path>
                      <path d="M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z"></path>
                    </svg>
                  </span>
                  <span className="dist-name">Self Study</span>
                </div>
                <div className="dist-bar-bg">
                  <div
                    className="dist-bar-fill"
                    style={{
                      width: `${
                        totalTodayMins > 0
                          ? Math.round((todayDistribution.selfStudy / totalTodayMins) * 100)
                          : 0
                      }%`,
                      background: 'rgb(16, 185, 129)',
                    }}
                  ></div>
                </div>
                <span className="dist-time">
                  {formatDurationHoursMinutes(todayDistribution.selfStudy)}
                </span>
              </div>

              <div
                className="dist-row"
                onClick={() => onAddManualTimeType?.('Solving', 30)}
                style={{ cursor: 'pointer' }}
                title="Click to log 30m Solving"
              >
                <div className="dist-label-group">
                  <span style={{ color: 'rgb(139, 92, 246)', display: 'flex' }}>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="lucide lucide-pen-tool"
                      aria-hidden="true"
                    >
                      <path d="M15.707 21.293a1 1 0 0 1-1.414 0l-1.586-1.586a1 1 0 0 1 0-1.414l5.586-5.586a1 1 0 0 1 1.414 0l1.586 1.586a1 1 0 0 1 0 1.414z"></path>
                      <path d="m18 13-1.375-6.874a1 1 0 0 0-.746-.776L3.235 2.028a1 1 0 0 0-1.207 1.207L5.35 15.879a1 1 0 0 0 .776.746L13 18"></path>
                      <path d="m2.3 2.3 7.286 7.286"></path>
                      <circle cx="11" cy="11" r="2"></circle>
                    </svg>
                  </span>
                  <span className="dist-name">Solving</span>
                </div>
                <div className="dist-bar-bg">
                  <div
                    className="dist-bar-fill"
                    style={{
                      width: `${
                        totalTodayMins > 0
                          ? Math.round((todayDistribution.solving / totalTodayMins) * 100)
                          : 0
                      }%`,
                      background: 'rgb(139, 92, 246)',
                    }}
                  ></div>
                </div>
                <span className="dist-time">
                  {formatDurationHoursMinutes(todayDistribution.solving)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="dashboard-plant-card">
          <iframe
            src={`/plant.html?embed=true&progress=${Math.min(
              100,
              Math.round((totalTodayMins / goalMinutes) * 100)
            )}`}
            title="Study Plant"
            className="plant-iframe"
          ></iframe>
        </div>
      </section>

      {/* Weekly Reset Notice Banner */}
      <div className="weekly-reset-notice-banner">
        <div className="reset-notice-icon-wrap">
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
            className="lucide lucide-info"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10"></circle>
            <path d="M12 16v-4"></path>
            <path d="M12 8h.01"></path>
          </svg>
        </div>
        <div className="reset-notice-text">
          <span className="notice-heading">Streak &amp; Consistency Rule</span>
          <p className="notice-body">
            A minimum of <strong>2 hours (120 mins)</strong> of study per day is required to build
            and maintain your streak. Keep pushing forward, your all-time data is permanently safe!
          </p>
        </div>
      </div>

      {/* Quick Actions Section */}
      <section className="quick-actions-section">
        <div className="section-header">
          <div className="section-title-group">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="lucide lucide-zap section-icon"
              aria-hidden="true"
            >
              <path d="M15.914 4a1.5 1.5 0 00-2.474-1.561l-9 9A1.5 1.5 0 005.5 14h4.002a.5.5 0 01.471.666L8.086 20a1.5 1.5 0 002.475 1.56l9-9A1.5 1.5 0 0018.5 10h-3.997a.5.5 0 01-.472-.667z"></path>
            </svg>
            <h2 className="section-title">Quick Actions</h2>
          </div>
        </div>

        <div className="quick-actions-grid">
          <button className="action-card action-timer" onClick={() => onNavigate('timer')}>
            <div className="action-icon">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="currentColor"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="lucide lucide-play"
                aria-hidden="true"
              >
                <path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"></path>
              </svg>
            </div>
            <div className="action-info">
              <span className="action-title">Focus Timer</span>
              <span className="action-desc">Start a study session</span>
            </div>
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
              className="lucide lucide-arrow-right action-arrow"
              aria-hidden="true"
            >
              <path d="M5 12h14"></path>
              <path d="m12 5 7 7-7 7"></path>
            </svg>
          </button>

          <button className="action-card action-groups" onClick={() => onNavigate('groups')}>
            <div className="action-icon">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="lucide lucide-users"
                aria-hidden="true"
              >
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                <path d="M16 3.128a4 4 0 0 1 0 7.744"></path>
                <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
                <circle cx="9" cy="7" r="4"></circle>
              </svg>
            </div>
            <div className="action-info">
              <span className="action-title">Study Groups</span>
              <span className="action-desc">Study with others</span>
            </div>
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
              className="lucide lucide-arrow-right action-arrow"
              aria-hidden="true"
            >
              <path d="M5 12h14"></path>
              <path d="m12 5 7 7-7 7"></path>
            </svg>
          </button>



          <button
            className="action-card action-analytics"
            onClick={() => onNavigate('analytics')}
          >
            <div className="action-icon">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="lucide lucide-trending-up"
                aria-hidden="true"
              >
                <path d="M16 7h6v6"></path>
                <path d="m22 7-8.5 8.5-5-5L2 17"></path>
              </svg>
            </div>
            <div className="action-info">
              <span className="action-title">Analytics</span>
              <span className="action-desc">Track your progress</span>
            </div>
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
              className="lucide lucide-arrow-right action-arrow"
              aria-hidden="true"
            >
              <path d="M5 12h14"></path>
              <path d="m12 5 7 7-7 7"></path>
            </svg>
          </button>
        </div>
      </section>

      {/* Edit Exam Target Timer Modal */}
      {showEditTimerModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem',
          }}
          onClick={() => setShowEditTimerModal(false)}
        >
          <div
            style={{
              background: '#0c1626',
              border: '1px solid rgba(0, 212, 255, 0.3)',
              borderRadius: '20px',
              maxWidth: '440px',
              width: '100%',
              padding: '1.75rem',
              boxShadow: '0 20px 50px rgba(0,0,0,0.8), 0 0 30px rgba(0,212,255,0.2)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1.25rem',
              }}
            >
              <h3
                style={{
                  color: '#fff',
                  fontSize: '17px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <Target size={18} style={{ color: '#00d4ff' }} />
                Edit Countdown Target
              </h3>
              <button
                type="button"
                onClick={() => setShowEditTimerModal(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '6px', display: 'block', fontWeight: 600 }}>
                  Target Exam Name
                </label>
                <input
                  type="text"
                  value={editExamName}
                  onChange={(e) => setEditExamName(e.target.value)}
                  placeholder="e.g. JEE Mains 2027"
                  style={{
                    width: '100%',
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: '10px',
                    padding: '10px 12px',
                    color: '#fff',
                    fontSize: '14px',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                <div>
                  <label style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '4px', display: 'block', fontWeight: 600 }}>
                    Days
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editDays}
                    onChange={(e) => setEditDays(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.15)',
                      borderRadius: '8px',
                      padding: '8px 10px',
                      color: '#fff',
                      fontSize: '13px',
                      outline: 'none',
                      boxSizing: 'border-box',
                      textAlign: 'center',
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '4px', display: 'block', fontWeight: 600 }}>
                    Hours
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="23"
                    value={editHours}
                    onChange={(e) => setEditHours(Math.max(0, Math.min(23, parseInt(e.target.value, 10) || 0)))}
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.15)',
                      borderRadius: '8px',
                      padding: '8px 10px',
                      color: '#fff',
                      fontSize: '13px',
                      outline: 'none',
                      boxSizing: 'border-box',
                      textAlign: 'center',
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '4px', display: 'block', fontWeight: 600 }}>
                    Mins
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={editMinutes}
                    onChange={(e) => setEditMinutes(Math.max(0, Math.min(59, parseInt(e.target.value, 10) || 0)))}
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.15)',
                      borderRadius: '8px',
                      padding: '8px 10px',
                      color: '#fff',
                      fontSize: '13px',
                      outline: 'none',
                      boxSizing: 'border-box',
                      textAlign: 'center',
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '4px', display: 'block', fontWeight: 600 }}>
                    Secs
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={editSeconds}
                    onChange={(e) => setEditSeconds(Math.max(0, Math.min(59, parseInt(e.target.value, 10) || 0)))}
                    style={{
                      width: '100%',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.15)',
                      borderRadius: '8px',
                      padding: '8px 10px',
                      color: '#fff',
                      fontSize: '13px',
                      outline: 'none',
                      boxSizing: 'border-box',
                      textAlign: 'center',
                    }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleSaveTimer}
                style={{
                  marginTop: '10px',
                  background: 'linear-gradient(135deg, #00d4ff, #0060ff)',
                  border: 'none',
                  color: '#fff',
                  borderRadius: '12px',
                  padding: '12px',
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 4px 15px rgba(0, 212, 255, 0.3)',
                }}
              >
                Save Target Timer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share Modal */}
      {showShareModal && (
        <div className="share-modal-overlay" onClick={() => setShowShareModal(false)}>
          <div className="share-modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="share-close-btn" onClick={() => setShowShareModal(false)}>
              <X width={20} height={20} />
            </button>
            <div className="share-header">
              <Share2 className="share-icon" width={22} height={22} />
              <h2>Share Progress Card</h2>
            </div>
            <div className="report-card-preview" id="report-card">
              <div className="report-card-top">
                <div className="report-avatar">
                  <img alt="" src={user.avatarUrl} />
                </div>
                <div className="report-user-info">
                  <span className="report-username">{user.name}</span>
                  <span className="report-tag">SagaBWX Focus Warrior</span>
                </div>
                <div className="report-pwx-logo">
                  <img
                    alt="SagaBWX Logo"
                    referrerPolicy="no-referrer"
                    src="/bwx-logo.png"
                    style={{
                      width: '22px',
                      height: '22px',
                      borderRadius: '4px',
                      objectFit: 'cover',
                    }}
                  />
                  <span>SagaBWX</span>
                </div>
              </div>
              <div className="report-stats-grid">
                <div className="report-stat-box">
                  <Clock className="stat-ic cyan" width={18} height={18} />
                  <span className="stat-val">{formatHoursDecimal(totalTodayMins)} hrs</span>
                  <span className="stat-lbl">Today</span>
                </div>
                <div className="report-stat-box">
                  <Trophy className="stat-ic purple" width={18} height={18} />
                  <span className="stat-val">{formatHoursDecimal(thisWeekMinutes)} hrs</span>
                  <span className="stat-lbl">This Week</span>
                </div>
                <div className="report-stat-box">
                  <Flame className="stat-ic gold" width={18} height={18} />
                  <span className="stat-val">{user.streakDays} Days</span>
                  <span className="stat-lbl">Streak</span>
                </div>
                <div className="report-stat-box">
                  <Zap className="stat-ic emerald" width={18} height={18} />
                  <span className="stat-val">{user.totalSessions}</span>
                  <span className="stat-lbl">Sessions</span>
                </div>
              </div>
              <div className="report-card-footer">
                <span>SagaBWX • Master Your Focus</span>
              </div>
            </div>
            {shareToast && (
              <div style={{ textAlign: 'center', fontSize: '12px', color: '#34d399', fontWeight: 700, marginBottom: '8px' }}>
                ✓ {shareToast}
              </div>
            )}
            <div className="share-actions">
              <button
                className="btn-download-image"
                onClick={() => {
                  const summary = `🔥 ${user.name}'s SagaBWX Report: Today ${formatHoursDecimal(totalTodayMins)}h | Week ${formatHoursDecimal(thisWeekMinutes)}h | Streak ${user.streakDays}d | ${user.totalSessions} sessions`;
                  if (navigator.clipboard) {
                    navigator.clipboard.writeText(summary).catch(() => {});
                  }
                  setShareToast('Progress report summary copied to clipboard!');
                  setTimeout(() => setShareToast(null), 3000);
                }}
              >
                <Download width={16} height={16} />
                <span>Copy Report Summary</span>
              </button>
              <a
                className="btn-whatsapp-share"
                style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                href={`https://wa.me/?text=${encodeURIComponent(
                  `🔥 Checkout my progress on SagaBWX! Today: ${formatHoursDecimal(
                    totalTodayMins
                  )} hrs | Streak: ${user.streakDays} Days.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Share2 width={16} height={16} />
                <span>Share on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
