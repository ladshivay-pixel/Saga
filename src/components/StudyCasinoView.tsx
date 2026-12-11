import { useState, useEffect } from 'react';
import {
  Dices,
  Coins,
  Zap,
  Clock,
  ShieldCheck,
  Shield,
  Trophy,
  X,
  Flame,
} from 'lucide-react';
import { CasinoWager, GroupMember, UserProfile } from '../types/index.ts';
import { formatDurationHoursMinutes } from '../utils/rules.ts';
import { lofiAudio } from '../utils/audio.ts';
import confetti from 'canvas-confetti';

interface StudyCasinoViewProps {
  user: UserProfile;
  members: GroupMember[];
  wagers: CasinoWager[];
  onCreateWager: (wager: Omit<CasinoWager, 'id' | 'createdAt'>) => void;
  initialOpponentId?: string | null;
  onOpenMemberProfile?: (member: GroupMember) => void;
}

export default function StudyCasinoView({
  user,
  members,
  wagers,
  onCreateWager,
  initialOpponentId,
  onOpenMemberProfile,
}: StudyCasinoViewProps) {
  const [activeTab, setActiveTab] = useState<'active' | 'challenges' | 'history'>('active');
  const [showWagerModal, setShowWagerModal] = useState(false);

  // Available opponents from group members excluding current user
  const availableOpponents = members.filter(
    (m) => !m.isCurrentUser && m.id !== user.id && m.id !== 'user-me'
  );
  const [selectedOpponentId, setSelectedOpponentId] = useState<string>(() => {
    if (initialOpponentId) return initialOpponentId;
    return availableOpponents[0]?.id || 'm-2';
  });

  // Respond when an opponent is challenged from their profile
  useEffect(() => {
    if (initialOpponentId) {
      setSelectedOpponentId(initialOpponentId);
      setShowWagerModal(true);
    }
  }, [initialOpponentId]);

  const [durationHours, setDurationHours] = useState<12 | 24>(24);
  const [stakedCoins, setStakedCoins] = useState<number>(50);
  const [wagerError, setWagerError] = useState<string | null>(null);

  const selectedOpponent =
    availableOpponents.find((m) => m.id === selectedOpponentId) || availableOpponents[0];

  const handlePlaceWager = () => {
    if (user.coins < stakedCoins) {
      setWagerError(
        'Not enough coins to stake this amount! Complete focus sessions to earn coins.'
      );
      return;
    }
    setWagerError(null);

    lofiAudio.playCoinSound();
    confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });

    onCreateWager({
      opponentId: selectedOpponent?.id || 'm-2',
      opponentName: selectedOpponent?.name || 'JEE Warrior',
      durationHours,
      stakedCoins,
      matchPot: stakedCoins * 2,
      status: 'active',
      userMinutes: 0,
      opponentMinutes: 0,
    });

    setShowWagerModal(false);
  };

  const activeWagers = wagers.filter((w) => w.status === 'active');
  const historyWagers = wagers.filter((w) => w.status === 'completed');

  return (
    <div className="study-casino-page">
      {/* Casino Header Bar */}
      <header className="casino-header-bar">
        <div className="chb-left">
          <div className="chb-title-row">
            <div className="chb-icon-badge">
              <Dices size={18} aria-hidden="true" />
            </div>
            <h1 className="chb-title">Study Casino</h1>
            <span className="chb-pill">1v1 Wagers</span>
          </div>
          <p className="chb-sub">
            Study to earn coins (🪙 1 coin per 5 mins) • Stake on 12h/24h focus showdowns with
            margin protection
          </p>
        </div>

        <div className="chb-right">
          <div className="chb-coin-badge" title="Your SagaBWX Coin Balance">
            <Coins size={16} className="chb-coin-icon" aria-hidden="true" />
            <span className="chb-coin-val">{user.coins}</span>
            <span className="chb-coin-unit">Coins</span>
          </div>

          <button
            type="button"
            className="chb-action-btn"
            onClick={() => setShowWagerModal(true)}
          >
            <Dices size={15} aria-hidden="true" />
            <span>Place Wager</span>
          </button>
        </div>
      </header>

      {/* Casino Navigation Tabs */}
      <div className="casino-tabs">
        <button
          type="button"
          className={`casino-tab ${activeTab === 'active' ? 'active' : ''}`}
          onClick={() => setActiveTab('active')}
        >
          <Zap size={16} aria-hidden="true" />
          <span>Active Wagers</span>
        </button>

        <button
          type="button"
          className={`casino-tab ${activeTab === 'challenges' ? 'active' : ''}`}
          onClick={() => setActiveTab('challenges')}
        >
          <Clock size={16} aria-hidden="true" />
          <span>Challenges</span>
        </button>

        <button
          type="button"
          className={`casino-tab ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <ShieldCheck size={16} aria-hidden="true" />
          <span>Match History</span>
        </button>
      </div>

      {/* Casino Main Content Section */}
      <div className="casino-content-section">
        {/* Tab 1: Active Wagers */}
        {activeTab === 'active' && (
          <div className="casino-grid">
            {activeWagers.length === 0 ? (
              <div className="casino-empty-state">
                <Dices
                  size={44}
                  aria-hidden="true"
                  style={{ opacity: 0.3, marginBottom: '0.75rem' }}
                />
                <h3>No Active Matches</h3>
                <p>
                  Challenge a student from your groups or accept a pending duel to start
                  staking!
                </p>
                <button
                  type="button"
                  className="casino-wager-trigger-btn small"
                  onClick={() => setShowWagerModal(true)}
                >
                  Create Challenge
                </button>
              </div>
            ) : (
              activeWagers.map((w) => (
                <div key={w.id} className="casino-match-card">
                  <div className="cmc-header">
                    <span
                      style={{
                        color: '#fbbf24',
                        background: 'rgba(245, 158, 11, 0.15)',
                        border: '1px solid rgba(245, 158, 11, 0.3)',
                        borderRadius: '6px',
                        padding: '2px 8px',
                        fontSize: '11px',
                        fontWeight: 700,
                      }}
                    >
                      ⚡ {w.durationHours}h Showdown
                    </span>
                    <span className="cmc-pot-badge">
                      <Coins size={12} aria-hidden="true" /> Pot: 🪙 {w.matchPot}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 0',
                      borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                      borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
                    }}
                  >
                    <div style={{ textAlign: 'left' }}>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: '#38bdf8' }}>
                        {user.name}
                      </span>
                      <p
                        style={{
                          fontSize: '14px',
                          fontWeight: 800,
                          color: '#fff',
                          fontFamily: 'monospace',
                          margin: '2px 0 0',
                        }}
                      >
                        {formatDurationHoursMinutes(w.userMinutes)}
                      </p>
                    </div>

                    <span style={{ fontSize: '12px', fontWeight: 900, color: '#f59e0b' }}>
                      VS
                    </span>

                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: '#cbd5e1' }}>
                        {w.opponentName}
                      </span>
                      <p
                        style={{
                          fontSize: '14px',
                          fontWeight: 800,
                          color: '#fff',
                          fontFamily: 'monospace',
                          margin: '2px 0 0',
                        }}
                      >
                        {formatDurationHoursMinutes(w.opponentMinutes)}
                      </p>
                    </div>
                  </div>

                  <div
                    style={{
                      fontSize: '11px',
                      color: '#94a3b8',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <Shield size={14} style={{ color: '#38bdf8' }} />
                    <span>Close match protection active (&lt; 15m margin returns 33%)</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 2: Pending Challenges */}
        {activeTab === 'challenges' && (
          <div className="casino-grid">
            <div className="casino-empty-state">
              <Clock
                size={44}
                aria-hidden="true"
                style={{ opacity: 0.3, marginBottom: '0.75rem' }}
              />
              <h3>No Pending Challenges</h3>
              <p>When other study warriors challenge you, they will appear here.</p>
              <button
                type="button"
                className="casino-wager-trigger-btn small"
                onClick={() => setShowWagerModal(true)}
              >
                Send Challenge
              </button>
            </div>
          </div>
        )}

        {/* Tab 3: Match History */}
        {activeTab === 'history' && (
          <div className="casino-grid">
            {historyWagers.length === 0 ? (
              <div className="casino-empty-state">
                <Trophy
                  size={44}
                  aria-hidden="true"
                  style={{ opacity: 0.3, marginBottom: '0.75rem' }}
                />
                <h3>No Completed Matches Yet</h3>
                <p>Complete 1v1 wagers to see your victory record and coins earned here!</p>
              </div>
            ) : (
              historyWagers.map((hw) => (
                <div key={hw.id} className="casino-match-card">
                  <div className="cmc-header">
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        color: '#34d399',
                        background: 'rgba(16, 185, 129, 0.15)',
                        border: '1px solid rgba(16, 185, 129, 0.3)',
                        borderRadius: '6px',
                        padding: '2px 8px',
                      }}
                    >
                      🏆 VICTORY
                    </span>
                    <span className="cmc-pot-badge">+🪙 {hw.result?.coinsEarned || hw.matchPot}</span>
                  </div>

                  <div style={{ fontSize: '13px', color: '#fff', fontWeight: 700 }}>
                    Won against {hw.opponentName}
                  </div>

                  <div
                    style={{
                      fontSize: '11px',
                      color: '#94a3b8',
                      fontFamily: 'monospace',
                    }}
                  >
                    {formatDurationHoursMinutes(hw.userMinutes)} vs{' '}
                    {formatDurationHoursMinutes(hw.opponentMinutes)} ({hw.createdAt})
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Place Study Wager Modal */}
      {showWagerModal && (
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
          onClick={() => setShowWagerModal(false)}
        >
          <div
            style={{
              background: '#0c1626',
              border: '1px solid rgba(245, 158, 11, 0.4)',
              borderRadius: '24px',
              maxWidth: '440px',
              width: '100%',
              padding: '1.75rem',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.8), 0 0 30px rgba(245, 158, 11, 0.2)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '1rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    padding: '8px',
                    borderRadius: '12px',
                    background: 'rgba(245, 158, 11, 0.15)',
                    border: '1px solid rgba(245, 158, 11, 0.3)',
                    color: '#fbbf24',
                  }}
                >
                  <Dices size={20} />
                </div>
                <div>
                  <h3 style={{ color: '#fff', fontSize: '15px', fontWeight: 800, margin: 0 }}>
                    Place Study Wager
                  </h3>
                  <p style={{ color: '#94a3b8', fontSize: '11px', margin: 0 }}>
                    Stake coins on 1v1 focus challenge
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowWagerModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Balance & Match Pot Info Bar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                borderRadius: '12px',
                background: '#071120',
                border: '1px solid #162945',
                fontSize: '12px',
                fontFamily: 'monospace',
                marginBottom: '1rem',
              }}
            >
              <span style={{ color: '#cbd5e1' }}>
                Balance: <strong style={{ color: '#fbbf24' }}>🪙 {user.coins}</strong>
              </span>
              <span style={{ color: '#64748b' }}>|</span>
              <span style={{ color: '#cbd5e1' }}>
                Match Pot: <strong style={{ color: '#fbbf24' }}>🪙 {stakedCoins * 2}</strong>
              </span>
            </div>

            {/* Opponent Selector */}
            <div style={{ marginBottom: '12px' }}>
              <label
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: '#cbd5e1',
                  textTransform: 'uppercase',
                  marginBottom: '6px',
                  display: 'block',
                }}
              >
                Opponent
              </label>
              <select
                value={selectedOpponentId}
                onChange={(e) => setSelectedOpponentId(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '12px',
                  background: '#071120',
                  border: '1px solid #182e4e',
                  color: '#fff',
                  fontSize: '13px',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              >
                {availableOpponents.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Duration Buttons */}
            <div style={{ marginBottom: '12px' }}>
              <label
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: '#cbd5e1',
                  textTransform: 'uppercase',
                  marginBottom: '6px',
                  display: 'block',
                }}
              >
                Duration
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setDurationHours(12)}
                  style={{
                    padding: '10px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    background:
                      durationHours === 12 ? 'rgba(245, 158, 11, 0.2)' : '#071120',
                    border:
                      durationHours === 12
                        ? '1px solid #f59e0b'
                        : '1px solid #182e4e',
                    color: durationHours === 12 ? '#fbbf24' : '#94a3b8',
                  }}
                >
                  <Zap size={14} />
                  <span>12h Sprint</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDurationHours(24)}
                  style={{
                    padding: '10px',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    background:
                      durationHours === 24 ? 'rgba(245, 158, 11, 0.2)' : '#071120',
                    border:
                      durationHours === 24
                        ? '1px solid #f59e0b'
                        : '1px solid #182e4e',
                    color: durationHours === 24 ? '#fbbf24' : '#94a3b8',
                  }}
                >
                  <Flame size={14} />
                  <span>24h Endurance</span>
                </button>
              </div>
            </div>

            {/* Coin Stake Options */}
            <div style={{ marginBottom: '12px' }}>
              <label
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: '#cbd5e1',
                  textTransform: 'uppercase',
                  marginBottom: '6px',
                  display: 'block',
                }}
              >
                Coin Wager (Per Player)
              </label>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(5, 1fr)',
                  gap: '6px',
                  fontFamily: 'monospace',
                }}
              >
                {[20, 50, 100, 250, 500].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setStakedCoins(c)}
                    style={{
                      padding: '8px 4px',
                      borderRadius: '10px',
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      background:
                        stakedCoins === c ? '#f59e0b' : '#071120',
                      color: stakedCoins === c ? '#0b1120' : '#94a3b8',
                      border:
                        stakedCoins === c
                          ? 'none'
                          : '1px solid #182e4e',
                    }}
                  >
                    🪙 {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Error Message if not enough coins */}
            {wagerError && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  color: '#fca5a5',
                  fontSize: '12px',
                  marginBottom: '10px',
                }}
              >
                {wagerError}
              </div>
            )}

            {/* Close Match Protection Notice */}
            <div
              style={{
                padding: '12px',
                borderRadius: '12px',
                background: 'rgba(0, 212, 255, 0.08)',
                border: '1px solid rgba(0, 212, 255, 0.25)',
                fontSize: '12px',
                color: '#bae6fd',
                marginBottom: '1rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontWeight: 700,
                  color: '#38bdf8',
                  marginBottom: '2px',
                }}
              >
                <Shield size={14} />
                <span>Close Match Protection</span>
              </div>
              <p style={{ margin: 0, fontSize: '11px', lineHeight: 1.4 }}>
                Agar 15m ke margin se haar hoti hai, toh loser ko 33 coins wapas milte hain. Full pot 2h+ margin par milta hai.
              </p>
            </div>

            {/* Modal Actions */}
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShowWagerModal(false)}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '12px',
                  background: '#0c182c',
                  border: '1px solid #1b345a',
                  color: '#cbd5e1',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handlePlaceWager}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                  border: 'none',
                  color: '#000',
                  fontSize: '13px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  boxShadow: '0 4px 15px rgba(245, 158, 11, 0.35)',
                }}
              >
                Stake 🪙 {stakedCoins}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
