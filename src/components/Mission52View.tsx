import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  CheckCircle2,
  Flame,
  Info,
  RotateCcw,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  DEFAULT_MISSION52_SCHEDULE,
  MISSION52_CUSTOM_SCHEDULE_KEY,
  MISSION52_STORAGE_KEY,
  MISSION52_TASK_DEFS,
  MISSION52_TOTAL_DAYS,
  Mission52DaySchedule,
  Mission52Subject,
  computeMission52Stats,
  formatMission52Date,
  getDayEntries,
  getTodayMission52Day,
  isTaskOptionalForChapterCount,
  makeMission52TaskKey,
  normalizeMission52DaySchedule,
  parseCustomMission52Schedule,
} from '../utils/mission52.ts';
import { lofiAudio } from '../utils/audio.ts';

const SUBJECT_ACCENTS: Record<
  Mission52Subject,
  { badge: string; border: string; glow: string; dot: string }
> = {
  Physics: {
    badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
    border: 'border-cyan-500/30',
    glow: 'from-cyan-500/15 to-transparent',
    dot: 'bg-cyan-400',
  },
  Maths: {
    badge: 'bg-violet-500/15 text-violet-300 border-violet-500/35',
    border: 'border-violet-500/30',
    glow: 'from-violet-500/15 to-transparent',
    dot: 'bg-violet-400',
  },
  Chemistry: {
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    border: 'border-emerald-500/30',
    glow: 'from-emerald-500/15 to-transparent',
    dot: 'bg-emerald-400',
  },
};

export default function Mission52View() {
  const [schedule, setSchedule] = useState<Mission52DaySchedule[]>(() => {
    try {
      const savedCustom = localStorage.getItem(MISSION52_CUSTOM_SCHEDULE_KEY);
      if (savedCustom) {
        const parsed = JSON.parse(savedCustom);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((item, idx) => normalizeMission52DaySchedule(item, idx));
        }
      }
    } catch {
      // fallback to default schedule
    }
    return DEFAULT_MISSION52_SCHEDULE;
  });

  const [progress, setProgress] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(MISSION52_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const [currentDay, setCurrentDay] = useState<number>(() => getTodayMission52Day());
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(MISSION52_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage errors
    }
  }, [progress]);

  const totalDaysCount = schedule.length || MISSION52_TOTAL_DAYS;
  const activeDayIndex = Math.max(0, Math.min(totalDaysCount - 1, currentDay - 1));
  const dayData = schedule[activeDayIndex] || schedule[0];
  const dayEntries = useMemo(() => (dayData ? getDayEntries(dayData) : []), [dayData]);

  const overallStats = useMemo(
    () => computeMission52Stats(schedule, progress),
    [schedule, progress]
  );

  const isTaskChecked = (
    dayNum: number,
    subject: Mission52Subject,
    chapter: string,
    taskId: (typeof MISSION52_TASK_DEFS)[number]['id'],
    taskLabel: string
  ) => {
    const key = makeMission52TaskKey(dayNum, subject, chapter, taskId);
    const legacyKey = `${dayNum}|${subject}|${chapter}|${taskLabel}`;
    return Boolean(progress[key] || progress[legacyKey]);
  };

  const dayStats = useMemo(() => {
    if (!dayData) return { done: 0, total: 0, percent: 0 };
    let total = 0;
    let done = 0;
    for (const entry of dayEntries) {
      for (const taskDef of MISSION52_TASK_DEFS) {
        total++;
        const key = makeMission52TaskKey(dayData.day, entry.subject, entry.chapter, taskDef.id);
        const legacyKey = `${dayData.day}|${entry.subject}|${entry.chapter}|${taskDef.label}`;
        if (progress[key] || progress[legacyKey]) done++;
      }
    }
    return {
      done,
      total,
      percent: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  }, [dayData, dayEntries, progress]);

  const isDeadlyDay = dayEntries.length === 1;

  const toggleTask = (
    dayNum: number,
    subject: Mission52Subject,
    chapter: string,
    taskId: (typeof MISSION52_TASK_DEFS)[number]['id'],
    taskLabel: string
  ) => {
    const key = makeMission52TaskKey(dayNum, subject, chapter, taskId);
    const legacyKey = `${dayNum}|${subject}|${chapter}|${taskLabel}`;
    setProgress((prev) => {
      const currentlyChecked = Boolean(prev[key] || prev[legacyKey]);
      const next = { ...prev };
      if (currentlyChecked) {
        delete next[key];
        delete next[legacyKey];
      } else {
        next[key] = true;
        lofiAudio.playCoinSound();
        if (dayStats.total > 0 && dayStats.done + 1 === dayStats.total) {
          confetti({ particleCount: 45, spread: 70, origin: { y: 0.7 } });
        }
      }
      return next;
    });
  };

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseCustomMission52Schedule(importText);
    if (!parsed) {
      setImportError('Paste a valid SCHEDULE array (pairs or day objects).');
      return;
    }
    setSchedule(parsed);
    localStorage.setItem(MISSION52_CUSTOM_SCHEDULE_KEY, JSON.stringify(parsed));
    setCurrentDay(1);
    setShowImportModal(false);
    setImportText('');
    setImportError(null);
  };

  const handleResetProgress = () => {
    setProgress({});
    localStorage.removeItem(MISSION52_STORAGE_KEY);
    setConfirmReset(false);
  };

  const todayDayNum = getTodayMission52Day();

  return (
    <div className="w-full min-h-screen text-slate-100 pb-16">
      <div className="max-w-5xl mx-auto space-y-5">
        {/* Header Card */}
        <div className="relative overflow-hidden p-5 sm:p-6 rounded-2xl border border-cyan-500/25 bg-[#081223]/85 backdrop-blur-xl shadow-[0_16px_42px_-12px_rgba(0,0,0,0.75)]">
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent" />

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 text-[11px] font-extrabold uppercase tracking-wider">
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  52 DAYS - YOUR JEE TRACKER
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[10px] font-bold uppercase tracking-wider">
                  <Sparkles className="w-3 h-3" />
                  Made by Shivay Lad
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white mt-2.5">
                52 DAYS: REALISTIC EXECUTION
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                13 Nov 2026 → 3 Jan 2027 | No burnout, just consistency.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start md:self-center flex-wrap">
              <button
                type="button"
                onClick={() => setShowImportModal(true)}
                className="px-3.5 py-2 rounded-xl bg-[#0b172d] hover:bg-[#112344] border border-slate-700/80 text-xs font-bold text-cyan-300 flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Paste custom 52-day schedule"
              >
                <Upload className="w-3.5 h-3.5" />
                Custom Schedule
              </button>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="px-3.5 py-2 rounded-xl bg-[#0b172d] hover:bg-rose-500/15 border border-slate-700/80 hover:border-rose-500/40 text-xs font-bold text-slate-300 hover:text-rose-300 flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              ) : (
                <div className="flex items-center gap-1.5 bg-rose-950/50 border border-rose-500/40 px-2.5 py-1.5 rounded-xl">
                  <span className="text-[11px] font-bold text-rose-200">Clear all?</span>
                  <button
                    type="button"
                    onClick={handleResetProgress}
                    className="px-2 py-0.5 rounded-md bg-rose-500 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[11px] font-bold cursor-pointer"
                  >
                    No
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Overall 52-Day Progress Bar */}
          <div className="mt-5 pt-4 border-t border-slate-800/80">
            <div className="flex items-center justify-between flex-wrap gap-1.5 text-xs font-semibold mb-2">
              <span className="text-slate-300" id="progressLabel">
                Overall checklist:{' '}
                <span className="text-cyan-300 font-bold font-mono-timer">
                  {overallStats.completedTasks}/{overallStats.totalTasks} ({overallStats.percent}%)
                </span>
              </span>
              <span className="text-emerald-300 font-extrabold font-mono-timer">
                {overallStats.percent}% Complete
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#050a14] border border-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-sky-400 transition-all duration-500"
                style={{ width: `${Math.min(100, overallStats.percent)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Day Navigation Bar */}
        <div className="p-4 rounded-2xl border border-slate-800/80 bg-[#081223]/80 backdrop-blur-xl flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start flex-wrap">
            <button
              type="button"
              onClick={() => setCurrentDay((d) => Math.max(1, d - 1))}
              disabled={currentDay <= 1}
              className="px-2.5 sm:px-3.5 py-2 rounded-xl bg-[#0c1a33] hover:bg-[#13284d] border border-slate-700/80 text-xs font-bold text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer transition-all"
            >
              <ChevronLeft className="w-4 h-4 text-cyan-400" />
              Previous
            </button>

            <button
              type="button"
              onClick={() => setCurrentDay(todayDayNum)}
              className="px-2.5 sm:px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-xs font-extrabold text-cyan-300 flex items-center gap-1 cursor-pointer transition-all"
            >
              <Calendar className="w-3.5 h-3.5" />
              Today (Day {todayDayNum})
            </button>

            <button
              type="button"
              onClick={() => setCurrentDay((d) => Math.min(totalDaysCount, d + 1))}
              disabled={currentDay >= totalDaysCount}
              className="px-2.5 sm:px-3.5 py-2 rounded-xl bg-[#0c1a33] hover:bg-[#13284d] border border-slate-700/80 text-xs font-bold text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer transition-all"
            >
              Next
              <ChevronRight className="w-4 h-4 text-cyan-400" />
            </button>
          </div>

          <div className="text-center sm:text-right">
            <div className="text-sm sm:text-base font-extrabold text-white tracking-tight">
              DAY {String(dayData.day).padStart(2, '0')} —{' '}
              <span className="text-cyan-300">{formatMission52Date(dayData.day)}</span>
            </div>
            <div className="text-xs text-slate-400 mt-0.5 font-mono-timer">
              Today&apos;s checklist: {dayStats.done}/{dayStats.total} ({dayStats.percent}%)
            </div>
          </div>
        </div>

        {/* Dynamic Tip Box matching exact HTML plan */}
        <div
          className={`p-4 rounded-2xl border backdrop-blur-xl flex items-start gap-3 ${
            isDeadlyDay
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-100'
              : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-100'
          }`}
        >
          <Info
            className={`w-4 h-4 mt-0.5 shrink-0 ${
              isDeadlyDay ? 'text-amber-400' : 'text-cyan-400'
            }`}
          />
          <div className="text-xs sm:text-sm leading-relaxed">
            {isDeadlyDay ? (
              <span>
                <strong className="font-extrabold">🔥 Heavy Chapter Alert:</strong> Today is a Deadly
                chapter day! Focus strictly on Lecture + Notes + Exercise + DPP. Manzil PYQ is
                completely optional—only do it if you have leftover energy without sacrificing sleep.
              </span>
            ) : (
              <span>
                <strong className="font-extrabold">⚡ Balanced Execution:</strong> Complete all{' '}
                {dayEntries.length} scheduled chapter{dayEntries.length === 1 ? '' : 's'} steadily.
                Stay calm, keep moving forward, and finish the 5-step checklist before ending your
                day.
              </span>
            )}
          </div>
        </div>

        {/* Quick Day Jump Strip */}
        <div className="p-3 rounded-2xl border border-slate-800/80 bg-[#081223]/70 backdrop-blur-xl">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
            {schedule.map((d) => {
              const isSelected = d.day === currentDay;
              const isToday = d.day === todayDayNum;
              const entries = getDayEntries(d);
              const total = entries.length * MISSION52_TASK_DEFS.length;
              let done = 0;
              for (const entry of entries) {
                for (const td of MISSION52_TASK_DEFS) {
                  if (isTaskChecked(d.day, entry.subject, entry.chapter, td.id, td.label)) {
                    done++;
                  }
                }
              }
              const dayComplete = total > 0 && done === total;

              return (
                <button
                  key={d.day}
                  type="button"
                  onClick={() => setCurrentDay(d.day)}
                  className={`shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-bold font-mono-timer border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.45)]'
                      : dayComplete
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : isToday
                      ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                      : 'bg-[#0b1629] text-slate-400 border-slate-800 hover:border-slate-600 hover:text-slate-200'
                  }`}
                >
                  D{d.day}
                </button>
              );
            })}
          </div>
        </div>

        {/* Exact Day Chapter Cards */}
        <div
          className={`grid gap-4 ${
            dayEntries.length <= 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
          }`}
        >
          {dayEntries.map((entry, idx) => {
            const theme = SUBJECT_ACCENTS[entry.subject];
            const chapDone = MISSION52_TASK_DEFS.filter((t) =>
              isTaskChecked(dayData.day, entry.subject, entry.chapter, t.id, t.label)
            ).length;
            const allDone = chapDone === MISSION52_TASK_DEFS.length;

            return (
              <div
                key={`${dayData.day}-${entry.subject}-${entry.chapter}-${idx}`}
                className={`rounded-2xl border ${
                  allDone ? 'border-emerald-500/45' : theme.border
                } bg-[#081223]/90 backdrop-blur-xl overflow-hidden flex flex-col shadow-[0_12px_32px_-12px_rgba(0,0,0,0.75)]`}
              >
                <div
                  className={`px-4 py-3.5 bg-gradient-to-r ${theme.glow} border-b border-slate-800/80 flex items-center justify-between gap-2`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${theme.dot}`} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md border ${theme.badge}`}
                        >
                          {entry.subject}
                        </span>
                        <h2 className="text-sm sm:text-base font-extrabold text-white truncate">
                          {entry.chapter}
                        </h2>
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-[11px] font-mono-timer font-extrabold px-2.5 py-0.5 rounded-md ${
                      allDone
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {chapDone}/{MISSION52_TASK_DEFS.length}
                  </span>
                </div>

                <div className="p-4 space-y-2.5 flex-1">
                  {MISSION52_TASK_DEFS.map((taskDef) => {
                    const checked = isTaskChecked(
                      dayData.day,
                      entry.subject,
                      entry.chapter,
                      taskDef.id,
                      taskDef.label
                    );
                    const isOptional = isTaskOptionalForChapterCount(dayEntries.length, taskDef.id);
                    const inputId = `m52-${dayData.day}-${idx}-${taskDef.id}`;

                    return (
                      <label
                        key={inputId}
                        htmlFor={inputId}
                        className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border cursor-pointer transition-all select-none ${
                          checked
                            ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-100'
                            : 'bg-[#0b162a]/85 hover:bg-[#10203d] border-slate-800/90 text-slate-200'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <input
                            id={inputId}
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              toggleTask(
                                dayData.day,
                                entry.subject,
                                entry.chapter,
                                taskDef.id,
                                taskDef.label
                              )
                            }
                            className="w-4 h-4 mt-0.5 rounded accent-emerald-400 cursor-pointer shrink-0"
                          />
                          <div className="text-xs sm:text-sm leading-snug">
                            <span
                              className={`font-bold ${
                                checked ? 'line-through text-emerald-300/80' : 'text-white'
                              }`}
                            >
                              {taskDef.label}:
                            </span>{' '}
                            <span className={checked ? 'line-through text-emerald-300/70' : 'text-slate-300'}>
                              {taskDef.desc}
                            </span>
                            {isOptional && (
                              <span className="ml-1.5 text-[11px] font-semibold italic text-amber-300">
                                (Optional today)
                              </span>
                            )}
                          </div>
                        </div>
                        {checked && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer attribution preserved */}
        <div className="text-center text-xs text-slate-500 pt-2">
          Progress auto-saved locally in your browser. Stay healthy, stay consistent! •{' '}
          <span className="text-amber-300 font-semibold uppercase tracking-wider text-[11px]">
            Made by Shivay Lad
          </span>
        </div>
      </div>

      {/* Optional Custom Schedule Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-[#081223] border border-cyan-500/35 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white">Import Custom 52-Day Schedule</h3>
              <button
                type="button"
                onClick={() => {
                  setShowImportModal(false);
                  setImportError(null);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Paste your <code className="text-cyan-300">SCHEDULE</code> array (supports{' '}
              <code className="text-cyan-300">[[&quot;Physics&quot;,&quot;Laws of Motion&quot;]]</code> or day objects).
            </p>
            <form onSubmit={handleImportSubmit} className="space-y-3">
              <textarea
                rows={7}
                value={importText}
                onChange={(e) => {
                  setImportText(e.target.value);
                  setImportError(null);
                }}
                placeholder='[[["Physics", "Laws of Motion"]], [["Physics", "Motion in a Straight Line"], ["Physics", "Basic Maths, Units and Measurements"]]]'
                className="w-full p-3 rounded-xl bg-[#050b16] border border-slate-700 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-400"
              />
              {importError && <p className="text-xs text-rose-400 font-semibold">{importError}</p>}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem(MISSION52_CUSTOM_SCHEDULE_KEY);
                    setSchedule(DEFAULT_MISSION52_SCHEDULE);
                    setShowImportModal(false);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 cursor-pointer"
                >
                  Restore Default
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  Apply Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
