import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  MessageSquare,
  MessageSquareOff,
  UserPlus,
  Trash2,
  Play,
  Square,
  Edit2,
  Clock,
  Check,
  X,
  Upload,
  Search,
  Users,
  Activity,
  Flame,
  AlertTriangle,
  RotateCcw,
  Coins,
  Camera,
  Eye,
  EyeOff,
  ChevronDown,
  Zap,
  CalendarClock,
} from 'lucide-react';
import { DailyAiPlan, GroupMember, UserProfile } from '../types/index.ts';
import { formatDurationHoursMinutes } from '../utils/rules.ts';
import {
  formatIstMinuteOfDay,
  getISTDate,
  getMemberPersonality,
  parseActiveSessionMinutes,
} from '../utils/aiSimulation.ts';
import PfpCropModal from './PfpCropModal.tsx';
import confetti from 'canvas-confetti';

interface AdminViewProps {
  user: UserProfile;
  members: GroupMember[];
  chatDisabled: boolean;
  onToggleChatDisabled: (disabled: boolean) => void;
  leaderboardDisabled?: boolean;
  onToggleLeaderboardDisabled?: (disabled: boolean) => void;
  onResyncSchedule?: () => void;
  onUpdateMemberHours: (memberId: string, newTotalMinutes: number) => void;
  onUpdateMemberCoins: (memberId: string, newCoins: number) => void;
  onUpdateMemberName: (memberId: string, newName: string) => void;
  onUpdateMemberAvatar: (memberId: string, newAvatarUrl: string) => void;
  onToggleMemberOnlineStatus: (memberId: string, isOnline: boolean) => void;
  onUpdateMemberRole: (memberId: string, role: 'ADMIN' | 'OWNER' | undefined) => void;
  onUpdateMemberActivity: (memberId: string, activity?: string, isOnline?: boolean) => void;
  onStopMemberTimer: (memberId: string) => void;
  onStartMemberTimer: (memberId: string, subject: string, startMinutes?: number) => void;
  onRemoveMember: (memberId: string) => void;
  onAddMember: (newMember: {
    name: string;
    description: string;
    dailyTargetHours: number;
    avatar: string;
    role?: 'ADMIN' | 'OWNER';
    preferredSubject?: 'Physics' | 'Mathematics' | 'Chemistry';
  }) => void;
  onWipeAllData?: () => void;
  onTriggerAiWave?: (mins?: number) => void;
  onRestoreToppers?: () => void;
  onAiBoostMember?: (memberId: string, mins?: number) => void;
  dailyAiPlan?: DailyAiPlan;
  onRegenerateDailyPlan?: () => void;
}

const PRESET_SUBJECTS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'PYQ Solving',
  'Mock Test',
] as const;

export default function AdminView({
  user,
  members,
  chatDisabled,
  onToggleChatDisabled,
  leaderboardDisabled = false,
  onToggleLeaderboardDisabled,
  onResyncSchedule,
  onUpdateMemberHours,
  onUpdateMemberCoins,
  onUpdateMemberName,
  onUpdateMemberAvatar,
  onToggleMemberOnlineStatus,
  onUpdateMemberRole,
  onUpdateMemberActivity,
  onStopMemberTimer,
  onStartMemberTimer,
  onRemoveMember,
  onAddMember,
  onWipeAllData,
  onTriggerAiWave,
  onRestoreToppers,
  onAiBoostMember,
  dailyAiPlan,
  onRegenerateDailyPlan,
}: AdminViewProps) {
  void user;
  void onToggleMemberOnlineStatus;
  const [showScheduleList, setShowScheduleList] = useState(true);

  // Live IST Time clock
  const [istTimeStr, setIstTimeStr] = useState<string>('');
  useEffect(() => {
    const updateTime = () => {
      const { istNow } = getISTDate();
      setIstTimeStr(
        istNow.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        }) + ' IST'
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Filter & Search & Sort
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'studying' | 'online' | 'offline' | 'admin'>('all');
  const [sortBy, setSortBy] = useState<'hours-desc' | 'hours-asc' | 'coins-desc' | 'name-asc'>('hours-desc');

  // Modals & Inline Edits
  const [showAddModal, setShowAddModal] = useState(false);

  const [editingHoursMember, setEditingHoursMember] = useState<GroupMember | null>(null);
  const [editHoursVal, setEditHoursVal] = useState<string>('0');
  const [editMinsVal, setEditMinsVal] = useState<string>('0');

  const [editingCoinsMember, setEditingCoinsMember] = useState<GroupMember | null>(null);
  const [editCoinsVal, setEditCoinsVal] = useState<string>('0');

  const [editingNameMemberId, setEditingNameMemberId] = useState<string | null>(null);
  const [editNameVal, setEditNameVal] = useState<string>('');

  const [startTimerModalMember, setStartTimerModalMember] = useState<GroupMember | null>(null);
  const [startTimerSubject, setStartTimerSubject] = useState<string>('Mathematics');
  const [startTimerMins, setStartTimerMins] = useState<number>(0);
  const [confirmRemoveMember, setConfirmRemoveMember] = useState<GroupMember | null>(null);
  const [confirmWipeOpen, setConfirmWipeOpen] = useState<boolean>(false);

  // DP Cropper / Adjuster State
  const [cropTarget, setCropTarget] = useState<{
    memberId?: string;
    rawImageSrc: string;
    memberName?: string;
  } | null>(null);

  // Add Member Form State
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberDesc, setNewMemberDesc] = useState('');
  const [newMemberHours, setNewMemberHours] = useState('8.0');
  const [newMemberRole, setNewMemberRole] = useState<'ADMIN' | 'OWNER' | undefined>(undefined);
  const [newMemberSubject, setNewMemberSubject] = useState<'Physics' | 'Mathematics' | 'Chemistry'>('Physics');
  const [newMemberAvatar, setNewMemberAvatar] = useState<string>('');

  const fileInputNewRef = useRef<HTMLInputElement | null>(null);
  const fileInputEditRef = useRef<HTMLInputElement | null>(null);
  const [targetEditAvatarMemberId, setTargetEditAvatarMemberId] = useState<string | null>(null);

  // Toast message
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'warn' | 'info' } | null>(null);
  const showToast = (text: string, type: 'success' | 'warn' | 'info' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Avatar file input handler for Add Member
  const handleNewAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const src = event.target?.result as string;
      setCropTarget({
        rawImageSrc: src,
        memberName: newMemberName || 'New Scholar',
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Avatar file input handler for Existing Member
  const handleEditAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !targetEditAvatarMemberId) return;
    const targetMember = members.find((m) => m.id === targetEditAvatarMemberId);
    const reader = new FileReader();
    reader.onload = (event) => {
      const src = event.target?.result as string;
      setCropTarget({
        memberId: targetEditAvatarMemberId,
        rawImageSrc: src,
        memberName: targetMember?.name || 'Scholar',
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Add Member Submit
  const handleAddMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim()) {
      showToast('Please enter member name', 'warn');
      return;
    }
    const hours = parseFloat(newMemberHours) || 8.0;

    onAddMember({
      name: newMemberName.trim(),
      description: newMemberDesc.trim() || 'Dedicated scholar preparing for JEE 2027.',
      dailyTargetHours: hours,
      avatar: newMemberAvatar || '',
      role: newMemberRole,
      preferredSubject: newMemberSubject,
    });

    confetti({ particleCount: 50, spread: 70, origin: { y: 0.6 } });
    showToast(`${newMemberName.trim()} added to JEE Warriors!`, 'success');

    setNewMemberName('');
    setNewMemberDesc('');
    setNewMemberHours('8.0');
    setNewMemberRole(undefined);
    setNewMemberAvatar('');
    setShowAddModal(false);
  };

  // Quick adjust hours helper
  const handleQuickAdjustMinutes = (member: GroupMember, deltaMins: number) => {
    const newMinutes = Math.max(0, member.todayMinutes + deltaMins);
    onUpdateMemberHours(member.id, newMinutes);
    showToast(
      `${deltaMins > 0 ? '+' : ''}${deltaMins}m applied to ${member.name.split(' ')[0]} (Now: ${formatDurationHoursMinutes(newMinutes)})`,
      'info'
    );
  };

  // Quick adjust coins helper
  const handleQuickAdjustCoins = (member: GroupMember, deltaCoins: number) => {
    const newCoins = Math.max(0, (member.coins || 0) + deltaCoins);
    onUpdateMemberCoins(member.id, newCoins);
    showToast(
      `${deltaCoins > 0 ? '+' : ''}${deltaCoins} coins given to ${member.name.split(' ')[0]} (Now: ${newCoins})`,
      'info'
    );
  };

  // Stats calculation
  const totalMembers = members.length;
  const studyingMembers = members.filter((m) => Boolean(m.studyingActivity)).length;
  const onlineMembers = members.filter((m) => m.isOnline).length;
  const adminMembers = members.filter((m) => m.role === 'ADMIN' || m.role === 'OWNER').length;
  const totalGroupMinutesToday = members.reduce((sum, m) => sum + (m.todayMinutes || 0), 0);

  // Filtered & sorted members list
  const filteredMembers = members
    .filter((m) => {
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchName = m.name.toLowerCase().includes(query);
        const matchDesc = (m.description || '').toLowerCase().includes(query);
        const matchRole = (m.role || '').toLowerCase().includes(query);
        const matchAct = (m.studyingActivity || '').toLowerCase().includes(query);
        if (!matchName && !matchDesc && !matchRole && !matchAct) return false;
      }
      if (statusFilter === 'studying') return Boolean(m.studyingActivity);
      if (statusFilter === 'online') return m.isOnline;
      if (statusFilter === 'offline') return !m.isOnline;
      if (statusFilter === 'admin') return m.role === 'ADMIN' || m.role === 'OWNER';
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'hours-desc') return b.todayMinutes - a.todayMinutes;
      if (sortBy === 'hours-asc') return a.todayMinutes - b.todayMinutes;
      if (sortBy === 'coins-desc') return (b.coins || 0) - (a.coins || 0);
      return a.name.localeCompare(b.name);
    });

  return (
    <div className="admin-panel-container w-full min-h-screen text-slate-100 overflow-y-auto custom-scrollbar pb-16">
      {/* Hidden File Inputs */}
      <input
        type="file"
        accept="image/*"
        ref={fileInputNewRef}
        onChange={handleNewAvatarSelect}
        style={{ display: 'none' }}
      />
      <input
        type="file"
        accept="image/*"
        ref={fileInputEditRef}
        onChange={handleEditAvatarSelect}
        style={{ display: 'none' }}
      />

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#081223]/95 border border-cyan-500/35 shadow-2xl backdrop-blur-xl">
          <div
            className={`w-2 h-2 rounded-full ${
              toastMessage.type === 'success'
                ? 'bg-cyan-400'
                : toastMessage.type === 'warn'
                ? 'bg-amber-400'
                : 'bg-sky-400'
            }`}
          />
          <span className="text-xs md:text-sm font-semibold text-slate-100">{toastMessage.text}</span>
        </div>
      )}

      <div className="admin-panel-content max-w-6xl mx-auto space-y-5">
        {/* 1. Header Banner */}
        <div className="p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 border border-cyan-500/20 bg-[#081223]/80 backdrop-blur-xl shadow-[0_12px_36px_-12px_rgba(0,0,0,0.75)]">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-300 shrink-0">
              <ShieldCheck size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-lg md:text-xl font-extrabold tracking-tight text-white">
                  Admin Console
                </h1>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  SUPER ADMIN
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Manage squad study hours, coins, roles, live study sessions, profile photos &amp; room privacy.
              </p>
            </div>
          </div>

          {/* Real-time India IST Clock */}
          <div className="shrink-0 flex items-center gap-3 bg-[#060c18]/80 px-4 py-2.5 rounded-xl border border-slate-800/80">
            <Clock size={16} className="text-cyan-400 shrink-0" />
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                India Standard Time
              </div>
              <div className="text-sm font-mono-timer font-bold text-cyan-300">
                {istTimeStr || 'Syncing IST...'}
              </div>
            </div>
          </div>
        </div>

        {/* 2. Primary Administrative Switches Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Group Chat Permission */}
          <div className="p-5 rounded-2xl flex flex-col justify-between bg-[#081223]/80 backdrop-blur-xl border border-slate-800/80 hover:border-cyan-500/25 transition-colors">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {chatDisabled ? (
                    <MessageSquareOff className="text-rose-400" size={17} />
                  ) : (
                    <MessageSquare className="text-cyan-400" size={17} />
                  )}
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    Group Chat Mode
                  </span>
                </div>
                <span
                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md border ${
                    chatDisabled
                      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                      : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                  }`}
                >
                  {chatDisabled ? 'MUTED' : 'ACTIVE'}
                </span>
              </div>

              <p className="text-xs text-slate-400 mt-2.5 leading-relaxed">
                {chatDisabled
                  ? 'Group chat is muted. All member & automated chat messages are completely paused.'
                  : 'Group chat is open. Members can send messages, replies, and study updates freely.'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                const newState = !chatDisabled;
                onToggleChatDisabled(newState);
                showToast(
                  newState ? 'Group chat muted. All messages paused.' : 'Group chat enabled!',
                  newState ? 'warn' : 'success'
                );
              }}
              className={`w-full mt-4 py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer border ${
                chatDisabled
                  ? 'bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 border-cyan-500/35'
                  : 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border-rose-500/35'
              }`}
            >
              {chatDisabled ? <MessageSquare size={14} /> : <MessageSquareOff size={14} />}
              {chatDisabled ? 'Enable Group Chat' : 'Mute Group Chat'}
            </button>
          </div>

          {/* Card 2: Leaderboard Visibility */}
          <div className="p-5 rounded-2xl flex flex-col justify-between bg-[#081223]/80 backdrop-blur-xl border border-slate-800/80 hover:border-cyan-500/25 transition-colors">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {leaderboardDisabled ? (
                    <EyeOff className="text-amber-400" size={17} />
                  ) : (
                    <Eye className="text-cyan-400" size={17} />
                  )}
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    Leaderboard Visibility
                  </span>
                </div>
                <span
                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md border ${
                    leaderboardDisabled
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                      : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                  }`}
                >
                  {leaderboardDisabled ? 'HIDDEN' : 'VISIBLE'}
                </span>
              </div>

              <p className="text-xs text-slate-400 mt-2.5 leading-relaxed">
                {leaderboardDisabled
                  ? 'Leaderboard is hidden for distraction-free deep focus sprints.'
                  : 'Leaderboard is visible. Scholars can view live rankings, focus hours & coins.'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                const nextState = !leaderboardDisabled;
                onToggleLeaderboardDisabled?.(nextState);
                showToast(
                  nextState ? 'Leaderboard hidden from students' : 'Leaderboard made public to members',
                  nextState ? 'warn' : 'success'
                );
              }}
              className={`w-full mt-4 py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer border ${
                leaderboardDisabled
                  ? 'bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 border-cyan-500/35'
                  : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/35'
              }`}
            >
              {leaderboardDisabled ? <Eye size={14} /> : <EyeOff size={14} />}
              {leaderboardDisabled ? 'Show Leaderboard' : 'Hide Leaderboard'}
            </button>
          </div>

          {/* Card 3: Scholar Directory & IST Sync */}
          <div className="p-5 rounded-2xl flex flex-col justify-between bg-[#081223]/80 backdrop-blur-xl border border-slate-800/80 hover:border-cyan-500/25 transition-colors">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="text-cyan-400" size={17} />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    Scholar Directory
                  </span>
                </div>
                <span className="text-xs font-bold text-cyan-300 font-mono-timer">
                  {totalMembers} Total
                </span>
              </div>

              <p className="text-xs text-slate-400 mt-2.5 leading-relaxed">
                Add new scholars with custom daily targets, framed profile pictures &amp; batch roles.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 mt-4">
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all"
              >
                <UserPlus size={14} /> Add Scholar
              </button>
              {onResyncSchedule && (
                <button
                  type="button"
                  onClick={() => {
                    onResyncSchedule();
                    showToast('Synced squad schedule with live IST rhythm!', 'info');
                  }}
                  className="py-2.5 px-3 rounded-xl bg-[#060d1b] hover:bg-[#0c1a33] border border-slate-700/80 text-cyan-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  title="Sync squad presence with current IST time"
                >
                  <RotateCcw size={13} /> Sync IST
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 2B. Live Squad Simulation & Data Controls Bar */}
        <div className="p-4 rounded-2xl bg-[#081223]/80 backdrop-blur-xl border border-cyan-500/20 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center text-cyan-300 shrink-0">
              <Zap size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-white">Live Squad Simulation &amp; Data Controls</h2>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-cyan-500/10 text-cyan-300 border border-cyan-500/25">
                  REAL-TIME TRACKING
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Study waves &amp; focus sessions log directly into member heatmaps, distributions &amp; 60-day syllabus progress.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {onTriggerAiWave && (
              <button
                type="button"
                onClick={() => {
                  onTriggerAiWave(35);
                  confetti({ particleCount: 35, spread: 55, origin: { y: 0.7 } });
                  showToast('Started live squad study activity — hours & coins earn as they study!', 'success');
                }}
                className="px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Zap size={13} />
                <span>Start Squad Study Activity</span>
              </button>
            )}

            {onRestoreToppers && (
              <button
                type="button"
                onClick={() => {
                  onRestoreToppers();
                  showToast('3 Previous-Year Toppers synced (Saksham, Kabeer, Shubham)!', 'info');
                }}
                className="px-3 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Users size={13} />
                <span>Restore 3 Toppers</span>
              </button>
            )}

            {onWipeAllData && (
              confirmWipeOpen ? (
                <div className="flex items-center gap-1.5 bg-[#060c18] border border-rose-500/40 px-2.5 py-1.5 rounded-xl">
                  <span className="text-[11px] font-semibold text-rose-200">Reset all to 0m &amp; 0 coins?</span>
                  <button
                    type="button"
                    onClick={() => {
                      onWipeAllData();
                      setConfirmWipeOpen(false);
                      showToast('All data reset cleanly to 0m and 0 coins!', 'warn');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Yes, Wipe
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmWipeOpen(false)}
                    className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[11px] font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmWipeOpen(true)}
                  className="px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Trash2 size={13} />
                  <span>Wipe All Data</span>
                </button>
              )
            )}
          </div>
        </div>

        {/* 2C. Today's AI Whole-Day Study Schedule (Planned Once Per Day) */}
        {dailyAiPlan && (
          <div className="p-4 rounded-2xl bg-[#081223]/80 backdrop-blur-xl border border-indigo-500/25 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shrink-0">
                  <CalendarClock size={18} />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm font-bold text-white">Today&apos;s Scripted Bot Whole-Day Study Plan</h2>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-200 border border-indigo-400/30">
                      {dailyAiPlan.blocks.length} BLOCKS • {dailyAiPlan.dateKey}
                    </span>
                    {Date.now() < dailyAiPlan.entryLockUntilMs && (
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                        ENTRY BUFFER ACTIVE (BOTS IDLE)
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Personality-paced once-per-day human schedule (toppers 12.5–13h cap vs casuals 2.5–9h cap, $0 AI cost).
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {onRegenerateDailyPlan && (
                  <button
                    type="button"
                    onClick={() => {
                      onRegenerateDailyPlan();
                      showToast('Generated a fresh whole-day study plan for today!', 'success');
                    }}
                    className="px-3 py-2 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 text-indigo-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <RotateCcw size={13} />
                    <span>Re-Plan Whole Day</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowScheduleList((prev) => !prev)}
                  className="px-3 py-2 rounded-xl bg-[#060c18] hover:bg-[#0c1a33] border border-slate-700/80 text-slate-300 font-bold text-xs flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <span>{showScheduleList ? 'Hide' : 'Show'}</span>
                  <ChevronDown
                    size={13}
                    className={`transition-transform ${showScheduleList ? 'rotate-180' : ''}`}
                  />
                </button>
              </div>
            </div>

            {showScheduleList && (
              <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-800/90 bg-[#050b17]/90 divide-y divide-slate-800/70">
                {dailyAiPlan.blocks.length === 0 ? (
                  <div className="p-4 text-xs text-slate-400 text-center">
                    No remaining daytime blocks left before midnight sleep cutoff today.
                  </div>
                ) : (
                  dailyAiPlan.blocks.map((block) => {
                    const { istHour, istMinute } = getISTDate();
                    const nowMin = istHour * 60 + istMinute;
                    const isEntryLocked = Date.now() < dailyAiPlan.entryLockUntilMs;
                    const isActive =
                      !block.completed &&
                      !isEntryLocked &&
                      nowMin >= block.startMinuteOfDay &&
                      nowMin < block.endMinuteOfDay;

                    return (
                      <div
                        key={block.id}
                        className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono-timer text-[11px] font-bold text-cyan-300 shrink-0">
                            {formatIstMinuteOfDay(block.startMinuteOfDay)} – {formatIstMinuteOfDay(block.endMinuteOfDay)}
                          </span>
                          <span className="font-bold text-white truncate">{block.memberName}</span>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap sm:justify-end">
                          <span className="text-[11px] text-slate-300 truncate max-w-[230px]">
                            {block.subject} • {block.chapterName}
                          </span>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                            {block.studyType} • {block.durationMinutes}m
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                              block.completed
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : isActive
                                ? 'bg-cyan-500/20 text-cyan-200'
                                : 'bg-slate-800/80 text-slate-400'
                            }`}
                          >
                            {block.completed ? 'Done' : isActive ? 'Studying' : 'Planned'}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        )}

        {/* 3. Live Batch Metrics Overview Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-[#081223]/80 backdrop-blur-xl border border-slate-800/80 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Total Scholars</div>
              <div className="text-xl font-extrabold text-white mt-0.5">{totalMembers}</div>
            </div>
            <Users size={19} className="text-cyan-400/70" />
          </div>

          <div className="p-4 rounded-2xl bg-[#081223]/80 backdrop-blur-xl border border-slate-800/80 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Studying Now</div>
              <div className="text-xl font-extrabold text-cyan-300 mt-0.5">{studyingMembers}</div>
            </div>
            <Activity size={19} className="text-cyan-400/70" />
          </div>

          <div className="p-4 rounded-2xl bg-[#081223]/80 backdrop-blur-xl border border-slate-800/80 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Active in Chat</div>
              <div className="text-xl font-extrabold text-sky-300 mt-0.5">{onlineMembers}</div>
            </div>
            <MessageSquare size={19} className="text-sky-400/70" />
          </div>

          <div className="p-4 rounded-2xl bg-[#081223]/80 backdrop-blur-xl border border-slate-800/80 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Total Group Focus</div>
              <div className="text-base font-extrabold text-cyan-300 font-mono-timer mt-0.5">
                {formatDurationHoursMinutes(totalGroupMinutesToday)}
              </div>
            </div>
            <Flame size={19} className="text-amber-400/80" />
          </div>
        </div>

        {/* 4. Search, Filter Chips & Sorting Toolbar */}
        <div className="p-4 rounded-2xl bg-[#081223]/80 backdrop-blur-xl border border-slate-800/80 flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search scholar by name, subject, or role..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#060c18]/90 border border-slate-800 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500/60 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 text-xs">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap border ${
                statusFilter === 'all'
                  ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/40'
                  : 'bg-[#060d1b] text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              All ({totalMembers})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('studying')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap border ${
                statusFilter === 'studying'
                  ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/40'
                  : 'bg-[#060d1b] text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              Studying ({studyingMembers})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('online')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap border ${
                statusFilter === 'online'
                  ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/40'
                  : 'bg-[#060d1b] text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              Online ({onlineMembers})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('admin')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap border ${
                statusFilter === 'admin'
                  ? 'bg-blue-500/20 text-blue-200 border-blue-500/40'
                  : 'bg-[#060d1b] text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              Staff ({adminMembers})
            </button>
          </div>

          {/* Sort Selector */}
          <div className="shrink-0 flex items-center gap-2">
            <span className="text-[11px] text-slate-400 font-semibold uppercase">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'hours-desc' | 'hours-asc' | 'coins-desc' | 'name-asc')}
              className="px-2.5 py-1.5 rounded-xl bg-[#060c18]/90 border border-slate-800 text-xs font-semibold text-slate-200 focus:outline-none focus:border-cyan-500/60 cursor-pointer"
            >
              <option value="hours-desc">Highest Study Hours</option>
              <option value="hours-asc">Lowest Study Hours</option>
              <option value="coins-desc">Most Coins</option>
              <option value="name-asc">Alphabetical (A-Z)</option>
            </select>
          </div>
        </div>

        {/* 5. Scholar Roster Cards */}
        <div className="space-y-3">
          {filteredMembers.map((member) => {
            const isStudying = Boolean(member.studyingActivity);
            const activeElapsed =
              member.activeSessionMinutes || parseActiveSessionMinutes(member.studyingActivity);
            const personality = !member.isCurrentUser ? getMemberPersonality(member) : null;

            return (
              <div
                key={member.id}
                className={`p-4 rounded-2xl backdrop-blur-xl border transition-colors ${
                  isStudying
                    ? 'bg-[#09162b]/90 border-cyan-500/35'
                    : 'bg-[#081223]/80 border-slate-800/80 hover:border-cyan-500/25'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Column 1: Scholar Identity (Avatar, Name, Role Pills, Bio) */}
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    {/* Avatar with Camera Frame (Zero corner dots) */}
                    <div className="relative w-12 h-12 rounded-full overflow-hidden bg-slate-800 border border-cyan-500/30 shrink-0 group">
                      {member.avatar ? (
                        <img
                          src={member.avatar}
                          alt={member.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center font-bold text-cyan-300 text-base">
                          {member.name.charAt(0)}
                        </div>
                      )}

                      {/* Camera Overlay on Hover */}
                      <button
                        type="button"
                        onClick={() => {
                          setTargetEditAvatarMemberId(member.id);
                          fileInputEditRef.current?.click();
                        }}
                        className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center text-cyan-300 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        title="Click to frame and crop photo"
                      >
                        <Camera size={13} />
                        <span className="text-[8px] font-bold uppercase mt-0.5">Edit DP</span>
                      </button>
                    </div>

                    {/* Name & Role Controls */}
                    <div className="min-w-0 flex-1">
                      {editingNameMemberId === member.id ? (
                        <div className="flex items-center gap-1.5 max-w-xs">
                          <input
                            type="text"
                            value={editNameVal}
                            onChange={(e) => setEditNameVal(e.target.value)}
                            className="px-2.5 py-1 rounded-lg bg-[#060c18] border border-cyan-500/60 text-xs font-bold text-white focus:outline-none flex-1"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (editNameVal.trim()) {
                                onUpdateMemberName(member.id, editNameVal.trim());
                                setEditingNameMemberId(null);
                                showToast(`Name updated to ${editNameVal.trim()}`, 'success');
                              }
                            }}
                            className="p-1.5 rounded-lg bg-cyan-600 text-white cursor-pointer"
                          >
                            <Check size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingNameMemberId(null)}
                            className="p-1.5 rounded-lg bg-slate-700 text-slate-300 cursor-pointer"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-white truncate">{member.name}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNameMemberId(member.id);
                              setEditNameVal(member.name);
                            }}
                            className="text-slate-500 hover:text-cyan-300 p-0.5 transition-colors cursor-pointer"
                            title="Edit name"
                          >
                            <Edit2 size={12} />
                          </button>

                          {/* Role Selector Badges */}
                          <div className="flex items-center gap-1 bg-[#060c18] p-0.5 rounded-lg border border-slate-800">
                            {(['Member', 'ADMIN', 'OWNER'] as const).map((roleOption) => {
                              const isSelected =
                                (!member.role && roleOption === 'Member') || member.role === roleOption;
                              return (
                                <button
                                  key={roleOption}
                                  type="button"
                                  onClick={() => {
                                    onUpdateMemberRole(
                                      member.id,
                                      roleOption === 'Member' ? undefined : roleOption
                                    );
                                    showToast(`${member.name.split(' ')[0]} is now ${roleOption}`, 'info');
                                  }}
                                  className={`px-2 py-0.5 rounded text-[9px] font-bold transition-all cursor-pointer ${
                                    isSelected
                                      ? roleOption === 'OWNER'
                                        ? 'bg-amber-500 text-slate-950 font-extrabold'
                                        : roleOption === 'ADMIN'
                                        ? 'bg-blue-600 text-white font-extrabold'
                                        : 'bg-slate-700 text-white'
                                      : 'text-slate-500 hover:text-slate-300'
                                  }`}
                                >
                                  {roleOption}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <p className="text-[11px] text-slate-400 truncate mt-0.5 max-w-md">
                        {member.description || 'JEE 2027 Aspirant • Dedicated study discipline'}
                      </p>

                      {/* Member Data Summary Pills */}
                      <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                        {member.isTopper && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[9px] font-bold uppercase">
                            TOPPER
                          </span>
                        )}
                        <span className="px-1.5 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 text-[10px] font-semibold">
                          Syllabus: {(member.syllabusState?.fullConfIds?.length || 0) + (member.syllabusState?.needsRevIds?.length || 0)}/110
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-800/70 border border-slate-700/60 text-slate-300 text-[10px] font-semibold">
                          Heatmap: {Object.keys(member.dailyStudyMap || {}).length}d
                        </span>
                        {member.studyingActivity ? (
                          <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-200 text-[10px] font-semibold">
                            {member.studyingActivity}
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded bg-slate-900/80 border border-slate-800 text-slate-400 text-[10px]">
                            {member.isOnline ? 'Active in Chat' : 'Offline'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Column 2: Hours & Coins Management */}
                  <div className="flex items-center gap-3 bg-[#060d1b]/90 p-2.5 rounded-xl border border-slate-800/80 shrink-0">
                    {/* Hours Block */}
                    <div className="flex items-center gap-2 pr-3 border-r border-slate-800">
                      <div>
                        <div className="text-[9px] font-semibold text-slate-500 uppercase tracking-wider">
                          TODAY
                        </div>
                        <div className="text-sm font-bold text-cyan-300 font-mono-timer">
                          {formatDurationHoursMinutes(member.todayMinutes)}
                        </div>
                      </div>

                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleQuickAdjustMinutes(member, 30)}
                            className="px-1.5 py-0.5 rounded bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 text-[10px] font-bold border border-cyan-500/25 cursor-pointer"
                            title="Add 30 minutes"
                          >
                            +30m
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickAdjustMinutes(member, 60)}
                            className="px-1.5 py-0.5 rounded bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 text-[10px] font-bold border border-cyan-500/25 cursor-pointer"
                            title="Add 1 hour"
                          >
                            +1h
                          </button>
                          {onAiBoostMember && (
                            <button
                              type="button"
                              onClick={() => {
                                onAiBoostMember(member.id, 25);
                                showToast(
                                  `+25m study session logged to ${member.name.split(' ')[0]}'s heatmap & syllabus!`,
                                  'success'
                                );
                              }}
                              className="px-1.5 py-0.5 rounded bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 text-[10px] font-bold border border-sky-500/25 cursor-pointer"
                              title="Log +25m study session (updates hours, heatmap & syllabus)"
                            >
                              +25m Sim
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleQuickAdjustMinutes(member, -30)}
                            className="px-1.5 py-0.5 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white text-[10px] font-semibold cursor-pointer"
                            title="Subtract 30 minutes"
                          >
                            -30m
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingHoursMember(member);
                              setEditHoursVal(String(Math.floor(member.todayMinutes / 60)));
                              setEditMinsVal(String(member.todayMinutes % 60));
                            }}
                            className="p-1 rounded bg-slate-800/80 hover:bg-slate-700 text-cyan-400 cursor-pointer"
                            title="Custom hours & minutes"
                          >
                            <Edit2 size={10} />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Coins Block */}
                    <div className="flex items-center gap-2">
                      <div>
                        <div className="text-[9px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                          <Coins size={10} className="text-amber-400" /> COINS
                        </div>
                        <div className="text-sm font-bold text-amber-300 font-mono-timer">
                          {member.coins || 0}
                        </div>
                      </div>

                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleQuickAdjustCoins(member, 50)}
                            className="px-1.5 py-0.5 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-[10px] font-bold border border-amber-500/25 cursor-pointer"
                            title="Award 50 coins"
                          >
                            +50
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickAdjustCoins(member, 100)}
                            className="px-1.5 py-0.5 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-[10px] font-bold border border-amber-500/25 cursor-pointer"
                            title="Award 100 coins"
                          >
                            +100
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCoinsMember(member);
                            setEditCoinsVal(String(member.coins || 0));
                          }}
                          className="px-1.5 py-0.5 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-[10px] font-semibold text-center cursor-pointer flex items-center justify-center gap-1"
                        >
                          <Edit2 size={10} /> Edit
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Column 3: Live Study Status & Controls */}
                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    {isStudying ? (
                      <button
                        type="button"
                        onClick={() => {
                          onStopMemberTimer(member.id);
                          showToast(
                            `Stopped timer! +${activeElapsed}m saved to ${member.name.split(' ')[0]}'s total hours!`,
                            'success'
                          );
                        }}
                        className="py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                        title={`Stop session & record +${activeElapsed}m`}
                      >
                        <Square size={11} fill="currentColor" />
                        <span>Stop (+{activeElapsed}m)</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setStartTimerModalMember(member);
                          setStartTimerSubject('Mathematics');
                          setStartTimerMins(0);
                        }}
                        className="py-2 px-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                        title="Start studying with chosen subject"
                      >
                        <Play size={11} fill="currentColor" />
                        <span>Start Timer</span>
                      </button>
                    )}

                    {/* Status & Activity Selector */}
                    <div className="relative">
                      <select
                        value={
                          isStudying
                            ? member.studyingActivity?.split('•')[0]?.trim() || ''
                            : member.isOnline
                            ? 'Active Now'
                            : 'Offline'
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          onUpdateMemberActivity(member.id, val);
                          showToast(`Updated ${member.name.split(' ')[0]}'s status to: ${val}`, 'info');
                        }}
                        className="appearance-none pl-3 pr-7 py-2 rounded-xl bg-[#060c18] border border-slate-800 text-xs font-semibold text-slate-200 focus:outline-none focus:border-cyan-500/60 cursor-pointer"
                        title="Change status or live study subject"
                      >
                        <optgroup label="Live Study Subjects">
                          {PRESET_SUBJECTS.map((sub) => (
                            <option key={sub} value={sub}>
                              {sub}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Presence Status">
                          <option value="Active Now">Active in Chat</option>
                          <option value="Offline">Offline</option>
                        </optgroup>
                      </select>
                      <ChevronDown
                        size={12}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                    </div>

                    {/* Delete Member Button */}
                    {!member.isCurrentUser && (
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveMember(member)}
                        className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 transition-colors cursor-pointer"
                        title={`Remove ${member.name} from roster`}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {filteredMembers.length === 0 && (
            <div className="p-8 text-center rounded-2xl bg-[#081223]/80 border border-slate-800/80 text-slate-400 text-xs">
              No scholars found matching your filter.
            </div>
          )}
        </div>
      </div>

      {/* MODAL 1: ADD NEW MEMBER */}
      {showAddModal && (
        <div className="dialog-overlay animate-fadeIn" style={{ zIndex: 120 }}>
          <div
            className="dialog-content rounded-2xl w-full max-w-lg p-6 border border-cyan-500/30 shadow-2xl"
            style={{ background: 'rgba(8, 18, 35, 0.96)', backdropFilter: 'blur(20px)' }}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/25">
                  <UserPlus size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Add Scholar to JEE Warriors</h3>
                  <p className="text-xs text-slate-400">Configure name, daily goal, persona &amp; photo</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-2 rounded-xl bg-slate-800/60 hover:bg-slate-700/80 text-slate-400 hover:text-white transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleAddMemberSubmit} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                  Scholar Name <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  placeholder="e.g. Chirag Falor (AIR 1)"
                  className="w-full px-3 py-2 rounded-xl bg-[#060c18] border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/60"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                  Bio / Persona Description
                </label>
                <textarea
                  rows={2}
                  value={newMemberDesc}
                  onChange={(e) => setNewMemberDesc(e.target.value)}
                  placeholder="e.g. Dedicated JEE topper, solving Pathfinder physics and advanced calculus daily."
                  className="w-full px-3 py-2 rounded-xl bg-[#060c18] border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/60"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                    Daily Goal (Hours)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    max="16"
                    value={newMemberHours}
                    onChange={(e) => setNewMemberHours(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#060c18] border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-500/60"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                    Favorite Subject
                  </label>
                  <select
                    value={newMemberSubject}
                    onChange={(e) =>
                      setNewMemberSubject(e.target.value as 'Physics' | 'Mathematics' | 'Chemistry')
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#060c18] border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-500/60"
                  >
                    <option value="Physics">Physics</option>
                    <option value="Mathematics">Mathematics</option>
                    <option value="Chemistry">Chemistry</option>
                  </select>
                </div>
              </div>

              {/* Photo Upload with Zoom Cropper */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                  Profile Picture
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-full overflow-hidden bg-[#060c18] border border-cyan-500/40 flex items-center justify-center text-white font-bold text-lg shrink-0">
                    {newMemberAvatar ? (
                      <img src={newMemberAvatar} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <span>{newMemberName ? newMemberName.charAt(0) : '?'}</span>
                    )}
                  </div>
                  <div className="flex-1">
                    <button
                      type="button"
                      onClick={() => fileInputNewRef.current?.click()}
                      className="px-3.5 py-2 rounded-xl bg-[#0b172e] hover:bg-cyan-950 border border-slate-700 text-xs font-bold text-cyan-300 flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <Upload size={14} /> Upload &amp; Frame Picture
                    </button>
                    <span className="text-[10px] text-slate-400 block mt-1">
                      Includes interactive zoom slider &amp; pan drag framing
                    </span>
                  </div>
                </div>
              </div>

              {/* Role */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                  Role
                </label>
                <div className="flex gap-2">
                  {(['Member', 'ADMIN', 'OWNER'] as const).map((r) => {
                    const isSelected = (!newMemberRole && r === 'Member') || newMemberRole === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setNewMemberRole(r === 'Member' ? undefined : r)}
                        className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          isSelected
                            ? r === 'OWNER'
                              ? 'bg-amber-500 text-slate-950 font-extrabold border-amber-400'
                              : r === 'ADMIN'
                              ? 'bg-blue-600 text-white font-extrabold border-blue-400'
                              : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                            : 'bg-[#060c18] text-slate-400 border-slate-800'
                        }`}
                      >
                        {r}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  Add Scholar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT HOURS MODAL */}
      {editingHoursMember && (
        <div className="dialog-overlay animate-fadeIn" style={{ zIndex: 120 }}>
          <div
            className="dialog-content rounded-2xl w-full max-w-sm p-5 border border-cyan-500/30 shadow-2xl"
            style={{ background: 'rgba(8, 18, 35, 0.96)', backdropFilter: 'blur(20px)' }}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Clock className="text-cyan-400" size={18} />
                <h3 className="text-sm font-bold text-white">
                  Edit Hours: {editingHoursMember.name.split(' ')[0]}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingHoursMember(null)}
                className="text-slate-400 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="my-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Hours (0-24)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="24"
                    value={editHoursVal}
                    onChange={(e) => setEditHoursVal(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#060c18] border border-slate-800 text-sm font-bold text-white text-center focus:outline-none focus:border-cyan-500/60 font-mono-timer"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Minutes (0-59)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={editMinsVal}
                    onChange={(e) => setEditMinsVal(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#060c18] border border-slate-800 text-sm font-bold text-white text-center focus:outline-none focus:border-cyan-500/60 font-mono-timer"
                  />
                </div>
              </div>

              <div className="flex gap-1.5">
                {[0, 120, 240, 360, 480].map((presetMins) => (
                  <button
                    key={presetMins}
                    type="button"
                    onClick={() => {
                      setEditHoursVal(String(Math.floor(presetMins / 60)));
                      setEditMinsVal(String(presetMins % 60));
                    }}
                    className="flex-1 py-1 rounded-lg bg-cyan-950/60 hover:bg-cyan-900 border border-slate-800 text-[10px] font-bold text-cyan-300 cursor-pointer"
                  >
                    {presetMins / 60}h
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditingHoursMember(null)}
                className="flex-1 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const h = parseInt(editHoursVal, 10) || 0;
                  const m = parseInt(editMinsVal, 10) || 0;
                  const total = Math.max(0, h * 60 + m);
                  onUpdateMemberHours(editingHoursMember.id, total);
                  showToast(
                    `${editingHoursMember.name.split(' ')[0]}'s hours updated to ${formatDurationHoursMinutes(total)}!`,
                    'success'
                  );
                  setEditingHoursMember(null);
                }}
                className="flex-1 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Save Hours
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: EDIT COINS MODAL */}
      {editingCoinsMember && (
        <div className="dialog-overlay animate-fadeIn" style={{ zIndex: 120 }}>
          <div
            className="dialog-content rounded-2xl w-full max-w-sm p-5 border border-amber-500/30 shadow-2xl"
            style={{ background: 'rgba(8, 18, 35, 0.96)', backdropFilter: 'blur(20px)' }}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Coins className="text-amber-400" size={18} />
                <h3 className="text-sm font-bold text-white">
                  Set Coins: {editingCoinsMember.name.split(' ')[0]}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingCoinsMember(null)}
                className="text-slate-400 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="my-4 space-y-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  SagaBWX Coins Balance
                </label>
                <input
                  type="number"
                  min="0"
                  value={editCoinsVal}
                  onChange={(e) => setEditCoinsVal(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#060c18] border border-slate-800 text-base font-bold text-amber-300 text-center focus:outline-none focus:border-amber-500/60 font-mono-timer"
                />
              </div>

              <div className="flex gap-1.5">
                {[0, 100, 250, 500].map((presetCoins) => (
                  <button
                    key={presetCoins}
                    type="button"
                    onClick={() => setEditCoinsVal(String(presetCoins))}
                    className="flex-1 py-1 rounded-lg bg-amber-950/50 hover:bg-amber-900/60 border border-slate-800 text-[10px] font-bold text-amber-300 cursor-pointer"
                  >
                    {presetCoins}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditingCoinsMember(null)}
                className="flex-1 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const val = Math.max(0, parseInt(editCoinsVal, 10) || 0);
                  onUpdateMemberCoins(editingCoinsMember.id, val);
                  showToast(
                    `${editingCoinsMember.name.split(' ')[0]}'s balance updated to ${val} coins!`,
                    'success'
                  );
                  setEditingCoinsMember(null);
                }}
                className="flex-1 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Save Coins
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: INTERACTIVE DP CROP & ZOOM ADJUSTER */}
      {cropTarget && (
        <PfpCropModal
          imageSrc={cropTarget.rawImageSrc}
          memberName={cropTarget.memberName}
          onClose={() => setCropTarget(null)}
          onApply={(croppedUrl) => {
            if (cropTarget.memberId) {
              onUpdateMemberAvatar(cropTarget.memberId, croppedUrl);
              showToast(`Updated photo for ${cropTarget.memberName}!`, 'success');
            } else {
              setNewMemberAvatar(croppedUrl);
              showToast('Photo framed and ready!', 'success');
            }
            setCropTarget(null);
          }}
        />
      )}

      {/* MODAL 5: START STUDYING MODAL */}
      {startTimerModalMember && (
        <div className="dialog-overlay animate-fadeIn" style={{ zIndex: 120 }}>
          <div
            className="dialog-content rounded-2xl w-full max-w-sm p-5 border border-cyan-500/30 shadow-2xl"
            style={{ background: 'rgba(8, 18, 35, 0.96)', backdropFilter: 'blur(20px)' }}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Play className="text-cyan-400" size={18} fill="currentColor" />
                <h3 className="text-sm font-bold text-white">
                  Start Session: {startTimerModalMember.name.split(' ')[0]}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setStartTimerModalMember(null)}
                className="text-slate-400 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3.5 my-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                  Select Subject
                </label>
                <select
                  value={startTimerSubject}
                  onChange={(e) => setStartTimerSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#060c18] border border-slate-800 text-xs text-white font-bold focus:outline-none focus:border-cyan-500/60 cursor-pointer"
                >
                  {PRESET_SUBJECTS.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                  Starting Elapsed Minutes
                </label>
                <input
                  type="number"
                  min="0"
                  max="180"
                  value={startTimerMins}
                  onChange={(e) => setStartTimerMins(Math.max(0, parseInt(e.target.value, 10) || 0))}
                  className="w-full px-3 py-2 rounded-xl bg-[#060c18] border border-slate-800 text-xs text-white font-bold focus:outline-none focus:border-cyan-500/60 font-mono-timer"
                />
                <span className="text-[10px] text-slate-400 block mt-1">
                  Will display: {startTimerSubject} • {startTimerMins}m (increments in real-time)
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStartTimerModalMember(null)}
                className="flex-1 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onStartMemberTimer(startTimerModalMember.id, startTimerSubject, startTimerMins);
                  showToast(
                    `Session started for ${startTimerModalMember.name}: ${startTimerSubject} • ${startTimerMins}m!`,
                    'success'
                  );
                  setStartTimerModalMember(null);
                }}
                className="flex-1 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Start Studying
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: CONFIRM REMOVE MEMBER */}
      {confirmRemoveMember && (
        <div className="dialog-overlay animate-fadeIn" style={{ zIndex: 120 }}>
          <div
            className="dialog-content rounded-2xl w-full max-w-sm p-5 border border-rose-500/35 shadow-2xl"
            style={{ background: 'rgba(8, 18, 35, 0.96)', backdropFilter: 'blur(20px)' }}
          >
            <div className="flex items-center gap-2 text-rose-400 mb-2">
              <AlertTriangle size={20} />
              <h3 className="text-sm font-bold text-white">Remove Scholar?</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Are you sure you want to remove <strong className="text-white">{confirmRemoveMember.name}</strong> from JEE Warriors? They will be removed from rankings and chat.
            </p>

            <div className="flex gap-2 mt-5">
              <button
                type="button"
                onClick={() => setConfirmRemoveMember(null)}
                className="flex-1 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onRemoveMember(confirmRemoveMember.id);
                  showToast(`${confirmRemoveMember.name} removed from roster`, 'warn');
                  setConfirmRemoveMember(null);
                }}
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                Yes, Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
