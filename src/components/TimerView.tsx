import { useState, useEffect, useRef } from 'react';
import {
  ChevronLeft,
  Target,
  Hourglass,
  Timer,
  MonitorPlay,
  BookOpen,
  PenTool,
  TriangleAlert,
  Sparkles,
  Play,
  Pause,
  Square,
  Clock,
  PenLine,
  Plus,
  Trash2,
  X,
  Check,
  ArrowRightLeft,
  Music,
  Trophy,
} from 'lucide-react';
import { Subject, StudyType, UserProfile, DailyTarget } from '../types/index.ts';
import { GroupMember } from '../types/index.ts';
import TimerLeaderboardModal from './TimerLeaderboardModal.tsx';
import { formatTimerDisplay, isSessionEligibleForSave } from '../utils/rules.ts';
import { lofiAudio } from '../utils/audio.ts';
import confetti from 'canvas-confetti';

interface TimerViewProps {
  user: UserProfile;
  members: GroupMember[];
  dailyTargets: DailyTarget[];
  leaderboardDisabled?: boolean;
  onToggleTarget: (id: string) => void;
  onAddTarget: (text: string) => void;
  onDeleteTarget?: (id: string) => void;
  onSaveSession: (session: {
    subject: Subject;
    studyType: StudyType;
    durationMinutes: number;
    durationSeconds: number;
  }) => void;
  onAddManualTime: (minutes: number, reason: string) => void;
  onRemoveAccidentalTime: (minutes: number, reason: string) => void;
  onBack: () => void;
  onTimerStatusChange?: (isStudying: boolean, subject?: string, elapsedMinutes?: number) => void;
  onOpenMemberProfile?: (member: GroupMember) => void;
}

type TimerMode = 'target' | 'pomodoro' | 'stopwatch';

interface StudySegment {
  subject: Subject;
  studyType: StudyType;
  seconds: number;
}

export default function TimerView({
  user,
  members,
  dailyTargets,
  leaderboardDisabled = false,
  onToggleTarget,
  onAddTarget,
  onDeleteTarget,
  onSaveSession,
  onAddManualTime,
  onRemoveAccidentalTime,
  onBack,
  onTimerStatusChange,
  onOpenMemberProfile,
}: TimerViewProps) {
  // Timer setup state
  const [mode, setMode] = useState<TimerMode>('target');
  const [targetDurationMins, setTargetDurationMins] = useState<number>(50);
  const [isCustomDuration, setIsCustomDuration] = useState<boolean>(false);
  const [customMinutesInput, setCustomMinutesInput] = useState<string>('45');

  const [pomodoroCycle, setPomodoroCycle] = useState<'25/5' | '50/10' | '90/15'>('50/10');
  const [subject, setSubject] = useState<Subject>('Physics');
  const [customSubject, setCustomSubject] = useState<string>('');
  const [studyType, setStudyType] = useState<StudyType>('Self Study');

  // Active state
  const [isActive, setIsActive] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(50 * 60);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [currentSegmentSeconds, setCurrentSegmentSeconds] = useState<number>(0);
  const [completedSegments, setCompletedSegments] = useState<StudySegment[]>([]);

  // Switch modal state
  const [showSwitchModal, setShowSwitchModal] = useState<boolean>(false);
  const [switchTargetSubject, setSwitchTargetSubject] = useState<Subject>('Physics');
  const [switchTargetCustomSubject, setSwitchTargetCustomSubject] = useState<string>('');
  const [switchTargetStudyType, setSwitchTargetStudyType] = useState<StudyType>('Self Study');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Other Modals
  const [showAddMissingModal, setShowAddMissingModal] = useState<boolean>(false);
  const [showRemoveTimeModal, setShowRemoveTimeModal] = useState<boolean>(false);
  const [showTargetsModal, setShowTargetsModal] = useState<boolean>(false);
  const [showLeaderboardModal, setShowLeaderboardModal] = useState<boolean>(false);
  const [showUnderOneMinAlert, setShowUnderOneMinAlert] = useState<boolean>(false);

  // Target modal input
  const [modalNewTargetText, setModalNewTargetText] = useState<string>('');

  // Manual time inputs
  const [missingMinutes, setMissingMinutes] = useState<number>(60);
  const [missingReason, setMissingReason] = useState<string>("Timer Error / Didn't count");
  const [oathAccepted, setOathAccepted] = useState<boolean>(false);

  const [removeMinutes, setRemoveMinutes] = useState<number>(30);
  const [removeReason, setRemoveReason] = useState<string>('Left timer on by mistake');
  const [promiseAccepted, setPromiseAccepted] = useState<boolean>(false);

  // Companion selection
  const companion = user.studyCompanion?.toLowerCase() === 'aria' ? 'aria' : 'rohan';

  // Audio: Kar Har Maidaan Fateh plays ONLY when session is PAUSED
  const anthemAudioRef = useRef<HTMLAudioElement | null>(null);
  const [isSongPlaying, setIsSongPlaying] = useState<boolean>(false);

  const playAnthem = () => {
    try {
      if (anthemAudioRef.current) {
        anthemAudioRef.current.play().then(() => {
          setIsSongPlaying(true);
        }).catch(() => {
          setIsSongPlaying(false);
        });
      }
    } catch {
      // Audio autoplay policy fallback
    }
  };

  const pauseAnthem = () => {
    if (anthemAudioRef.current) {
      anthemAudioRef.current.pause();
      setIsSongPlaying(false);
    }
  };

  const stopAnthem = () => {
    if (anthemAudioRef.current) {
      anthemAudioRef.current.pause();
      anthemAudioRef.current.currentTime = 0;
      setIsSongPlaying(false);
    }
  };

  const toggleSongPlayback = () => {
    if (anthemAudioRef.current) {
      if (isSongPlaying) {
        anthemAudioRef.current.pause();
        setIsSongPlaying(false);
      } else {
        anthemAudioRef.current.play().then(() => {
          setIsSongPlaying(true);
        }).catch(() => {});
      }
    }
  };

  // Cleanup audio and interval on unmount
  useEffect(() => {
    return () => {
      stopAnthem();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Timer interval ref
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Wall-clock tracking refs for background resilience (lectures / tab switching)
  const sessionStartedAtMsRef = useRef<number>(0);
  const pausedAccumulatedSecsRef = useRef<number>(0);
  const lastPauseStartMsRef = useRef<number>(0);
  const initialDurationSecsRef = useRef<number>(50 * 60);

  // Timer Tick Effect (Precise 1-second real-time interval)
  useEffect(() => {
    if (isActive && !isPaused) {
      timerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
        setCurrentSegmentSeconds((prev) => prev + 1);

        if (mode === 'stopwatch') {
          setRemainingSeconds((prev) => prev + 1);
        } else {
          setRemainingSeconds((prev) => {
            if (prev <= 1) {
              if (timerRef.current) clearInterval(timerRef.current);
              handleTimerComplete();
              return 0;
            }
            return prev - 1;
          });
        }
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, isPaused, mode]);

  const effectiveSubject: Subject =
    subject === 'Other' && customSubject.trim()
      ? (customSubject.trim() as Subject)
      : subject;

  const elapsedWholeMins = Math.floor(elapsedSeconds / 60);
  useEffect(() => {
    if (isActive && !isPaused && onTimerStatusChange) {
      onTimerStatusChange(true, effectiveSubject, elapsedWholeMins);
    }
  }, [isActive, isPaused, elapsedWholeMins, effectiveSubject]);

  const handleStartTimer = () => {
    stopAnthem();
    lofiAudio.playCoinSound();
    let initialSecs = targetDurationMins * 60;
    if (isCustomDuration) {
      const parsed = parseInt(customMinutesInput, 10);
      initialSecs = (!isNaN(parsed) && parsed > 0 ? parsed : 45) * 60;
    } else if (mode === 'pomodoro') {
      const [workMins] = pomodoroCycle.split('/').map(Number);
      initialSecs = (workMins || 50) * 60;
    } else if (mode === 'stopwatch') {
      initialSecs = 0;
    }
    sessionStartedAtMsRef.current = Date.now();
    pausedAccumulatedSecsRef.current = 0;
    lastPauseStartMsRef.current = 0;
    initialDurationSecsRef.current = initialSecs;

    setRemainingSeconds(initialSecs);
    setElapsedSeconds(0);
    setCurrentSegmentSeconds(0);
    setCompletedSegments([]);
    setIsActive(true);
    setIsPaused(false);
    if (onTimerStatusChange) {
      onTimerStatusChange(true, effectiveSubject, 0);
    }
  };

  const handleTogglePause = () => {
    setIsPaused((prev) => {
      const nextPaused = !prev;
      pauseAnthem();
      if (onTimerStatusChange) {
        onTimerStatusChange(!nextPaused, effectiveSubject, Math.floor(elapsedSeconds / 60));
      }
      return nextPaused;
    });
  };

  const handleEndSession = () => {
    stopAnthem();
    // User requested: "AND ALSO MAKE MY TIME ALSO GET ADD, AS I STUDY AND END SESSION."
    // Always add session time: if elapsedSeconds is under 60, counts at least 1 min, else Math.round(elapsedSeconds / 60)
    handleTimerComplete();
  };

  const handleTimerComplete = () => {
    stopAnthem();
    lofiAudio.playCompleteBell();
    confetti({ particleCount: 75, spread: 70, origin: { y: 0.6 } });

    // Combine all segments
    const allSegments: StudySegment[] = [
      ...completedSegments,
      ...(currentSegmentSeconds > 0
        ? [{ subject: effectiveSubject, studyType, seconds: currentSegmentSeconds }]
        : []),
    ];

    if (allSegments.length <= 1) {
      const durationMins = Math.max(1, Math.round(elapsedSeconds / 60));
      onSaveSession({
        subject: effectiveSubject,
        studyType,
        durationMinutes: durationMins,
        durationSeconds: Math.max(60, elapsedSeconds),
      });
    } else {
      // Save each segment proportionally
      allSegments.forEach((seg) => {
        const segMins = Math.max(1, Math.round(seg.seconds / 60));
        onSaveSession({
          subject: seg.subject,
          studyType: seg.studyType,
          durationMinutes: segMins,
          durationSeconds: Math.max(60, seg.seconds),
        });
      });
    }

    setIsActive(false);
    setIsPaused(false);
    setElapsedSeconds(0);
    setCurrentSegmentSeconds(0);
    setCompletedSegments([]);
    if (onTimerStatusChange) {
      onTimerStatusChange(false);
    }
  };

  const openSwitchModal = () => {
    setSwitchTargetSubject(subject);
    setSwitchTargetCustomSubject(customSubject);
    setSwitchTargetStudyType(studyType);
    setShowSwitchModal(true);
  };

  const handleConfirmSwitch = () => {
    const newEffectiveSubject =
      switchTargetSubject === 'Other' && switchTargetCustomSubject.trim()
        ? (switchTargetCustomSubject.trim() as Subject)
        : switchTargetSubject;

    // Archive current segment if time spent
    if (currentSegmentSeconds > 0) {
      setCompletedSegments((prev) => [
        ...prev,
        {
          subject: effectiveSubject,
          studyType,
          seconds: currentSegmentSeconds,
        },
      ]);
    }

    setSubject(switchTargetSubject);
    setCustomSubject(switchTargetCustomSubject);
    setStudyType(switchTargetStudyType);
    setCurrentSegmentSeconds(0);
    setShowSwitchModal(false);

    lofiAudio.playCoinSound();
    if (onTimerStatusChange) {
      onTimerStatusChange(!isPaused, newEffectiveSubject, Math.floor(elapsedSeconds / 60));
    }

    // Show toast
    setToastMessage(`${newEffectiveSubject} • ${switchTargetStudyType}`);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  const formatSegmentTime = (secs: number) => {
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${m} : ${s}`;
  };

  const getStudyTypeIcon = (type: StudyType, size: number = 13) => {
    switch (type) {
      case 'Lectures':
        return <MonitorPlay size={size} className="lucide lucide-monitor-play" aria-hidden="true" />;
      case 'Solving':
        return <PenTool size={size} className="lucide lucide-pen-tool" aria-hidden="true" />;
      case 'Self Study':
      default:
        return <BookOpen size={size} className="lucide lucide-book-open" aria-hidden="true" />;
    }
  };

  const timerFormatted = formatTimerDisplay(remainingSeconds);
  const completedTargetsCount = dailyTargets.filter((t) => t.completed).length;

  return (
    <div className="timer-page">
      {/* Background Animated GIFs */}
      <div className="timer-background-container">
        <img
          alt={`${companion} studying`}
          className={`timer-background-img ${isActive && !isPaused ? 'active' : 'hidden'}`}
          src={`/animations/${companion}/study.gif`}
        />
        <img
          alt={`${companion} resting`}
          className={`timer-background-img ${!isActive || isPaused ? 'active' : 'hidden'}`}
          src={`/animations/${companion}/rest.gif`}
        />
      </div>

      {/* Dim Overlay */}
      <div className="timer-overlay"></div>

      {/* Timer Header: Exit Button on Top Left, Today's Targets Pill on Right */}
      <div className="timer-header">
        {!isActive && (
          <button
            type="button"
            className="back-btn"
            title="Go back"
            onClick={() => {
              stopAnthem();
              onBack();
            }}
          >
            <ChevronLeft size={24} className="lucide lucide-chevron-left" aria-hidden="true" />
          </button>
        )}

        <div className="flex items-center gap-2 flex-wrap justify-end">
          <button
            type="button"
            onClick={() => setShowLeaderboardModal(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-bold transition-all shadow-lg shadow-cyan-950/20 cursor-pointer"
            title="View Live Leaderboard while studying"
          >
            <Trophy size={14} />
            <span>Leaderboard</span>
          </button>

          <button
            type="button"
            className="header-targets-pill"
            title="View or Edit Today's Targets"
            onClick={() => setShowTargetsModal(true)}
          >
            <Target size={15} className="lucide lucide-target htp-icon" aria-hidden="true" />
            <span className="htp-title">Today&apos;s Targets:</span>
            <span className="htp-badge">{dailyTargets.length} Set</span>
          </button>
        </div>
      </div>

      {/* Toast Notification on topic switch */}
      {toastMessage && (
        <div className="switch-toast-notification">
          <Check size={15} style={{ color: '#06b6d4' }} />
          <span>Switched to {toastMessage}!</span>
        </div>
      )}

      {/* Content Area */}
      {!isActive ? (
        /* SETUP MODE */
        <div className="timer-content is-setup-mode">
          <div className="setup-container">
            <h2 className="setup-title">Ready to focus?</h2>

            {/* Mode Tabs */}
            <div className="timer-mode-tabs">
              <button
                type="button"
                className={`timer-mode-tab ${mode === 'target' ? 'active' : ''}`}
                onClick={() => setMode('target')}
              >
                <Target size={14} />
                <span>Target Timer</span>
              </button>
              <button
                type="button"
                className={`timer-mode-tab ${mode === 'pomodoro' ? 'active' : ''}`}
                onClick={() => setMode('pomodoro')}
              >
                <Hourglass size={14} />
                <span>Pomodoro</span>
              </button>
              <button
                type="button"
                className={`timer-mode-tab ${mode === 'stopwatch' ? 'active' : ''}`}
                onClick={() => setMode('stopwatch')}
              >
                <Timer size={14} />
                <span>Stopwatch</span>
              </button>
            </div>

            {/* Choose Duration */}
            {mode !== 'stopwatch' && (
              <div className="setup-group">
                <label>{mode === 'pomodoro' ? 'Choose Pomodoro Cycle' : 'Choose duration'}</label>
                {mode === 'target' ? (
                  <>
                    <div className="options-row">
                      <button
                        type="button"
                        className={`option-btn ${targetDurationMins === 25 && !isCustomDuration ? 'active' : ''}`}
                        onClick={() => {
                          setTargetDurationMins(25);
                          setIsCustomDuration(false);
                        }}
                      >
                        25m
                      </button>
                      <button
                        type="button"
                        className={`option-btn ${targetDurationMins === 50 && !isCustomDuration ? 'active' : ''}`}
                        onClick={() => {
                          setTargetDurationMins(50);
                          setIsCustomDuration(false);
                        }}
                      >
                        50m
                      </button>
                      <button
                        type="button"
                        className={`option-btn ${targetDurationMins === 90 && !isCustomDuration ? 'active' : ''}`}
                        onClick={() => {
                          setTargetDurationMins(90);
                          setIsCustomDuration(false);
                        }}
                      >
                        90m
                      </button>
                      <button
                        type="button"
                        className={`option-btn ${isCustomDuration ? 'active' : ''}`}
                        onClick={() => {
                          setIsCustomDuration(true);
                          const parsed = parseInt(customMinutesInput, 10);
                          if (!isNaN(parsed) && parsed > 0) {
                            setTargetDurationMins(parsed);
                          }
                        }}
                      >
                        Custom
                      </button>
                    </div>

                    {/* Inline Custom Input when Custom is selected */}
                    {isCustomDuration && (
                      <div className="custom-input-wrap">
                        <Clock size={16} className="input-icon" />
                        <input
                          className="custom-input-box"
                          placeholder="Enter minutes (e.g. 45)"
                          min="5"
                          max="720"
                          type="number"
                          value={customMinutesInput}
                          onChange={(e) => {
                            const val = e.target.value;
                            setCustomMinutesInput(val);
                            const parsed = parseInt(val, 10);
                            if (!isNaN(parsed) && parsed > 0) {
                              setTargetDurationMins(parsed);
                            }
                          }}
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <div className="options-row">
                    <button
                      type="button"
                      className={`option-btn ${pomodoroCycle === '25/5' ? 'active' : ''}`}
                      onClick={() => setPomodoroCycle('25/5')}
                    >
                      25 / 5m
                    </button>
                    <button
                      type="button"
                      className={`option-btn ${pomodoroCycle === '50/10' ? 'active' : ''}`}
                      onClick={() => setPomodoroCycle('50/10')}
                    >
                      50 / 10m
                    </button>
                    <button
                      type="button"
                      className={`option-btn ${pomodoroCycle === '90/15' ? 'active' : ''}`}
                      onClick={() => setPomodoroCycle('90/15')}
                    >
                      90 / 15m
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Choose Subject */}
            <div className="setup-group">
              <label>Choose subject</label>
              <div className="options-row">
                {(['Physics', 'Mathematics', 'Chemistry', 'Other'] as Subject[]).map((subj) => (
                  <button
                    key={subj}
                    type="button"
                    className={`option-btn ${subject === subj ? 'active' : ''}`}
                    onClick={() => setSubject(subj)}
                  >
                    {subj}
                  </button>
                ))}
              </div>

              {/* Inline Custom Subject input when Other is selected */}
              {subject === 'Other' && (
                <div className="custom-input-wrap">
                  <PenLine size={16} className="input-icon" />
                  <input
                    className="custom-input-box"
                    placeholder="Type custom subject (e.g. Biology, English)..."
                    maxLength={30}
                    type="text"
                    value={customSubject}
                    onChange={(e) => setCustomSubject(e.target.value)}
                  />
                </div>
              )}
            </div>

            {/* Study Type */}
            <div className="setup-group">
              <label>Study Type</label>
              <div className="options-row study-type-row">
                <button
                  type="button"
                  className={`option-btn ${studyType === 'Lectures' ? 'active' : ''}`}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                  onClick={() => setStudyType('Lectures')}
                >
                  <MonitorPlay size={14} className="lucide lucide-monitor-play" aria-hidden="true" />
                  <span>Lectures</span>
                </button>
                <button
                  type="button"
                  className={`option-btn ${studyType === 'Self Study' ? 'active' : ''}`}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                  onClick={() => setStudyType('Self Study')}
                >
                  <BookOpen size={14} className="lucide lucide-book-open" aria-hidden="true" />
                  <span>Self Study</span>
                </button>
                <button
                  type="button"
                  className={`option-btn ${studyType === 'Solving' ? 'active' : ''}`}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                  onClick={() => setStudyType('Solving')}
                >
                  <PenTool size={14} className="lucide lucide-pen-tool" aria-hidden="true" />
                  <span>Solving</span>
                </button>
              </div>
            </div>

            {/* Minimum time warning */}
            <div
              className="minimum-time-warning"
              style={{
                textAlign: 'center',
                fontSize: '13px',
                color: 'var(--color-text-muted)',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <TriangleAlert size={14} style={{ color: 'var(--color-accent-gold)' }} />
              <span>Sessions under 1 minute will not be saved.</span>
            </div>

            {/* START STUDYING button */}
            <button
              type="button"
              className="start-study-btn"
              onClick={handleStartTimer}
            >
              <Sparkles size={18} />
              <span>START STUDYING</span>
            </button>

            {/* Manual time triggers */}
            <button
              type="button"
              className="manual-time-trigger"
              onClick={() => setShowAddMissingModal(true)}
            >
              Time missing? Add it manually
            </button>
            <button
              type="button"
              className="manual-time-trigger"
              style={{ marginTop: '8px', color: 'rgb(239, 68, 68)' }}
              onClick={() => setShowRemoveTimeModal(true)}
            >
              Left timer on? Remove time
            </button>
          </div>
        </div>
      ) : (
        /* ACTIVE TIMER MODE - Exact 1:1 match with user snippet */
        <div className="timer-content is-active-mode">
          <div className={`active-timer-container ${!isPaused ? 'is-studying' : ''}`}>
            <div className="timer-display">
              <div className="timer-digits">
                {timerFormatted.hours
                  ? `${timerFormatted.hours} : ${timerFormatted.minutes} : ${timerFormatted.seconds}`
                  : `${timerFormatted.minutes} : ${timerFormatted.seconds}`}
              </div>

              <div className="active-subject-badge-wrap">
                <button
                  type="button"
                  className="active-subject-badge"
                  title="Click to switch subject or study type on the fly"
                  onClick={openSwitchModal}
                >
                  <span className="asb-subject-name">{effectiveSubject}</span>
                  <span className="asb-dot">•</span>
                  <span className="asb-type-badge">
                    {getStudyTypeIcon(studyType, 13)}
                    <span>{studyType}</span>
                  </span>
                  <span className="asb-change-pill">
                    <ArrowRightLeft size={11} className="lucide lucide-arrow-right-left" aria-hidden="true" />
                    <span>Switch</span>
                  </span>
                </button>
              </div>

              <div className="timer-status">
                <span className={`status-dot ${!isPaused ? 'studying' : 'resting'}`}></span>
                <span>{!isPaused ? 'STUDYING' : 'PAUSED'}</span>
              </div>
            </div>

            <div className="timer-controls-area">
              <div className="timer-controls">
                <button
                  type="button"
                  className="control-btn toggle-btn"
                  onClick={handleTogglePause}
                >
                  {isPaused ? (
                    <>
                      <Play size={17} fill="currentColor" stroke="currentColor" strokeWidth={2} className="lucide lucide-play" aria-hidden="true" />
                      <span>RESUME</span>
                    </>
                  ) : (
                    <>
                      <Pause size={17} fill="currentColor" stroke="currentColor" strokeWidth={2} className="lucide lucide-pause" aria-hidden="true" />
                      <span>PAUSE</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="control-btn end-btn"
                  onClick={handleEndSession}
                >
                  <Square size={17} fill="currentColor" stroke="currentColor" strokeWidth={2} className="lucide lucide-square" aria-hidden="true" />
                  <span>END SESSION</span>
                </button>
              </div>
              <audio
                ref={anthemAudioRef}
                src="/songs/kar_har_maidan_fateh.mp3"
                onPlay={() => setIsSongPlaying(true)}
                onPause={() => setIsSongPlaying(false)}
                onEnded={() => setIsSongPlaying(false)}
                style={{ display: 'none' }}
                loop
              />
            </div>
          </div>

          {/* Motivational Song Cylinder Popup from Top when Paused */}
          {isPaused && (
            <div className="custom-music-player">
              <div className="cmp-info">
                <span className="cmp-title">
                  <Music size={14} className="cmp-icon" aria-hidden="true" />
                  <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    Kar Har Maidan Fateh
                  </span>
                </span>
                <span className="cmp-subtitle">Motivational Song</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  className="cmp-play-btn"
                  onClick={toggleSongPlayback}
                  title={isSongPlaying ? 'Pause motivational song' : 'Play motivational song'}
                  aria-label={isSongPlaying ? 'Pause motivational song' : 'Play motivational song'}
                >
                  {isSongPlaying ? (
                    <Pause size={16} fill="currentColor" />
                  ) : (
                    <Play size={16} fill="currentColor" style={{ marginLeft: '2px' }} />
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL: Switch Topic Mid-Session - Exact 1:1 match with user snippet */}
      {showSwitchModal && (
        <div
          className="manual-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSwitchModal(false);
          }}
        >
          <div className="manual-modal-content card switch-modal-card">
            <div className="switch-modal-header">
              <div className="switch-modal-icon-badge">
                <ArrowRightLeft size={20} className="lucide lucide-arrow-right-left" aria-hidden="true" />
              </div>
              <div style={{ flex: '1 1 0%' }}>
                <h3>Switch Topic Mid-Session</h3>
                <p className="manual-desc" style={{ textAlign: 'left', marginTop: '3px', marginBottom: '0px' }}>
                  Timer continues without resetting. Current topic time is safely saved!
                </p>
              </div>
            </div>

            <div className="switch-current-banner">
              <div className="scb-label">Currently Tracking</div>
              <div className="scb-val">
                <span className="scb-name">{effectiveSubject}</span>
                <span className="scb-dot">•</span>
                <span className="scb-type">{studyType}</span>
                <span className="scb-time">{formatSegmentTime(currentSegmentSeconds)} so far</span>
              </div>
            </div>

            {/* List of previously completed segments if any */}
            {completedSegments.length > 0 && (
              <div className="switch-segments-summary">
                <div className="sss-title">Tracked Segments This Session</div>
                <div className="sss-list">
                  {completedSegments.map((seg, idx) => (
                    <div key={idx} className="sss-item">
                      <span className="sss-name">
                        {seg.subject} <small>• {seg.studyType}</small>
                      </span>
                      <span className="sss-time">{formatSegmentTime(seg.seconds)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="manual-field">
              <label>Choose New Subject</label>
              <div className="options-row" style={{ marginTop: '4px' }}>
                {(['Physics', 'Mathematics', 'Chemistry', 'Other'] as Subject[]).map((subj) => (
                  <button
                    key={subj}
                    type="button"
                    className={`option-btn ${switchTargetSubject === subj ? 'active' : ''}`}
                    onClick={() => setSwitchTargetSubject(subj)}
                  >
                    {subj}
                  </button>
                ))}
              </div>

              {switchTargetSubject === 'Other' && (
                <div className="custom-input-wrap" style={{ marginTop: '8px' }}>
                  <PenLine size={16} className="input-icon" />
                  <input
                    className="custom-input-box"
                    placeholder="Type custom subject (e.g. Biology, English)..."
                    maxLength={30}
                    type="text"
                    value={switchTargetCustomSubject}
                    onChange={(e) => setSwitchTargetCustomSubject(e.target.value)}
                  />
                </div>
              )}
            </div>

            <div className="manual-field">
              <label>Choose New Study Type</label>
              <div className="options-row study-type-row" style={{ marginTop: '4px' }}>
                <button
                  type="button"
                  className={`option-btn ${switchTargetStudyType === 'Lectures' ? 'active' : ''}`}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                  onClick={() => setSwitchTargetStudyType('Lectures')}
                >
                  <MonitorPlay size={14} className="lucide lucide-monitor-play" aria-hidden="true" />
                  Lectures
                </button>
                <button
                  type="button"
                  className={`option-btn ${switchTargetStudyType === 'Self Study' ? 'active' : ''}`}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                  onClick={() => setSwitchTargetStudyType('Self Study')}
                >
                  <BookOpen size={14} className="lucide lucide-book-open" aria-hidden="true" />
                  Self Study
                </button>
                <button
                  type="button"
                  className={`option-btn ${switchTargetStudyType === 'Solving' ? 'active' : ''}`}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                  onClick={() => setSwitchTargetStudyType('Solving')}
                >
                  <PenTool size={14} className="lucide lucide-pen-tool" aria-hidden="true" />
                  Solving
                </button>
              </div>
            </div>

            <div className="manual-actions" style={{ marginTop: '8px' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowSwitchModal(false)}
              >
                Keep Current
              </button>
              <button
                type="button"
                className="btn-primary switch-confirm-btn"
                onClick={handleConfirmSwitch}
              >
                <Check size={16} className="lucide lucide-check" aria-hidden="true" />
                <span>Switch &amp; Continue</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: Add Missing Time Manually (.manual-modal-overlay) */}
      {showAddMissingModal && (
        <div
          className="manual-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddMissingModal(false);
          }}
        >
          <div className="manual-modal-content card">
            <h3>Time missing? Add it manually</h3>
            <p className="manual-desc">Strict honesty check: manually recover unrecorded study time.</p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (missingMinutes > 0 && oathAccepted) {
                  onAddManualTime(missingMinutes, missingReason);
                  setShowAddMissingModal(false);
                  setOathAccepted(false);
                }
              }}
            >
              <div className="manual-field">
                <label>Study Duration (Minutes)</label>
                <div className="manual-input-wrap custom-input-wrap">
                  <Clock size={16} className="input-icon" />
                  <input
                    className="custom-input-box"
                    type="number"
                    min="5"
                    max="720"
                    value={missingMinutes}
                    onChange={(e) => setMissingMinutes(Number(e.target.value))}
                    required
                  />
                </div>
              </div>

              <div className="manual-field" style={{ marginTop: '12px' }}>
                <label>Reason</label>
                <select
                  className="manual-select"
                  value={missingReason}
                  onChange={(e) => setMissingReason(e.target.value)}
                >
                  <option value="Timer Error / Didn't count">Timer Error / Didn&apos;t count</option>
                  <option value="Studied on tablet / offline book">Studied on tablet / offline book</option>
                  <option value="Attended Coaching Lecture">Attended Coaching Lecture</option>
                  <option value="Forgot to start timer">Forgot to start timer</option>
                </select>
              </div>

              <div className="oath-box">
                <label className="oath-label">
                  <input
                    type="checkbox"
                    className="oath-checkbox"
                    checked={oathAccepted}
                    onChange={(e) => setOathAccepted(e.target.checked)}
                    required
                  />
                  <span className="oath-text">
                    <strong>The Oath: </strong>Main apne career aur apne bhavishya ki kasam khata hu ki main koi jutha time add nahi kar raha, aur ye time maine genuinely bina distraction ke padhai me lagaya hai.
                  </span>
                </label>
              </div>

              <div className="manual-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowAddMissingModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={!oathAccepted || missingMinutes <= 0}
                >
                  Add Time
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Left timer on? Remove time (.manual-modal-overlay) */}
      {showRemoveTimeModal && (
        <div
          className="manual-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowRemoveTimeModal(false);
          }}
        >
          <div className="manual-modal-content card">
            <h3>Left timer on? Remove time</h3>
            <p className="manual-desc">Deduct time if you left the timer running unintentionally.</p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (removeMinutes > 0 && promiseAccepted) {
                  onRemoveAccidentalTime(removeMinutes, removeReason);
                  setShowRemoveTimeModal(false);
                  setPromiseAccepted(false);
                }
              }}
            >
              <div className="manual-field">
                <label>Minutes to Deduct</label>
                <div className="manual-input-wrap custom-input-wrap">
                  <Clock size={16} className="input-icon" />
                  <input
                    className="custom-input-box"
                    type="number"
                    min="1"
                    max="720"
                    value={removeMinutes}
                    onChange={(e) => setRemoveMinutes(Number(e.target.value))}
                    required
                  />
                </div>
              </div>

              <div className="manual-field" style={{ marginTop: '12px' }}>
                <label>Reason</label>
                <select
                  className="manual-select"
                  value={removeReason}
                  onChange={(e) => setRemoveReason(e.target.value)}
                >
                  <option value="Left timer on by mistake">Left timer on by mistake</option>
                  <option value="Fell asleep while studying">Fell asleep while studying</option>
                  <option value="Went away from desk">Went away from desk</option>
                </select>
              </div>

              <div className="oath-box">
                <label className="oath-label">
                  <input
                    type="checkbox"
                    className="oath-checkbox"
                    checked={promiseAccepted}
                    onChange={(e) => setPromiseAccepted(e.target.checked)}
                    required
                  />
                  <span className="oath-text">
                    <strong>The Promise: </strong>I am removing time because I was genuinely not studying and accidentally inflated my stats. I want my leaderboard to be fair and accurate.
                  </span>
                </label>
              </div>

              <div className="manual-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowRemoveTimeModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  style={{ background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)' }}
                  disabled={!promiseAccepted || removeMinutes <= 0}
                >
                  Remove Time
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Daily Study Targets Modal (.dtm-overlay) */}
      {showTargetsModal && (
        <div
          className="dtm-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowTargetsModal(false);
          }}
        >
          <div className="dtm-modal card">
            {/* Header */}
            <div className="dtm-header">
              <div className="dtm-header-left">
                <div className={`dtm-icon-badge ${dailyTargets.length >= 1 ? 'unlocked' : 'locked'}`}>
                  <Target size={18} />
                </div>
                <div className="dtm-title-row">
                  <h3 className="dtm-title">Daily Study Targets</h3>
                  <span className={`dtm-counter-pill ${dailyTargets.length >= 1 ? 'unlocked' : 'locked'}`}>
                    {completedTargetsCount}/{dailyTargets.length} Done
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="dtm-close-btn"
                onClick={() => setShowTargetsModal(false)}
                title="Close"
              >
                <X size={16} />
              </button>
            </div>

            {/* Slim Progress Bar */}
            <div className="dtm-slim-progress">
              <div
                className={`dtm-slim-progress-fill ${
                  completedTargetsCount === dailyTargets.length && dailyTargets.length > 0 ? 'complete' : ''
                }`}
                style={{
                  width: `${dailyTargets.length > 0 ? (completedTargetsCount / dailyTargets.length) * 100 : 0}%`,
                }}
              />
            </div>

            {/* Input Section */}
            <form
              className="dtm-input-section"
              onSubmit={(e) => {
                e.preventDefault();
                if (!modalNewTargetText.trim()) return;
                if (dailyTargets.length >= 10) return;
                lofiAudio.playCoinSound();
                onAddTarget(modalNewTargetText.trim());
                setModalNewTargetText('');
              }}
            >
              <div className="dtm-input-row">
                <input
                  type="text"
                  className="dtm-text-input"
                  placeholder="Add a target (e.g. 30 Physics MCQs, Redox revision)..."
                  value={modalNewTargetText}
                  onChange={(e) => setModalNewTargetText(e.target.value)}
                  maxLength={100}
                />
                <button
                  type="submit"
                  className="dtm-add-btn"
                  disabled={!modalNewTargetText.trim() || dailyTargets.length >= 10}
                >
                  <Plus size={16} />
                  <span>Add</span>
                </button>
              </div>
            </form>

            {/* List Section */}
            <div className="dtm-list-section">
              <div className="dtm-list-header">
                <span>TODAY&apos;S GOALS ({dailyTargets.length}/10)</span>
                <span className={dailyTargets.length >= 1 ? 'dtm-hint-ready' : 'dtm-hint-needed'}>
                  {dailyTargets.length >= 1 ? '✓ Targets active' : 'Set at least 1 target'}
                </span>
              </div>

              {dailyTargets.length === 0 ? (
                <div className="dtm-empty-state">
                  <Target size={32} className="dtm-empty-icon" />
                  <p>No study targets added yet</p>
                  <span>Add 1 to 10 targets to track your focus session progress!</span>
                </div>
              ) : (
                <div className="dtm-targets-list">
                  {dailyTargets.map((t, idx) => (
                    <div key={t.id} className={`dtm-item ${t.completed ? 'completed' : ''}`}>
                      <div
                        className="dtm-item-left"
                        onClick={() => {
                          lofiAudio.playCoinSound();
                          if (!t.completed) {
                            confetti({ particleCount: 30, spread: 45, origin: { y: 0.6 } });
                          }
                          onToggleTarget(t.id);
                        }}
                      >
                        <div className={`dtm-item-checkbox ${t.completed ? 'checked' : ''}`}>
                          {t.completed && <Check size={12} strokeWidth={3} />}
                        </div>
                        <span className="dtm-item-index">#{idx + 1}</span>
                        <span className="dtm-item-text">{t.text}</span>
                      </div>
                      <div className="dtm-item-right">
                        {onDeleteTarget && (
                          <button
                            type="button"
                            className="dtm-item-del"
                            title="Delete target"
                            onClick={() => onDeleteTarget(t.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="dtm-footer" style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ flex: 1, padding: '0.75rem 1rem', borderRadius: '11px', fontSize: '0.9rem', fontWeight: 600 }}
                onClick={() => setShowTargetsModal(false)}
              >
                Save &amp; Close
              </button>
              <button
                type="button"
                className="dtm-action-btn unlocked"
                style={{ flex: 1.3 }}
                onClick={() => {
                  setShowTargetsModal(false);
                  handleStartTimer();
                }}
              >
                <span>Start Studying →</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Sessions Under 1 Minute Alert */}
      {showUnderOneMinAlert && (
        <div
          className="manual-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowUnderOneMinAlert(false);
          }}
        >
          <div className="manual-modal-content card" style={{ maxWidth: '400px' }}>
            <div style={{ textAlign: 'center', marginBottom: '8px' }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  background: 'rgba(239, 68, 68, 0.15)',
                  color: '#ef4444',
                  marginBottom: '12px',
                }}
              >
                <TriangleAlert size={26} />
              </div>
              <h3 style={{ fontSize: '1.25rem' }}>Session Too Short</h3>
              <p className="manual-desc" style={{ marginTop: '6px' }}>
                Sessions under 1 minute are not saved to maintain focus integrity.
              </p>
            </div>
            <div className="manual-actions" style={{ marginTop: '0.5rem' }}>
              <button
                type="button"
                onClick={() => setShowUnderOneMinAlert(false)}
                className="btn-primary"
                style={{ width: '100%' }}
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Live Timer Leaderboard Modal */}
      {showLeaderboardModal && (
        <TimerLeaderboardModal
          members={members}
          currentUserId={user.id}
          currentUserName={user.name}
          leaderboardDisabled={leaderboardDisabled}
          onOpenMemberProfile={onOpenMemberProfile}
          onClose={() => setShowLeaderboardModal(false)}
        />
      )}
    </div>
  );
}
