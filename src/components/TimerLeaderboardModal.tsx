import React, { useState, useMemo } from 'react';
import {
  X,
  Trophy,
  Crown,
  Medal,
  Award,
  Clock,
  Calendar,
  TrendingUp,
  Search,
  EyeOff,
  Flame,
  Radio,
  Sparkles,
} from 'lucide-react';
import { GroupMember } from '../types/index.ts';
import { formatDurationHoursMinutes } from '../utils/rules.ts';

interface TimerLeaderboardModalProps {
  members: GroupMember[];
  currentUserId?: string;
  currentUserName?: string;
  leaderboardDisabled?: boolean;
  onOpenMemberProfile?: (member: GroupMember) => void;
  onClose: () => void;
}

export default function TimerLeaderboardModal({
  members,
  currentUserId,
  currentUserName,
  leaderboardDisabled = false,
  onOpenMemberProfile,
  onClose,
}: TimerLeaderboardModalProps) {
  const [filterTab, setFilterTab] = useState<'today' | 'yesterday' | 'week'>('today');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'studying' | 'online'>('all');

  // Sort members based on selected timeframe with deterministic tiebreakers
  const sortedMembers = useMemo(() => {
    return [...members].sort((a, b) => {
      const aVal =
        filterTab === 'today' ? a.todayMinutes : filterTab === 'yesterday' ? a.yesterdayMinutes : a.thisWeekMinutes;
      const bVal =
        filterTab === 'today' ? b.todayMinutes : filterTab === 'yesterday' ? b.yesterdayMinutes : b.thisWeekMinutes;
      if (bVal !== aVal) return bVal - aVal;
      const aStudying = a.studyingActivity ? 1 : 0;
      const bStudying = b.studyingActivity ? 1 : 0;
      if (bStudying !== aStudying) return bStudying - aStudying;
      const aSelf = a.isCurrentUser || a.id === currentUserId || a.id === 'user-me' ? 1 : 0;
      const bSelf = b.isCurrentUser || b.id === currentUserId || b.id === 'user-me' ? 1 : 0;
      if (bSelf !== aSelf) return bSelf - aSelf;
      const aTop = a.isTopper ? 1 : 0;
      const bTop = b.isTopper ? 1 : 0;
      if (bTop !== aTop) return bTop - aTop;
      return (b.coins || 0) - (a.coins || 0);
    });
  }, [members, filterTab, currentUserId]);

  // Count active warriors
  const studyingCount = useMemo(
    () => members.filter((m) => Boolean(m.studyingActivity)).length,
    [members]
  );
  const onlineCount = useMemo(() => members.filter((m) => m.isOnline).length, [members]);

  // Filtered members by search query and status filter
  const displayedMembers = useMemo(() => {
    return sortedMembers.filter((m) => {
      if (statusFilter === 'studying' && !m.studyingActivity) return false;
      if (statusFilter === 'online' && !m.isOnline) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const matchName = m.name.toLowerCase().includes(q);
      const matchSub = m.studyingActivity?.toLowerCase().includes(q);
      const matchDesc = m.description?.toLowerCase().includes(q);
      return matchName || matchSub || matchDesc;
    });
  }, [sortedMembers, searchQuery, statusFilter]);

  // Current user rank & stats
  const currentUserIndex = sortedMembers.findIndex(
    (m) => m.isCurrentUser || m.id === currentUserId || m.id === 'user-me'
  );
  const currentUserRank = currentUserIndex !== -1 ? currentUserIndex + 1 : null;
  const currentUser = currentUserIndex !== -1 ? sortedMembers[currentUserIndex] : null;

  return (
    <div
      className="dialog-overlay animate-fadeIn"
      style={{ zIndex: 120 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="dialog-content rounded-3xl w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden border border-cyan-500/35 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.9),0_0_40px_rgba(0,210,255,0.18)]"
        style={{
          background: 'radial-gradient(ellipse at 50% 0%, rgba(14, 27, 54, 0.98), rgba(6, 11, 24, 0.99))',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
        }}
      >
        {/* 1. Modal Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-cyan-500/20 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-600/30 text-cyan-300 border border-cyan-500/40 flex items-center justify-center shadow-[0_0_15px_rgba(0,210,255,0.25)]">
              <Trophy size={20} className="animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-white tracking-wide">
                  JEE Warriors Leaderboard
                </h3>
                <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-[10px] font-bold text-cyan-300">
                  {studyingCount} Studying
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium">
                Live rankings & active study sessions across the batch
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-800/60 hover:bg-slate-700/80 text-slate-400 hover:text-white border border-slate-700/60 flex items-center justify-center transition-all cursor-pointer"
            title="Close Leaderboard"
          >
            <X size={16} />
          </button>
        </div>

        {/* If leaderboard is disabled by admin */}
        {leaderboardDisabled ? (
          <div className="p-10 flex flex-col items-center justify-center text-center gap-3 my-auto">
            <div className="w-16 h-16 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-rose-400 flex items-center justify-center shadow-lg shadow-rose-950/30">
              <EyeOff size={32} />
            </div>
            <h4 className="text-base font-bold text-white tracking-tight">
              Leaderboard is hidden by Admin
            </h4>
            <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
              Focus on your own study goals! Group rankings are temporarily paused by the administrator so you can study without distraction.
            </p>
          </div>
        ) : (
          <>
            {/* 2. Sub-controls: Timeframe Tabs & Search Bar */}
            <div className="px-6 pt-4 pb-3 space-y-3 shrink-0 border-b border-cyan-900/30">
              {/* Authentic PWX Tabs */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="lb-tabs" style={{ margin: 0 }}>
                  <button
                    type="button"
                    onClick={() => setFilterTab('today')}
                    className={`lb-tab ${filterTab === 'today' ? 'active' : ''}`}
                  >
                    <Clock size={12} />
                    <span>Today</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterTab('yesterday')}
                    className={`lb-tab ${filterTab === 'yesterday' ? 'active' : ''}`}
                  >
                    <Calendar size={12} />
                    <span>Yesterday</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterTab('week')}
                    className={`lb-tab ${filterTab === 'week' ? 'active' : ''}`}
                  >
                    <TrendingUp size={12} />
                    <span>This Week</span>
                  </button>
                </div>

                {/* Filter Status Chips */}
                <div className="flex items-center gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setStatusFilter('all')}
                    className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                      statusFilter === 'all'
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    All ({members.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('studying')}
                    className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1 ${
                      statusFilter === 'studying'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Radio size={11} className="text-emerald-400 animate-pulse" />
                    Studying ({studyingCount})
                  </button>
                </div>
              </div>

              {/* Search Bar */}
              <div className="relative">
                <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyan-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search warriors by name or active subject..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#091325] border border-cyan-800/40 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>

            {/* 3. Top 3 Podium Highlights (Visible when no search query and status is 'all') */}
            {!searchQuery && statusFilter === 'all' && sortedMembers.length >= 3 && (
              <div className="px-6 pt-3 pb-2 shrink-0">
                <div className="grid grid-cols-3 gap-2.5">
                  {/* Rank 2 */}
                  <div
                    onClick={() => sortedMembers[1] && onOpenMemberProfile?.(sortedMembers[1])}
                    className="p-2.5 rounded-2xl bg-gradient-to-b from-slate-800/40 to-slate-900/60 border border-slate-700/50 flex flex-col items-center text-center relative overflow-hidden cursor-pointer hover:border-cyan-400/50 transition-all"
                  >
                    <span className="absolute top-1.5 left-2 text-[10px] font-black text-slate-300 flex items-center gap-0.5">
                      <Medal size={12} className="text-slate-300" /> #2
                    </span>
                    <div className="w-10 h-10 rounded-full mt-3 overflow-hidden border-2 border-slate-400/50 bg-slate-800 shrink-0">
                      {sortedMembers[1]?.avatar ? (
                        <img
                          src={sortedMembers[1].avatar}
                          alt={sortedMembers[1].name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center font-bold text-slate-300 text-xs">
                          {sortedMembers[1]?.name?.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div className="text-xs font-bold text-white truncate max-w-full mt-1.5">
                      {(sortedMembers[1]?.isCurrentUser || sortedMembers[1]?.id === currentUserId || sortedMembers[1]?.id === 'user-me') && currentUserName
                        ? currentUserName.split(' ')[0]
                        : sortedMembers[1]?.name.split(' ')[0]}
                    </div>
                    <div className="text-xs font-mono font-black text-slate-300 mt-0.5">
                      {formatDurationHoursMinutes(
                        filterTab === 'today'
                          ? sortedMembers[1]?.todayMinutes || 0
                          : filterTab === 'yesterday'
                          ? sortedMembers[1]?.yesterdayMinutes || 0
                          : sortedMembers[1]?.thisWeekMinutes || 0
                      )}
                    </div>
                  </div>

                  {/* Rank 1 (Gold Champion) */}
                  <div
                    onClick={() => sortedMembers[0] && onOpenMemberProfile?.(sortedMembers[0])}
                    className="p-2.5 rounded-2xl bg-gradient-to-b from-amber-950/40 via-[#0e1d38] to-slate-900/70 border-2 border-amber-500/50 flex flex-col items-center text-center relative overflow-hidden shadow-[0_0_20px_rgba(245,158,11,0.2)] cursor-pointer hover:border-amber-300 transition-all"
                  >
                    <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-500" />
                    <span className="absolute top-1.5 left-2 text-[10px] font-black text-amber-400 flex items-center gap-0.5">
                      <Crown size={12} className="text-amber-400" /> #1
                    </span>
                    <div className="w-11 h-11 rounded-full mt-3 overflow-hidden border-2 border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.4)] bg-slate-800 shrink-0">
                      {sortedMembers[0]?.avatar ? (
                        <img
                          src={sortedMembers[0].avatar}
                          alt={sortedMembers[0].name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center font-bold text-amber-300 text-xs">
                          {sortedMembers[0]?.name?.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div className="text-xs font-black text-amber-200 truncate max-w-full mt-1.5 flex items-center gap-1">
                      <span>
                        {(sortedMembers[0]?.isCurrentUser || sortedMembers[0]?.id === currentUserId || sortedMembers[0]?.id === 'user-me') && currentUserName
                          ? currentUserName.split(' ')[0]
                          : sortedMembers[0]?.name.split(' ')[0]}
                      </span>
                    </div>
                    <div className="text-xs font-mono font-black text-amber-400 mt-0.5">
                      {formatDurationHoursMinutes(
                        filterTab === 'today'
                          ? sortedMembers[0]?.todayMinutes || 0
                          : filterTab === 'yesterday'
                          ? sortedMembers[0]?.yesterdayMinutes || 0
                          : sortedMembers[0]?.thisWeekMinutes || 0
                      )}
                    </div>
                  </div>

                  {/* Rank 3 */}
                  <div
                    onClick={() => sortedMembers[2] && onOpenMemberProfile?.(sortedMembers[2])}
                    className="p-2.5 rounded-2xl bg-gradient-to-b from-amber-950/20 to-slate-900/60 border border-amber-800/40 flex flex-col items-center text-center relative overflow-hidden cursor-pointer hover:border-amber-500/50 transition-all"
                  >
                    <span className="absolute top-1.5 left-2 text-[10px] font-black text-amber-600 flex items-center gap-0.5">
                      <Award size={12} className="text-amber-600" /> #3
                    </span>
                    <div className="w-10 h-10 rounded-full mt-3 overflow-hidden border-2 border-amber-700/50 bg-slate-800 shrink-0">
                      {sortedMembers[2]?.avatar ? (
                        <img
                          src={sortedMembers[2].avatar}
                          alt={sortedMembers[2].name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center font-bold text-amber-600 text-xs">
                          {sortedMembers[2]?.name?.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div className="text-xs font-bold text-white truncate max-w-full mt-1.5">
                      {(sortedMembers[2]?.isCurrentUser || sortedMembers[2]?.id === currentUserId || sortedMembers[2]?.id === 'user-me') && currentUserName
                        ? currentUserName.split(' ')[0]
                        : sortedMembers[2]?.name.split(' ')[0]}
                    </div>
                    <div className="text-xs font-mono font-black text-amber-500 mt-0.5">
                      {formatDurationHoursMinutes(
                        filterTab === 'today'
                          ? sortedMembers[2]?.todayMinutes || 0
                          : filterTab === 'yesterday'
                          ? sortedMembers[2]?.yesterdayMinutes || 0
                          : sortedMembers[2]?.thisWeekMinutes || 0
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 4. Scrollable Member Rows List */}
            <div className="flex-1 min-h-0 overflow-y-auto px-6 py-2 space-y-2.5 custom-scrollbar">
              {displayedMembers.map((m) => {
                const rank = sortedMembers.findIndex((orig) => orig.id === m.id) + 1;
                const isStudying = Boolean(m.studyingActivity);
                const isUser = m.isCurrentUser || m.id === currentUserId || m.id === 'user-me';
                const displayMemberName = isUser && currentUserName ? currentUserName : m.name;
                const minutes =
                  filterTab === 'today'
                    ? m.todayMinutes
                    : filterTab === 'yesterday'
                    ? m.yesterdayMinutes
                    : m.thisWeekMinutes;

                return (
                  <div
                    key={m.id}
                    onClick={() => onOpenMemberProfile?.(m)}
                    className={`member-row p-3 rounded-2xl flex items-center justify-between border transition-all cursor-pointer ${
                      isUser
                        ? 'bg-cyan-950/30 border-cyan-500/50 shadow-[0_0_15px_rgba(0,210,255,0.12)]'
                        : isStudying
                        ? 'bg-gradient-to-r from-cyan-950/30 to-[#0e1d38] border-cyan-500/35 hover:border-cyan-400/60'
                        : rank === 1
                        ? 'bg-[#121c32]/80 border-amber-500/30 hover:border-amber-400/50'
                        : 'bg-[#0a1426]/70 border-slate-800/80 hover:border-cyan-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Rank Indicator */}
                      <div className="w-7 text-center font-black text-xs shrink-0">
                        {rank === 1 ? (
                          <span className="text-amber-400 flex justify-center drop-shadow-[0_0_6px_rgba(245,158,11,0.6)]">
                            <Crown size={18} />
                          </span>
                        ) : rank === 2 ? (
                          <span className="text-slate-300 flex justify-center">
                            <Medal size={18} />
                          </span>
                        ) : rank === 3 ? (
                          <span className="text-amber-600 flex justify-center">
                            <Award size={18} />
                          </span>
                        ) : (
                          <span className="text-slate-500 font-mono font-bold">#{rank}</span>
                        )}
                      </div>

                      {/* Avatar with Status Ring */}
                      <div className="relative shrink-0">
                        <div
                          className={`w-10 h-10 rounded-full overflow-hidden bg-slate-800 border ${
                            rank === 1
                              ? 'border-amber-400/60'
                              : isStudying
                              ? 'border-emerald-400'
                              : 'border-cyan-500/30'
                          }`}
                        >
                          {m.avatar ? (
                            <img
                              src={m.avatar}
                              alt={m.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).style.display = 'none';
                              }}
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-bold text-cyan-400 text-sm">
                              {m.name.charAt(0)}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Name, Roles & Activity */}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-white truncate flex items-center gap-1.5 flex-wrap">
                          <span className="truncate">{displayMemberName}</span>

                          {/* Role Badges */}
                          {m.role === 'ADMIN' && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-blue-600 text-white shadow-xs">
                              ADMIN
                            </span>
                          )}
                          {m.role === 'OWNER' && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-amber-500 text-slate-950">
                              OWNER
                            </span>
                          )}
                          {isUser && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                              YOU
                            </span>
                          )}
                        </div>

                        {/* Live Activity Badge */}
                        {m.studyingActivity ? (
                          <div className="member-activity-badge mt-0.5 inline-flex" title={`Studying ${m.studyingActivity}`}>
                            <div className="activity-pulse-ring" />
                            <span className="activity-text text-[11px] font-semibold text-emerald-300 truncate">
                              {m.studyingActivity}
                            </span>
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {m.isOnline ? 'Active in Chat' : 'Offline'}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right: Hours duration */}
                    <div className="text-right shrink-0 pl-3">
                      <div className="text-sm font-mono-timer font-extrabold text-cyan-400">
                        {formatDurationHoursMinutes(minutes)}
                      </div>
                      <div className="text-[10px] text-slate-400 font-medium capitalize">
                        {filterTab === 'week' ? 'This Week' : filterTab}
                      </div>
                    </div>
                  </div>
                );
              })}

              {displayedMembers.length === 0 && (
                <div className="py-8 text-center text-xs text-slate-400">
                  No warriors found matching your search.
                </div>
              )}
            </div>

            {/* 5. Sticky Current User Ranking Footer */}
            {currentUser && (
              <div className="px-6 py-3 bg-[#081120] border-t border-cyan-500/20 shrink-0 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 font-black text-xs flex items-center justify-center">
                    #{currentUserRank}
                  </span>
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span>Your Rank: #{currentUserRank}</span>
                      <span className="text-[10px] text-slate-400">• {currentUserName || currentUser.name}</span>
                    </div>
                    <p className="text-[10px] text-slate-400">
                      {currentUserRank && currentUserRank <= 3
                        ? '🔥 Elite status! You are on the podium!'
                        : 'Every minute studied pushes you higher on the leaderboard!'}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs font-mono font-black text-cyan-300">
                    {formatDurationHoursMinutes(
                      filterTab === 'today'
                        ? currentUser.todayMinutes
                        : filterTab === 'yesterday'
                        ? currentUser.yesterdayMinutes
                        : currentUser.thisWeekMinutes
                    )}
                  </div>
                  <div className="text-[9px] text-slate-500 font-bold uppercase">Logged</div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
