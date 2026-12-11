import React, { useState, useRef } from 'react';
import {
  Layers,
  RotateCcw,
  Clock,
  Search,
  Filter,
  AlertCircle,
  Check,
  X,
  RefreshCw,
} from 'lucide-react';
import { SyllabusChapter } from '../types/index.ts';
import { lofiAudio } from '../utils/audio.ts';
import confetti from 'canvas-confetti';

interface SyllabusTrackerViewProps {
  chapters: SyllabusChapter[];
  todayMinutes?: number;
  onUpdateChapterStatus: (id: string, status: SyllabusChapter['status']) => void;
  onResetTracker: () => void;
  onAddTarget?: (text: string) => void;
}

const STATUS_LABELS: Record<SyllabusChapter['status'], string> = {
  'full-confidence': 'Full Confidence',
  'needs-revision': 'Completed (Revise)',
  'not-started': 'Not Started',
};

export default function SyllabusTrackerView({
  chapters,
  todayMinutes = 0,
  onUpdateChapterStatus,
  onResetTracker,
  onAddTarget,
}: SyllabusTrackerViewProps) {
  const [subjectFilter, setSubjectFilter] = useState<'All' | 'Physics' | 'Chemistry' | 'Mathematics'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'All' | 'High' | 'Medium' | 'Low'>('All');
  const [activeMobileCol, setActiveMobileCol] = useState<'full-confidence' | 'needs-revision' | 'not-started'>('not-started');
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<{
    chapterId: string;
    chapterName: string;
    prevStatus: SyllabusChapter['status'];
    newStatus: SyllabusChapter['status'];
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [confirmReset, setConfirmReset] = useState(false);
  void todayMinutes;
  void onAddTarget;

  // Status counts across all chapters
  const totalChapters = chapters.length;
  const fullConfCount = chapters.filter((c) => c.status === 'full-confidence').length;
  const needsReviseCount = chapters.filter((c) => c.status === 'needs-revision').length;
  const notStartedCount = chapters.filter((c) => c.status === 'not-started').length;
  const totalCompleted = fullConfCount + needsReviseCount;

  // Percentage calculations
  const progressPercent = totalChapters > 0 ? Math.round((totalCompleted / totalChapters) * 100) : 0;
  const fullConfWidth = totalChapters > 0 ? ((fullConfCount / totalChapters) * 100).toFixed(5) : '0';
  const needsRevWidth = totalChapters > 0 ? ((needsReviseCount / totalChapters) * 100).toFixed(5) : '0';

  // Marks sum in Full Confidence
  const fullConfWeight = chapters
    .filter((c) => c.status === 'full-confidence')
    .reduce((acc, c) => acc + c.weightagePercent, 0);

  // High priority counts
  const totalHighPriority = chapters.filter((c) => c.highPriority).length;
  const highPriorityMastered = chapters.filter((c) => c.highPriority && c.status === 'full-confidence').length;

  // Subject counts
  const physicsCount = chapters.filter((c) => c.subject === 'Physics').length;
  const chemistryCount = chapters.filter((c) => c.subject === 'Chemistry').length;
  const mathCount = chapters.filter((c) => c.subject === 'Mathematics').length;

  // Filtered chapters
  const filteredChapters = chapters.filter((c) => {
    if (subjectFilter !== 'All' && c.subject !== subjectFilter) return false;

    if (priorityFilter !== 'All') {
      if (priorityFilter === 'High' && !c.highPriority) return false;
      if (priorityFilter === 'Medium' && (c.highPriority || c.weightagePercent <= 1)) return false;
      if (priorityFilter === 'Low' && (c.highPriority || c.weightagePercent > 1)) return false;
    }

    if (searchQuery.trim() && !c.name.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }

    return true;
  });

  const fullConfidenceList = filteredChapters.filter((c) => c.status === 'full-confidence');
  const needsRevisionList = filteredChapters.filter((c) => c.status === 'needs-revision');
  const notStartedList = filteredChapters.filter((c) => c.status === 'not-started');

  const handleStatusChange = (id: string, newStatus: SyllabusChapter['status']) => {
    const ch = chapters.find((c) => c.id === id);
    if (!ch || ch.status === newStatus) return;

    lofiAudio.playCoinSound();
    if (newStatus === 'full-confidence') {
      confetti({ particleCount: 35, spread: 60, origin: { y: 0.8 } });
    }
    onUpdateChapterStatus(id, newStatus);

    setActionToast({
      chapterId: id,
      chapterName: ch.name,
      prevStatus: ch.status,
      newStatus,
    });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setActionToast(null);
    }, 4000);
  };

  const handleDragOver = (e: React.DragEvent, col: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverCol !== col) {
      setDragOverCol(col);
    }
  };

  const handleDragLeave = (col: string) => {
    if (dragOverCol === col) {
      setDragOverCol(null);
    }
  };

  const handleDrop = (e: React.DragEvent, targetStatus: SyllabusChapter['status']) => {
    e.preventDefault();
    setDragOverCol(null);
    const chapterId = e.dataTransfer.getData('text/plain');
    if (chapterId) {
      handleStatusChange(chapterId, targetStatus);
    }
  };

  return (
    <div className="s60-page">
      {/* Live Feedback Toast with 1-Click Undo */}
      {actionToast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl bg-[#081223]/95 border border-cyan-500/40 shadow-2xl backdrop-blur-xl text-xs sm:text-sm text-slate-100"
        >
          <span className="font-semibold">
            <strong className="text-cyan-300">{actionToast.chapterName}</strong> →{' '}
            {STATUS_LABELS[actionToast.newStatus]}
          </span>
          <button
            type="button"
            onClick={() => {
              onUpdateChapterStatus(actionToast.chapterId, actionToast.prevStatus);
              setActionToast(null);
            }}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-bold text-cyan-300 cursor-pointer"
          >
            Undo
          </button>
        </div>
      )}

      {/* Hero Header */}
      <header className="s60-hero">
        <div className="s60-hero-left">
          <div className="s60-hero-icon">
            <Layers width={24} height={24} className="lucide lucide-layers" aria-hidden="true" />
          </div>
          <div className="s60-hero-text">
            <div className="s60-title-row">
              <h1 className="s60-title-text">JEE 60-Day Syllabus Tracker</h1>
              <span className="s60-prep-badge">JEE Main 2027</span>
            </div>
            <p className="s60-subtitle-text">
              Tap <strong>Full</strong>, <strong>Revise</strong>, or <strong>Reset</strong> on any chapter card (or drag cards on desktop) to track mastery.
            </p>
          </div>
        </div>

        <div className="s60-hero-actions" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {confirmReset ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                className="s60-reset-btn"
                style={{ background: 'rgba(239, 68, 68, 0.25)', borderColor: '#ef4444', color: '#fca5a5' }}
                onClick={() => {
                  onResetTracker();
                  setConfirmReset(false);
                }}
              >
                <Check width={13} height={13} />
                <span>Confirm Reset</span>
              </button>
              <button
                type="button"
                className="s60-reset-btn"
                onClick={() => setConfirmReset(false)}
              >
                <X width={13} height={13} />
                <span>Cancel</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="s60-reset-btn"
              title="Reset all chapters to Not Started"
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw width={13} height={13} className="lucide lucide-rotate-ccw" aria-hidden="true" />
              <span>Reset Tracker</span>
            </button>
          )}
        </div>
      </header>

      {/* Deadline Warning Banner */}
      <div className="s60-deadline-banner">
        <div className="s60-db-left">
          <div className="s60-db-icon-wrap">
            <AlertCircle width={16} height={16} className="lucide lucide-circle-alert" aria-hidden="true" />
          </div>
          <div className="s60-db-text">
            <span className="s60-db-tag">⚠️ Important Warning:</span>
            <span className="s60-db-msg">
              Ye feature sirf <strong>20 December</strong> tak valid hai — tab tak apna syllabus poora karna hi padega!
            </span>
          </div>
        </div>
        <div className="s60-db-badge">
          <Clock width={12} height={12} className="lucide lucide-clock" aria-hidden="true" />
          <span>Valid Till: 20 Dec</span>
        </div>
      </div>

      {/* Status Bar */}
      <section className="s60-status-bar">
        <div className="s60-sb-progress">
          <div className="s60-sb-progress-head">
            <span className="s60-sb-title">Syllabus Progress</span>
            <span className="s60-sb-percent">
              {progressPercent}% <small>({totalCompleted}/{totalChapters})</small>
            </span>
          </div>
          <div className="s60-sb-track">
            <div
              className="s60-sb-fill fill-full"
              title={`Full Confidence: ${fullConfCount} chapters`}
              style={{ width: `${fullConfWidth}%` }}
            ></div>
            <div
              className="s60-sb-fill fill-rev"
              title={`Needs Revision: ${needsReviseCount} chapters`}
              style={{ width: `${needsRevWidth}%` }}
            ></div>
          </div>
        </div>

        <div className="s60-sb-chips">
          <div className="s60-sb-chip chip-confident">
            <span className="chip-dot dot-confident"></span>
            <span className="chip-label">Full Conf:</span>
            <span className="chip-num">{fullConfCount}</span>
            <span className="chip-sub">(~{fullConfWeight}/300M)</span>
          </div>
          <div className="s60-sb-chip chip-revision">
            <span className="chip-dot dot-revision"></span>
            <span className="chip-label">Revise:</span>
            <span className="chip-num">{needsReviseCount}</span>
          </div>
          <div className="s60-sb-chip chip-unstarted">
            <span className="chip-dot dot-unstarted"></span>
            <span className="chip-label">Not Started:</span>
            <span className="chip-num">{notStartedCount}</span>
          </div>
          <div className="s60-sb-chip chip-priority">
            <span className="chip-fire">🔥</span>
            <span className="chip-label">High Priority:</span>
            <span className="chip-num">
              {highPriorityMastered}/{totalHighPriority}
            </span>
          </div>
        </div>
      </section>

      {/* Controls: Subject Tabs, Search Box, Priority Dropdown */}
      <section className="s60-controls">
        <div className="s60-subject-tabs">
          <button
            type="button"
            className={`subject-tab ${subjectFilter === 'All' ? 'active' : ''} all`}
            onClick={() => setSubjectFilter('All')}
          >
            <span>All</span>
            <span className="tab-count">{totalChapters}</span>
          </button>
          <button
            type="button"
            className={`subject-tab ${subjectFilter === 'Physics' ? 'active' : ''} physics`}
            onClick={() => setSubjectFilter('Physics')}
          >
            <span>Physics</span>
            <span className="tab-count">{physicsCount}</span>
          </button>
          <button
            type="button"
            className={`subject-tab ${subjectFilter === 'Chemistry' ? 'active' : ''} chemistry`}
            onClick={() => setSubjectFilter('Chemistry')}
          >
            <span>Chemistry</span>
            <span className="tab-count">{chemistryCount}</span>
          </button>
          <button
            type="button"
            className={`subject-tab ${subjectFilter === 'Mathematics' ? 'active' : ''} mathematics`}
            onClick={() => setSubjectFilter('Mathematics')}
          >
            <span>Mathematics</span>
            <span className="tab-count">{mathCount}</span>
          </button>
        </div>

        <div className="s60-filter-actions">
          <div className="s60-search-box">
            <Search width={14} height={14} className="lucide lucide-search search-icon" aria-hidden="true" />
            <input
              placeholder="Search chapters…"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="s60-priority-dropdown-wrap">
            <Filter width={13} height={13} className="lucide lucide-funnel filter-icon" aria-hidden="true" />
            <select
              className="priority-select"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as any)}
            >
              <option value="All">All Priorities</option>
              <option value="High">🔥 High Priority</option>
              <option value="Medium">⚡ Medium Priority</option>
              <option value="Low">📘 Low Priority</option>
            </select>
          </div>
        </div>
      </section>

      {/* Mobile column selection tabs */}
      <div className="s60-mobile-tabs">
        <button
          type="button"
          className={`mobile-tab-btn ${activeMobileCol === 'full-confidence' ? 'active' : ''} col-full_confidence`}
          onClick={() => setActiveMobileCol('full-confidence')}
        >
          <span className="mob-dot" style={{ backgroundColor: 'rgb(16, 185, 129)' }}></span>
          <span className="mob-label">Full Conf</span>
          <span className="mob-badge">{fullConfidenceList.length}</span>
        </button>
        <button
          type="button"
          className={`mobile-tab-btn ${activeMobileCol === 'needs-revision' ? 'active' : ''} col-revision_needed`}
          onClick={() => setActiveMobileCol('needs-revision')}
        >
          <span className="mob-dot" style={{ backgroundColor: 'rgb(245, 158, 11)' }}></span>
          <span className="mob-label">Revise</span>
          <span className="mob-badge">{needsRevisionList.length}</span>
        </button>
        <button
          type="button"
          className={`mobile-tab-btn ${activeMobileCol === 'not-started' ? 'active' : ''} col-not_started`}
          onClick={() => setActiveMobileCol('not-started')}
        >
          <span className="mob-dot" style={{ backgroundColor: 'rgb(148, 163, 184)' }}></span>
          <span className="mob-label">Not Started</span>
          <span className="mob-badge">{notStartedList.length}</span>
        </button>
      </div>

      {/* Board Columns */}
      <section className="s60-board">
        {/* Column 1: Full Confidence */}
        <div
          className={`s60-column col-full_confidence ${
            activeMobileCol === 'full-confidence' ? 'mobile-visible' : 'mobile-hidden'
          } ${dragOverCol === 'full-confidence' ? 'ring-2 ring-emerald-500/50' : ''}`}
          onDragOver={(e) => handleDragOver(e, 'full-confidence')}
          onDragLeave={() => handleDragLeave('full-confidence')}
          onDrop={(e) => handleDrop(e, 'full-confidence')}
        >
          <div className="col-header-clean">
            <div className="col-header-left">
              <span className="col-indicator" style={{ backgroundColor: 'rgb(16, 185, 129)' }}></span>
              <h2 className="col-title">Full Confidence</h2>
            </div>
            <span
              className="col-count-pill"
              style={{ color: 'rgb(16, 185, 129)', background: 'rgba(16, 185, 129, 0.1)' }}
            >
              {fullConfidenceList.length}
            </span>
          </div>

          <div className="col-cards-list">
            {fullConfidenceList.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                No chapters marked Full Confidence yet. Tap &quot;Full&quot; on any chapter card!
              </p>
            ) : (
              fullConfidenceList.map((ch) => (
                <CleanChapterCard key={ch.id} chapter={ch} onStatusChange={handleStatusChange} />
              ))
            )}
          </div>
        </div>

        {/* Column 2: Completed (No Confidence) */}
        <div
          className={`s60-column col-revision_needed ${
            activeMobileCol === 'needs-revision' ? 'mobile-visible' : 'mobile-hidden'
          } ${dragOverCol === 'needs-revision' ? 'ring-2 ring-amber-500/50' : ''}`}
          onDragOver={(e) => handleDragOver(e, 'needs-revision')}
          onDragLeave={() => handleDragLeave('needs-revision')}
          onDrop={(e) => handleDrop(e, 'needs-revision')}
        >
          <div className="col-header-clean">
            <div className="col-header-left">
              <span className="col-indicator" style={{ backgroundColor: 'rgb(245, 158, 11)' }}></span>
              <h2 className="col-title">Completed (No Confidence)</h2>
            </div>
            <span
              className="col-count-pill"
              style={{ color: 'rgb(245, 158, 11)', background: 'rgba(245, 158, 11, 0.1)' }}
            >
              {needsRevisionList.length}
            </span>
          </div>

          <div className="col-cards-list">
            {needsRevisionList.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                No chapters waiting for revision.
              </p>
            ) : (
              needsRevisionList.map((ch) => (
                <CleanChapterCard key={ch.id} chapter={ch} onStatusChange={handleStatusChange} />
              ))
            )}
          </div>
        </div>

        {/* Column 3: Not Started */}
        <div
          className={`s60-column col-not_started ${
            activeMobileCol === 'not-started' ? 'mobile-visible' : 'mobile-hidden'
          } ${dragOverCol === 'not-started' ? 'ring-2 ring-slate-400/50' : ''}`}
          onDragOver={(e) => handleDragOver(e, 'not-started')}
          onDragLeave={() => handleDragLeave('not-started')}
          onDrop={(e) => handleDrop(e, 'not-started')}
        >
          <div className="col-header-clean">
            <div className="col-header-left">
              <span className="col-indicator" style={{ backgroundColor: 'rgb(148, 163, 184)' }}></span>
              <h2 className="col-title">Not Started</h2>
            </div>
            <span
              className="col-count-pill"
              style={{ color: 'rgb(148, 163, 184)', background: 'rgba(148, 163, 184, 0.08)' }}
            >
              {notStartedList.length}
            </span>
          </div>

          <div className="col-cards-list">
            {notStartedList.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                All filtered chapters are completed! 🎉
              </p>
            ) : (
              notStartedList.map((ch) => (
                <CleanChapterCard key={ch.id} chapter={ch} onStatusChange={handleStatusChange} />
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function CleanChapterCard({
  chapter,
  onStatusChange,
}: {
  chapter: SyllabusChapter;
  onStatusChange: (id: string, status: SyllabusChapter['status']) => void;
}) {
  const stopCardDrag = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      className="s60-clean-card"
      draggable={true}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', chapter.id);
        e.dataTransfer.effectAllowed = 'move';
      }}
    >
      <div className="clean-card-head">
        <span className="clean-chapter-name">{chapter.name}</span>
        <div className="clean-card-tags">
          {chapter.highPriority && <span className="clean-priority-tag">🔥 High</span>}
          <span className="clean-weight-tag">~{chapter.weightagePercent}%</span>
        </div>
      </div>

      <div className="clean-card-foot" style={{ flexWrap: 'wrap', gap: '8px' }}>
        <span className={`clean-sub-badge sub-${chapter.subject.toLowerCase()}`}>{chapter.subject}</span>

        <div
          className="flex items-center gap-1.5 flex-wrap"
          onMouseDown={stopCardDrag}
          onPointerDown={stopCardDrag}
          onTouchStart={stopCardDrag}
          onDragStart={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          <button
            type="button"
            draggable={false}
            aria-label={`Mark ${chapter.name} Full Confidence`}
            aria-pressed={chapter.status === 'full-confidence'}
            onClick={(e) => {
              e.stopPropagation();
              onStatusChange(chapter.id, 'full-confidence');
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
              chapter.status === 'full-confidence'
                ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.45)]'
                : 'bg-emerald-500/10 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/35'
            }`}
          >
            <Check size={11} />
            <span>Full</span>
          </button>

          <button
            type="button"
            draggable={false}
            aria-label={`Mark ${chapter.name} Needs Revision`}
            aria-pressed={chapter.status === 'needs-revision'}
            onClick={(e) => {
              e.stopPropagation();
              onStatusChange(chapter.id, 'needs-revision');
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
              chapter.status === 'needs-revision'
                ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.45)]'
                : 'bg-amber-500/10 hover:bg-amber-500/25 text-amber-300 border-amber-500/35'
            }`}
          >
            <RefreshCw size={10} />
            <span>Revise</span>
          </button>

          <button
            type="button"
            draggable={false}
            aria-label={`Reset ${chapter.name} to Not Started`}
            aria-pressed={chapter.status === 'not-started'}
            onClick={(e) => {
              e.stopPropagation();
              onStatusChange(chapter.id, 'not-started');
            }}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
              chapter.status === 'not-started'
                ? 'bg-slate-600 text-white border-slate-400'
                : 'bg-slate-800/70 hover:bg-slate-700 text-slate-300 border-slate-700'
            }`}
          >
            <X size={10} />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
}
