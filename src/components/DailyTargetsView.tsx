import { useState } from 'react';
import {
  SquareCheckBig,
  BrainCircuit,
  Target,
  Plus,
  Trash2,
  CircleCheckBig,
  Clock,
} from 'lucide-react';
import { DailyTarget, SpacedRepetitionItem, SyllabusChapter } from '../types/index.ts';
import { lofiAudio } from '../utils/audio.ts';
import confetti from 'canvas-confetti';

interface DailyTargetsViewProps {
  targets: DailyTarget[];
  chapters?: SyllabusChapter[];
  onToggleTarget: (id: string) => void;
  onAddTarget: (text: string) => void;
  onDeleteTarget: (id: string) => void;
  onStartTimer: () => void;
}

export default function DailyTargetsView({
  targets,
  chapters = [],
  onToggleTarget,
  onAddTarget,
  onDeleteTarget,
  onStartTimer,
}: DailyTargetsViewProps) {
  const [activeTab, setActiveTab] = useState<'targets' | 'spaced'>('targets');
  const [newTargetText, setNewTargetText] = useState('');
  const [targetNotice, setTargetNotice] = useState<string | null>(null);
  void chapters;

  // Spaced Repetition items
  const [spacedItems, setSpacedItems] = useState<SpacedRepetitionItem[]>([]);

  const [newTopicText, setNewTopicText] = useState('');
  const [newTopicSubject, setNewTopicSubject] = useState('');

  const completedCount = targets.filter((t) => t.completed).length;
  const progressPct = targets.length > 0 ? Math.round((completedCount / targets.length) * 100) : 0;

  const showNotice = (msg: string) => {
    setTargetNotice(msg);
    setTimeout(() => setTargetNotice(null), 3500);
  };

  const handleAddTargetSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newTargetText.trim()) return;
    if (targets.length >= 10) {
      showNotice('Maximum 10 targets allowed per day.');
      return;
    }
    lofiAudio.playCoinSound();
    onAddTarget(newTargetText.trim());
    setNewTargetText('');
  };

  const handleToggle = (id: string) => {
    lofiAudio.playCoinSound();
    confetti({ particleCount: 35, spread: 50, origin: { y: 0.7 } });
    onToggleTarget(id);
  };

  const handleAddSpacedTopic = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newTopicText.trim()) return;
    lofiAudio.playCoinSound();

    const newItem: SpacedRepetitionItem = {
      id: `sp-${Date.now()}`,
      topic: newTopicText.trim(),
      subject: newTopicSubject.trim() || 'General',
      addedDate: 'Today',
      nextReviewDate: 'In 3 days',
      intervalDays: 3,
      reviewedCount: 0,
    };

    setSpacedItems([...spacedItems, newItem]);
    setNewTopicText('');
    setNewTopicSubject('');
  };

  return (
    <div className="planner-container">
      {/* Planner Tabs */}
      <div className="planner-tabs">
        <button
          type="button"
          className={`planner-tab ${activeTab === 'targets' ? 'active' : ''}`}
          onClick={() => setActiveTab('targets')}
        >
          <SquareCheckBig size={18} />
          <span>Daily Targets</span>
        </button>
        <button
          type="button"
          className={`planner-tab ${activeTab === 'spaced' ? 'active' : ''}`}
          onClick={() => setActiveTab('spaced')}
        >
          <BrainCircuit size={18} />
          <span>Revision Zone</span>
        </button>
      </div>

      {/* Daily Targets Tab Content */}
      <div style={{ display: activeTab === 'targets' ? 'block' : 'none' }}>
        <div className="targets-page">
          <div className="targets-hero">
            <div className="targets-hero-icon">
              <SquareCheckBig size={36} stroke="#3b82f6" />
            </div>
            <div className="targets-hero-text">
              <h1 className="targets-title">Daily Targets</h1>
              <p className="targets-subtitle">Plan your day effectively. Maximum 10 targets allowed per day.</p>
            </div>
          </div>

          {targetNotice && (
            <div
              style={{
                background: 'rgba(6, 182, 212, 0.14)',
                border: '1px solid rgba(6, 182, 212, 0.4)',
                borderRadius: '12px',
                padding: '0.65rem 1rem',
                marginBottom: '0.85rem',
                color: '#67e8f9',
                fontSize: '0.82rem',
                fontWeight: 600,
              }}
            >
              {targetNotice}
            </div>
          )}

          <div
            style={{
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              borderRadius: '14px',
              padding: '0.85rem 1.15rem',
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.75rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <Target size={18} color="#10b981" />
              <span style={{ fontSize: '0.85rem', color: 'rgb(52, 211, 153)', fontWeight: 600 }}>
                Timer Ready! ({targets.length}/10 targets set today)
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={onStartTimer}
                className="add-target-btn"
                style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}
              >
                Start Studying →
              </button>
            </div>
          </div>

          <div className="targets-progress-card">
            <div className="tp-header">
              <span>Today&apos;s Progress</span>
              <span>{completedCount} / {targets.length} Completed</span>
            </div>
            <div className="tp-bar-bg">
              <div className="tp-bar-fill" style={{ width: `${progressPct}%` }}></div>
            </div>
          </div>

          <form className="add-target-form" onSubmit={handleAddTargetSubmit}>
            <div className="atf-inputs">
              <input
                placeholder="What do you want to accomplish?"
                maxLength={100}
                required
                className="atf-main-input"
                type="text"
                value={newTargetText}
                onChange={(e) => setNewTargetText(e.target.value)}
              />
              <div className="atf-sub-row">
                <button type="submit" className="add-target-btn" disabled={!newTargetText.trim()}>
                  <Plus size={20} /> Add
                </button>
              </div>
            </div>
          </form>

          <div className="targets-list">
            {targets.length === 0 ? (
              <div className="empty-state" style={{ marginTop: '1rem' }}>
                <SquareCheckBig size={36} className="empty-icon" />
                <p>No daily targets set yet. Add your first study target above!</p>
              </div>
            ) : (
              targets.map((target) => (
                <div key={target.id} className={`target-item ${target.completed ? 'completed' : ''}`}>
                  <div
                    className="ti-left"
                    onClick={() => handleToggle(target.id)}
                  >
                    <div className={`ti-checkbox ${target.completed ? 'checked' : ''}`}>
                      {target.completed && <SquareCheckBig size={14} stroke="currentColor" />}
                    </div>
                    <span
                      className="ti-text"
                      style={
                        target.completed
                          ? { textDecoration: 'line-through', color: '#64748b' }
                          : { color: '#e2e8f0' }
                      }
                    >
                      {target.text}
                    </span>
                  </div>
                  <div className="ti-right">
                    <button
                      className="ti-delete"
                      title="Delete target"
                      type="button"
                      onClick={() => onDeleteTarget(target.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Revision Zone Tab Content */}
      <div style={{ display: activeTab === 'spaced' ? 'block' : 'none' }}>
        <div className="revision-page">
          <div className="rev-header">
            <div className="rev-title-group">
              <BrainCircuit size={32} className="rev-main-icon" />
              <div>
                <h1>Spaced Repetition</h1>
                <p>Master concepts using the Forgetting Curve.</p>
              </div>
            </div>
          </div>

          <div className="add-topic-card">
            <h3>Add New Topic</h3>
            <form className="add-topic-form" onSubmit={handleAddSpacedTopic}>
              <input
                placeholder="What did you study today? (e.g. Thermodynamics)"
                className="rev-input"
                required
                type="text"
                value={newTopicText}
                onChange={(e) => setNewTopicText(e.target.value)}
              />
              <input
                placeholder="Subject (Optional)"
                className="rev-input subject-input"
                type="text"
                value={newTopicSubject}
                onChange={(e) => setNewTopicSubject(e.target.value)}
              />
              <button type="submit" className="add-rev-btn" disabled={!newTopicText.trim()}>
                <Plus size={18} /> Add
              </button>
            </form>
          </div>

          <div className="rev-sections">
            <div className="rev-section">
              <div className="section-header">
                <h2 className="due-title">Due for Revision</h2>
                <span className="badge badge-red">0</span>
              </div>
              <div className="empty-state">
                <CircleCheckBig size={40} className="empty-icon" />
                <p>All caught up for today! Awesome job.</p>
              </div>
            </div>

            <div className="rev-section">
              <div className="section-header">
                <h2>Upcoming Revisions</h2>
                <span className="badge badge-blue">{spacedItems.length}</span>
              </div>
              {spacedItems.length === 0 ? (
                <div className="empty-state">
                  <Clock size={40} className="empty-icon" />
                  <p>No upcoming revisions scheduled yet.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {spacedItems.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        background: 'var(--color-surface)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 'var(--radius-md)',
                        padding: '1rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontWeight: 700, color: '#fff', fontSize: '0.9rem' }}>{item.topic}</span>
                        <span className="badge badge-blue" style={{ fontSize: '0.75rem' }}>{item.nextReviewDate}</span>
                      </div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                        {item.subject} • Interval {item.intervalDays}d
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
