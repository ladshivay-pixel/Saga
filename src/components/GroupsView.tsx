import { useState, useRef, useEffect } from 'react';
import {
  KeyRound,
  Plus,
  User,
  Compass,
  Search,
  MessageSquare,
  MessageSquareOff,
  Play,
  Square,
  Users,
  ChevronLeft,
  ChevronDown,
  Pin,
  PinOff,
  Share2,
  AtSign,
  LogOut,
  EllipsisVertical,
  Trophy,
  Clock,
  Calendar,
  TrendingUp,
  Crown,
  Medal,
  Award,
  EyeOff,
  Coins,
  Check,
  X,
  Send,
  Paperclip,
  Smile,
  Reply,
  Trash2,
} from 'lucide-react';
import { GroupMember, GroupChatMessage, UserProfile } from '../types/index.ts';
import { formatDurationHoursMinutes } from '../utils/rules.ts';
import { lofiAudio } from '../utils/audio.ts';
import { MEMBER_PROFILES, parseActiveSessionMinutes, getMemberPersonality } from '../utils/aiSimulation.ts';
import confetti from 'canvas-confetti';

interface GroupsViewProps {
  user: UserProfile;
  members: GroupMember[];
  messages: GroupChatMessage[];
  onSendMessage: (text: string, replyTo?: { senderName: string; text: string }) => void;
  onStartTimer: () => void;
  onOpenMemberProfile: (member: GroupMember) => void;
  onBack: () => void;
  onNavigateToCasino?: (member?: GroupMember) => void;
  typingMember?: string | null;
  onGroupChatActive?: () => void;
  onDeleteMessage?: (id: string) => void;
  onEditMessage?: (id: string, newText: string) => void;
  onToggleReaction?: (msgId: string, emoji: string) => void;
  chatDisabled?: boolean;
  leaderboardDisabled?: boolean;
  onStopMemberTimer?: (memberId: string) => void;
}

interface GroupInfo {
  id: string;
  name: string;
  subject: string;
  memberCount: number;
  code: string;
  isGyanGuru?: boolean;
}

const DEFAULT_GROUPS: GroupInfo[] = [
  {
    id: 'grp-2',
    name: 'JEE Warriors 🔥',
    subject: 'JEE',
    memberCount: 13,
    code: 'SBX-XEGY',
  },
];

const EXPLORE_GROUPS: GroupInfo[] = [];

export default function GroupsView({
  user,
  members,
  messages,
  onSendMessage,
  onStartTimer,
  onOpenMemberProfile,
  onBack,
  onNavigateToCasino,
  typingMember,
  onGroupChatActive,
  onDeleteMessage,
  onEditMessage,
  onToggleReaction,
  chatDisabled = false,
  leaderboardDisabled = false,
  onStopMemberTimer,
}: GroupsViewProps) {
  // Navigation & View state: 'detail' | 'directory'
  const [currentView, setCurrentView] = useState<'detail' | 'directory'>('detail');
  const [selectedGroup, setSelectedGroup] = useState<GroupInfo>(DEFAULT_GROUPS[0]); // default JEE Warriors

  // Detail page states
  const [activeSectionTab, setActiveSectionTab] = useState<'leaderboard' | 'chat'>('leaderboard');
  const [leaderboardFilter, setLeaderboardFilter] = useState<'today' | 'yesterday' | 'week'>('today');
  const [isPinned, setIsPinned] = useState(true);
  const [showGroupSwitcher, setShowGroupSwitcher] = useState(false);
  const [showMobileMore, setShowMobileMore] = useState(false);

  // Directory page states
  const [directoryTab, setDirectoryTab] = useState<'my-groups' | 'explore'>('my-groups');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [myGroupsList, setMyGroupsList] = useState<GroupInfo[]>(DEFAULT_GROUPS);

  // Chat input & interaction states
  const [inputText, setInputText] = useState('');
  const [replyingTo, setReplyingTo] = useState<{ id?: string; senderName: string; text: string } | null>(null);
  const [loadEarlierFeedback, setLoadEarlierFeedback] = useState(false);
  const [fileAttachToast, setFileAttachToast] = useState<string | null>(null);
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
  const [localReactions, setLocalReactions] = useState<Record<string, Record<string, number>>>({});
  const [mentionsModalTab, setMentionsModalTab] = useState<'mentions' | 'replies'>('mentions');
  const [showEmojiPickerForMsg, setShowEmojiPickerForMsg] = useState<string | null>(null);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);

  const chatBottomRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Modals
  const [showShareModal, setShowShareModal] = useState(false);
  const [showMentionsModal, setShowMentionsModal] = useState(false);
  const [showJoinCodeModal, setShowJoinCodeModal] = useState(false);
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupSubject, setNewGroupSubject] = useState('JEE');
  const [copyCodeToast, setCopyCodeToast] = useState(false);
  const [showMentionMenu, setShowMentionMenu] = useState(false);
  const [mentionFilter, setMentionFilter] = useState('');

  // Scroll chat to bottom on new messages or tab switch
  useEffect(() => {
    if (activeSectionTab === 'chat' && !highlightedMsgId) {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeSectionTab, messages, highlightedMsgId]);

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim()) return;
    lofiAudio.playCoinSound();
    if (editingMsgId) {
      if (onEditMessage) {
        onEditMessage(editingMsgId, inputText.trim());
      }
      setEditingMsgId(null);
    } else {
      onSendMessage(
        inputText.trim(),
        replyingTo ? { senderName: replyingTo.senderName, text: replyingTo.text } : undefined
      );
    }
    setInputText('');
    setReplyingTo(null);
  };

  const handleJumpToMessage = (targetText: string, senderName: string) => {
    if (!targetText && !senderName) return;
    const cleanTarget = targetText.trim().toLowerCase();
    const found = messages.find((m) => {
      if (m.text && cleanTarget && m.text.toLowerCase().includes(cleanTarget.slice(0, 15))) return true;
      if (m.senderName && senderName && m.senderName.includes(senderName) && m.text?.toLowerCase().includes(cleanTarget.slice(0, 8))) return true;
      return false;
    });

    if (found) {
      const el = document.getElementById(found.id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedMsgId(found.id);
        setTimeout(() => setHighlightedMsgId(null), 2000);
      }
    }
  };

  const handleToggleReaction = (msgId: string, emoji: string) => {
    lofiAudio.playCoinSound();
    setLocalReactions((prev) => {
      const currentMsg = prev[msgId] || {};
      const currentCount = currentMsg[emoji] || 0;
      return {
        ...prev,
        [msgId]: {
          ...currentMsg,
          [emoji]: currentCount + 1,
        },
      };
    });
  };

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      lofiAudio.playCoinSound();
      setFileAttachToast(`Attached ${file.name}`);
      setTimeout(() => setFileAttachToast(null), 2500);
    }
  };

  const handleShareClick = () => {
    if (navigator.clipboard) {
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://sagabwx.app';
      navigator.clipboard.writeText(`${origin}/groups?join=${selectedGroup.code}`);
    }
    setShowShareModal(true);
  };

  const handleCopyCode = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(selectedGroup.code);
    }
    setCopyCodeToast(true);
    setTimeout(() => setCopyCodeToast(false), 2000);
  };

  const handleJoinWithCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;
    const cleanCode = joinCodeInput.trim().toUpperCase().replace('#', '');
    const found = [...myGroupsList, ...EXPLORE_GROUPS].find(
      (g) => g.code.toUpperCase() === cleanCode || g.code.toUpperCase() === `SBX-${cleanCode}`
    );
    if (found) {
      if (!myGroupsList.some((g) => g.id === found.id)) {
        setMyGroupsList((prev) => [...prev, found]);
      }
      setSelectedGroup(found);
      setCurrentView('detail');
    } else {
      const custom: GroupInfo = {
        id: `grp-${Date.now()}`,
        name: `Group #${cleanCode}`,
        subject: 'General',
        memberCount: 5,
        code: cleanCode.startsWith('SBX-') ? cleanCode : `SBX-${cleanCode}`,
      };
      setMyGroupsList((prev) => [...prev, custom]);
      setSelectedGroup(custom);
      setCurrentView('detail');
    }
    setShowJoinCodeModal(false);
    setJoinCodeInput('');
  };

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    const randomCode = `SBX-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const newGrp: GroupInfo = {
      id: `grp-${Date.now()}`,
      name: newGroupName.trim(),
      subject: newGroupSubject,
      memberCount: 1,
      code: randomCode,
    };
    setMyGroupsList((prev) => [...prev, newGrp]);
    setSelectedGroup(newGrp);
    setCurrentView('detail');
    setShowCreateGroupModal(false);
    setNewGroupName('');
    confetti({ particleCount: 35, spread: 60 });
  };

  // Sort members based on leaderboard filter with deterministic tiebreakers
  const sortedMembers = [...members].sort((a, b) => {
    const aVal =
      leaderboardFilter === 'today'
        ? a.todayMinutes
        : leaderboardFilter === 'yesterday'
        ? a.yesterdayMinutes
        : a.thisWeekMinutes;
    const bVal =
      leaderboardFilter === 'today'
        ? b.todayMinutes
        : leaderboardFilter === 'yesterday'
        ? b.yesterdayMinutes
        : b.thisWeekMinutes;
    if (bVal !== aVal) return bVal - aVal;

    const aStudying = a.studyingActivity ? 1 : 0;
    const bStudying = b.studyingActivity ? 1 : 0;
    if (bStudying !== aStudying) return bStudying - aStudying;

    const aSelf = a.isCurrentUser || a.id === user.id || a.id === 'user-me' ? 1 : 0;
    const bSelf = b.isCurrentUser || b.id === user.id || b.id === 'user-me' ? 1 : 0;
    if (bSelf !== aSelf) return bSelf - aSelf;

    const aTop = a.isTopper ? 1 : 0;
    const bTop = b.isTopper ? 1 : 0;
    if (bTop !== aTop) return bTop - aTop;

    const aOn = a.isOnline ? 1 : 0;
    const bOn = b.isOnline ? 1 : 0;
    if (bOn !== aOn) return bOn - aOn;

    return (b.coins || 0) - (a.coins || 0) || a.name.localeCompare(b.name);
  });

  // Filter groups in directory
  const currentGroupsPool = directoryTab === 'my-groups' ? myGroupsList : EXPLORE_GROUPS;
  const filteredGroups = currentGroupsPool.filter((g) => {
    const matchCategory =
      selectedCategory === 'All' ||
      g.subject.toLowerCase() === selectedCategory.toLowerCase() ||
      (selectedCategory === 'JEE' && g.subject.includes('JEE')) ||
      (selectedCategory === 'NEET' && g.subject.includes('NEET'));
    const matchSearch =
      !searchQuery.trim() ||
      g.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      g.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      g.code.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
  });

  // ==========================================
  // VIEW 1: GROUPS DIRECTORY (groups-page)
  // ==========================================
  if (currentView === 'directory') {
    return (
      <div className="groups-page">
        <header className="page-header">
          <div className="header-text-area">
            <div>
              <h1 className="page-title">Study Groups</h1>
              <p className="page-subtitle">Collaborate, focus, and learn together</p>
            </div>
            <div className="group-header-actions">
              <button
                type="button"
                onClick={() => setShowJoinCodeModal(true)}
                className="btn-secondary join-code-btn"
              >
                <KeyRound size={16} />
                <span>Join with Code</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCreateGroupModal(true)}
                className="btn-primary create-group-btn"
              >
                <Plus size={16} />
                <span>Create Group</span>
              </button>
            </div>
          </div>

          <div className="groups-tabs">
            <button
              type="button"
              onClick={() => setDirectoryTab('my-groups')}
              className={`tab-btn ${directoryTab === 'my-groups' ? 'active' : ''}`}
            >
              <User size={18} />
              My Groups
            </button>
            <button
              type="button"
              onClick={() => setDirectoryTab('explore')}
              className={`tab-btn ${directoryTab === 'explore' ? 'active' : ''}`}
            >
              <Compass size={18} />
              Explore Groups
            </button>
          </div>

          <div className="search-bar">
            <Search size={18} className="search-icon" />
            <input
              placeholder="Search your groups..."
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </header>

        <div className="categories">
          {['All', 'Physics', 'Maths', 'Chemistry', 'Biology', 'JEE', 'NEET'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`category-btn ${selectedCategory === cat ? 'active' : ''}`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="groups-grid">
          {/* Gyan Guru card - only on My Groups */}


          {/* Group cards */}
          {filteredGroups.map((grp) => (
            <div key={grp.id} className="group-card">
              <div className="group-card-header">
                <span className="group-subject">{grp.subject}</span>
                <span className="group-members">
                  <Users size={14} />
                  {grp.memberCount}
                </span>
              </div>
              <h3 className="group-name">{grp.name}</h3>
              <button
                type="button"
                onClick={() => {
                  setSelectedGroup(grp);
                  setCurrentView('detail');
                }}
                className="join-btn entered"
              >
                <Play size={16} fill="currentColor" />
                ENTER GROUP
              </button>
            </div>
          ))}
        </div>

        {/* Join Code Modal */}
        {showJoinCodeModal && (
          <div className="dialog-overlay">
            <div className="dialog-content">
              <div className="dialog-header">
                <div className="dialog-icon info">
                  <KeyRound size={22} />
                </div>
                <div>
                  <h3 className="dialog-title">Join Study Group</h3>
                  <p className="dialog-subtitle">Enter the invite code provided by your peers.</p>
                </div>
              </div>
              <form onSubmit={handleJoinWithCode}>
                <div className="py-3">
                  <input
                    type="text"
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value)}
                    placeholder="e.g. #SBX-XEGY"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#091527] border border-[#1b345a] text-white text-sm focus:outline-hidden focus:border-cyan-400 font-mono-timer uppercase tracking-wider"
                    autoFocus
                  />
                </div>
                <div className="dialog-footer">
                  <button
                    type="button"
                    onClick={() => setShowJoinCodeModal(false)}
                    className="dialog-btn cancel"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="dialog-btn confirm primary">
                    Join Group
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Create Group Modal */}
        {showCreateGroupModal && (
          <div className="dialog-overlay">
            <div className="dialog-content">
              <div className="dialog-header">
                <div className="dialog-icon success">
                  <Plus size={22} />
                </div>
                <div>
                  <h3 className="dialog-title">Create Study Group</h3>
                  <p className="dialog-subtitle">Start a focused study sanctuary with your friends.</p>
                </div>
              </div>
              <form onSubmit={handleCreateGroup}>
                <div className="space-y-3 py-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Group Name</label>
                    <input
                      type="text"
                      value={newGroupName}
                      onChange={(e) => setNewGroupName(e.target.value)}
                      placeholder="e.g. 100 Percentile JEE 2026 🔥"
                      className="w-full px-4 py-2.5 rounded-xl bg-[#091527] border border-[#1b345a] text-white text-sm focus:outline-hidden focus:border-cyan-400"
                      required
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Target Subject / Exam</label>
                    <select
                      value={newGroupSubject}
                      onChange={(e) => setNewGroupSubject(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-[#091527] border border-[#1b345a] text-white text-sm focus:outline-hidden focus:border-cyan-400"
                    >
                      <option value="JEE">JEE Mains / Advanced</option>
                      <option value="NEET">NEET Medical</option>
                      <option value="Physics">Physics</option>
                      <option value="Chemistry">Chemistry</option>
                      <option value="Maths">Mathematics</option>
                      <option value="Biology">Biology</option>
                    </select>
                  </div>
                </div>
                <div className="dialog-footer">
                  <button
                    type="button"
                    onClick={() => setShowCreateGroupModal(false)}
                    className="dialog-btn cancel"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="dialog-btn confirm primary">
                    Create & Enter
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // VIEW 2: GROUP DETAIL (group-detail-page)
  // ==========================================
  return (
    <div className="group-detail-page flex-1 flex flex-col min-h-0 h-full overflow-hidden">
      {/* Group Header */}
      <header className="group-header">
        <div className="header-left">
          <button
            type="button"
            className="back-btn"
            onClick={() => setCurrentView('directory')}
            title="Back to Study Groups directory"
          >
            <ChevronLeft size={20} />
          </button>

          <div className="group-title-block">
            <div
              className="group-title-row group-title-switchable"
              title="Click to switch group"
              onClick={() => setShowGroupSwitcher((prev) => !prev)}
            >
              <h1 className="group-title">{selectedGroup.name}</h1>
              <ChevronDown size={15} className="group-title-chevron" />
            </div>

            {/* Quick group switcher dropdown */}
            {showGroupSwitcher && (
              <div className="absolute top-14 left-10 z-50 w-72 pwx-glass-card rounded-2xl p-2 border border-[#1c3963] shadow-2xl space-y-1">
                <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-[#142642]">
                  Switch Active Group
                </div>
                {myGroupsList.map((grp) => (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => {
                      setSelectedGroup(grp);
                      setShowGroupSwitcher(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition-colors ${
                      selectedGroup.id === grp.id
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                        : 'text-slate-300 hover:bg-[#0e1d35]'
                    }`}
                  >
                    <span className="truncate">{grp.name}</span>
                    <span className="text-[10px] text-slate-400 shrink-0">{grp.memberCount} members</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setShowGroupSwitcher(false);
                    setCurrentView('directory');
                  }}
                  className="w-full text-center px-3 py-1.5 text-xs text-cyan-400 hover:text-cyan-300 font-semibold border-t border-[#142642] pt-2"
                >
                  Browse all groups →
                </button>
              </div>
            )}

            <div className="group-meta-row">
              <span className="group-meta-item group-meta-subject">{selectedGroup.subject}</span>
              <span className="group-meta-dot">•</span>
              <span className="group-meta-item group-meta-members">{members.length} members</span>
              <span className="group-meta-dot">•</span>
              <span
                className="group-meta-item group-meta-code cursor-pointer"
                title="Click to copy code"
                onClick={handleCopyCode}
              >
                #{selectedGroup.code}
                {copyCodeToast && <span className="ml-1 text-emerald-400 font-bold text-[10px]">(Copied!)</span>}
              </span>
              <span className="group-meta-dot">•</span>
              <span
                className="group-meta-item group-meta-chat-coin"
                style={{ color: 'rgb(52, 211, 153)', fontWeight: 600, fontSize: '0.72rem' }}
              >
                🎉 Free Chat
              </span>
            </div>
          </div>
        </div>

        <div className="header-actions">
          {/* Pin/Unpin */}
          <button
            type="button"
            onClick={() => setIsPinned((prev) => !prev)}
            className="btn-secondary desktop-header-btn"
            title={isPinned ? 'Unpin this group' : 'Pin this group'}
            style={
              isPinned
                ? {
                    color: 'rgb(0, 240, 255)',
                    borderColor: 'rgba(0, 240, 255, 0.4)',
                    background: 'rgba(0, 240, 255, 0.1)',
                  }
                : undefined
            }
          >
            {isPinned ? <PinOff size={16} /> : <Pin size={16} />}
            <span>{isPinned ? 'Unpin' : 'Pin'}</span>
          </button>

          {/* Share */}
          <button
            type="button"
            onClick={handleShareClick}
            className="btn-secondary desktop-header-btn share-btn"
            title="Copy Share Link & Code"
          >
            <Share2 size={16} />
            <span>Share</span>
          </button>

          {/* Mentions */}
          <button
            type="button"
            onClick={() => setShowMentionsModal(true)}
            className="btn-secondary mentions-header-btn desktop-header-btn has-mentions"
            title="11 mentions & replies for you"
          >
            <AtSign size={16} />
            <span className="mentions-btn-label">Mentions</span>
            <span className="mentions-header-badge">11</span>
          </button>

          {/* Start Timer */}
          <button
            type="button"
            onClick={onStartTimer}
            className="btn-primary timer-btn"
            title="Start Group Timer"
          >
            <Play size={16} fill="currentColor" />
            <span>Start Timer</span>
          </button>

          {/* Leave Group */}
          <button
            type="button"
            onClick={() => setCurrentView('directory')}
            className="btn-leave-group desktop-header-btn"
            aria-label="Leave Group"
            title="Back to directory"
          >
            <LogOut size={16} />
          </button>

          {/* Mobile more button */}
          <div className="mobile-header-more-wrapper relative">
            <button
              type="button"
              onClick={() => setShowMobileMore((prev) => !prev)}
              className="mobile-header-more-btn"
              title="More options"
            >
              <EllipsisVertical size={18} />
            </button>
            {showMobileMore && (
              <div className="absolute right-0 top-10 z-50 w-48 pwx-glass-card rounded-2xl p-2 border border-[#1b345a] shadow-xl space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsPinned((prev) => !prev);
                    setShowMobileMore(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs text-slate-300 hover:bg-[#0d1d36] flex items-center gap-2"
                >
                  <Pin size={14} />
                  <span>{isPinned ? 'Unpin Group' : 'Pin Group'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleShareClick();
                    setShowMobileMore(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs text-slate-300 hover:bg-[#0d1d36] flex items-center gap-2"
                >
                  <Share2 size={14} />
                  <span>Share Group</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMentionsModal(true);
                    setShowMobileMore(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs text-slate-300 hover:bg-[#0d1d36] flex items-center justify-between"
                >
                  <div className="flex items-center gap-2">
                    <AtSign size={14} />
                    <span>@ Mentions</span>
                  </div>
                  <span className="mentions-header-badge" style={{ position: 'static' }}>11</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMobileMore(false);
                    setCurrentView('directory');
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs text-red-400 hover:bg-red-950/30 flex items-center gap-2"
                >
                  <LogOut size={14} />
                  <span>Leave Group</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Group Section Tabs: Leaderboard vs Group Chat */}
      <div className="group-section-tabs shrink-0 mb-3">
        <button
          type="button"
          onClick={() => setActiveSectionTab('leaderboard')}
          className={`group-section-tab-btn ${activeSectionTab === 'leaderboard' ? 'active' : ''}`}
        >
          <Trophy size={14} />
          <span>Leaderboard</span>
          <span className="section-tab-badge">{members.length}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveSectionTab('chat');
            onGroupChatActive?.();
          }}
          className={`group-section-tab-btn ${activeSectionTab === 'chat' ? 'active' : ''}`}
        >
          <MessageSquare size={14} />
          <span>Group Chat</span>
        </button>
      </div>

      {/* Main Group Content */}
      <div className="group-content flex-1 flex flex-col min-h-0 overflow-hidden">
        {/* TAB A: LEADERBOARD SECTION (Exact class structure & styling match) */}
        {activeSectionTab === 'leaderboard' && (
          <div className="leaderboard-section active-view-section">
            {leaderboardDisabled ? (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-center gap-3 my-auto">
                <div className="w-16 h-16 rounded-2xl bg-cyan-950/40 border border-cyan-500/30 text-cyan-400 flex items-center justify-center shadow-lg shadow-cyan-950/40">
                  <EyeOff size={32} />
                </div>
                <h4 className="text-base font-bold text-white tracking-tight">Leaderboard is hidden by Admin</h4>
                <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
                  Focus on your own study goals! Group rankings are temporarily paused by the administrator.
                </p>
              </div>
            ) : (
              <>
                <div className="lb-tabs">
                  <button
                    type="button"
                    onClick={() => setLeaderboardFilter('today')}
                    className={`lb-tab ${leaderboardFilter === 'today' ? 'active' : ''}`}
                  >
                    <Clock size={13} />
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setLeaderboardFilter('yesterday')}
                    className={`lb-tab ${leaderboardFilter === 'yesterday' ? 'active' : ''}`}
                  >
                    <Calendar size={13} />
                    Yesterday
                  </button>
                  <button
                    type="button"
                    onClick={() => setLeaderboardFilter('week')}
                    className={`lb-tab ${leaderboardFilter === 'week' ? 'active' : ''}`}
                  >
                    <TrendingUp size={13} />
                    This Week
                  </button>
                </div>

                <div className="members-list">
                  {sortedMembers.map((member, index) => {
                    const rank = index + 1;
                    const isCurrentUser =
                      member.isCurrentUser || member.id === user.id || member.id === 'user-me';
                    const minutes =
                      leaderboardFilter === 'today'
                        ? member.todayMinutes
                        : leaderboardFilter === 'yesterday'
                        ? member.yesterdayMinutes
                        : member.thisWeekMinutes;
                    const isStudying = Boolean(member.studyingActivity);
                    const manualDelta = member.manualTimeAdded || 0;
                    const isTopThree = rank <= 3;
                    const topRankClass = isTopThree ? `top-rank rank-premium-${rank}` : '';
                    const avatarSrc = isCurrentUser && user.avatarUrl ? user.avatarUrl : member.avatar;
                    const avatarInitial = (member.name.replace(/^[\p{Emoji}\s\p{P}]+/u, '').trim()[0] || member.name.charAt(0) || 'P').toUpperCase();
                    const personality = !isCurrentUser ? getMemberPersonality(member) : null;
                    const capHours = personality ? Math.round((personality.maxDailyMinutes / 60) * 10) / 10 : 0;

                    return (
                      <div
                        key={member.id || `mem-${index}`}
                        onClick={() => onOpenMemberProfile(member)}
                        className={`member-row ${topRankClass} ${isStudying ? 'is-studying-live' : ''}`}
                      >
                        <div className="member-card-main-line">
                          <div className="member-rank">
                            {rank === 1 ? (
                              <span className="rank-medal rank-premium-1-icon">
                                <Crown size={20} />
                              </span>
                            ) : rank === 2 ? (
                              <span className="rank-medal rank-premium-2-icon">
                                <Medal size={20} />
                              </span>
                            ) : rank === 3 ? (
                              <span className="rank-medal rank-premium-3-icon">
                                <Award size={20} />
                              </span>
                            ) : (
                              <span className="rank-num">{rank}</span>
                            )}
                          </div>

                          <div className="member-avatar-wrapper">
                            <div className="member-avatar">
                              {avatarSrc ? (
                                <img
                                  alt="Profile"
                                  referrerPolicy="no-referrer"
                                  src={avatarSrc}
                                  style={{
                                    width: '100%',
                                    height: '100%',
                                    borderRadius: '50%',
                                    objectFit: 'cover',
                                  }}
                                  onError={(e) => {
                                    const img = e.currentTarget as HTMLImageElement;
                                    img.style.display = 'none';
                                    const fallback = img.nextElementSibling as HTMLElement | null;
                                    if (fallback) fallback.style.display = 'flex';
                                  }}
                                />
                              ) : null}
                              <span
                                style={{
                                  display: avatarSrc ? 'none' : 'flex',
                                  width: '100%',
                                  height: '100%',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                {avatarInitial}
                              </span>
                            </div>
                          </div>

                          <div className="member-info">
                            <span className="member-name">
                              <span className={isTopThree ? `rank-premium-${rank}-text` : ''}>
                                {isCurrentUser ? user.name : member.name}
                              </span>
                              {isCurrentUser && <span className="you-tag">you</span>}
                              {member.isTopper && (
                                <span
                                  style={{
                                    background: 'rgba(245, 158, 11, 0.16)',
                                    color: 'rgb(251, 191, 36)',
                                    border: '1px solid rgba(245, 158, 11, 0.35)',
                                    fontSize: '9px',
                                    fontWeight: 800,
                                    padding: '1px 5px',
                                    borderRadius: '4px',
                                    marginLeft: '6px',
                                  }}
                                >
                                  TOPPER
                                </span>
                              )}
                              {member.role === 'ADMIN' && (
                                <span
                                  style={{
                                    background: 'rgb(59, 130, 246)',
                                    color: 'rgb(255, 255, 255)',
                                    fontSize: '10px',
                                    fontWeight: 800,
                                    padding: '1px 5px',
                                    borderRadius: '4px',
                                    marginLeft: '6px',
                                  }}
                                >
                                  ADMIN
                                </span>
                              )}
                              {member.role === 'OWNER' && (
                                <span
                                  style={{
                                    background: 'rgb(245, 158, 11)',
                                    color: 'rgb(0, 0, 0)',
                                    fontSize: '10px',
                                    fontWeight: 800,
                                    padding: '1px 5px',
                                    borderRadius: '4px',
                                    marginLeft: '6px',
                                  }}
                                >
                                  OWNER
                                </span>
                              )}
                            </span>
                            {isStudying && (
                              <div className="desktop-activity-badge-wrap">
                                <div
                                  className="member-activity-badge"
                                  title={`Studying ${member.studyingActivity}`}
                                >
                                  <div className="activity-pulse-ring" />
                                  <span className="activity-text">{member.studyingActivity}</span>
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="member-time-col">
                            <span
                              className={`member-time ${minutes > 0 ? 'has-time' : ''}`}
                              style={{ fontSize: '16px', fontWeight: 'bold' }}
                            >
                              {formatDurationHoursMinutes(minutes)}
                            </span>
                            {leaderboardFilter === 'today' && manualDelta !== 0 && (
                              <div className="member-manual-time">
                                <span
                                  className={`manual-chip ${manualDelta > 0 ? 'add' : 'sub'}`}
                                  title={
                                    manualDelta > 0
                                      ? `${formatDurationHoursMinutes(manualDelta)} manual time added`
                                      : `${formatDurationHoursMinutes(Math.abs(manualDelta))} study time removed`
                                  }
                                >
                                  {manualDelta > 0
                                    ? `+${formatDurationHoursMinutes(manualDelta)}`
                                    : `-${formatDurationHoursMinutes(Math.abs(manualDelta))}`}
                                </span>
                              </div>
                            )}
                          </div>

                          {isStudying && (
                            <div className="member-card-sub-line">
                              <div
                                className="member-activity-badge"
                                title={`Studying ${member.studyingActivity}`}
                              >
                                <div className="activity-pulse-ring" />
                                <span className="activity-text">{member.studyingActivity}</span>
                              </div>
                            </div>
                          )}

                          <div
                            className="member-actions-area"
                            style={{ display: 'flex', gap: '4px', alignItems: 'center', flexShrink: 0 }}
                          >
                            <button
                              type="button"
                              className={`member-wager-coin-btn ${isCurrentUser ? 'is-self' : 'can-wager'}`}
                              title={
                                isCurrentUser
                                  ? 'Your SagaBWX Coins'
                                  : `Bet SagaBWX Coins against ${member.name} in Study Casino`
                              }
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!isCurrentUser) {
                                  onNavigateToCasino?.(member);
                                }
                              }}
                            >
                              <Coins size={13} className="coin-icon" />
                              <span className="coin-val">{member.coins}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB B: GROUP CHAT SECTION */}
        {activeSectionTab === 'chat' && (
          <div className="chat-section active-view-section flex-1 flex flex-col min-h-0 overflow-hidden">
            {/* Active now header bar */}
            <div className="chat-live-members-bar shrink-0">
              <div className="live-members-title">
                <div className="activity-pulse-ring" style={{ width: 6, height: 6 }} />
                <span>Active Now</span>
              </div>
              <div className="live-members-list">
                {(() => {
                  const activeNowMembers = members.filter((m) => m.isOnline && !m.studyingActivity);
                  const displayMembers = activeNowMembers.length > 0 
                    ? activeNowMembers 
                    : members.filter((m) => !m.isCurrentUser).slice(0, 6);

                  return displayMembers.map((m) => {
                    const isSelf = m.isCurrentUser || m.id === user.id || m.id === 'user-me';
                    const avatarSrc = isSelf && user.avatarUrl ? user.avatarUrl : m.avatar;
                    const displayName = isSelf ? `${user.name} (You)` : m.name;

                    return (
                      <div
                        key={m.id}
                        className="live-member-chip cursor-pointer hover:border-cyan-400/80 transition-all group"
                        title={isSelf ? 'You are active in chat' : `Active now! Click to chat with ${displayName}`}
                        onClick={() => {
                          if (!isSelf) {
                            const tag = `@${m.name.split(' ')[0]} `;
                            setInputText((prev) => (prev.startsWith(tag) ? prev : `${tag}${prev}`));
                            setReplyingTo({
                              senderName: m.name,
                              text: `Direct talk with ${displayName} (Active in chat)`,
                            });
                            textareaRef.current?.focus();
                          } else {
                            onOpenMemberProfile(m);
                          }
                        }}
                      >
                        <div className="live-member-avatar">
                          {avatarSrc ? (
                            <img
                              alt={m.name}
                              referrerPolicy="no-referrer"
                              src={avatarSrc}
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).style.display = 'none';
                              }}
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-cyan-700 text-white font-bold text-xs rounded-full">
                              {m.name.charAt(0)}
                            </div>
                          )}
                        </div>
                        <span className="live-member-name">{displayName}</span>
                        {!isSelf && (
                          <span
                            className="ml-1 text-[9px] text-cyan-400 opacity-60 hover:opacity-100 p-0.5"
                            title={`View ${displayName}'s Profile`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenMemberProfile(m);
                            }}
                          >
                            <User size={10} />
                          </span>
                        )}
                      </div>
                    );
                  });
                })()}
              </div>
            </div>

            {/* Chat Messages */}
            <div className="chat-messages flex-1 min-h-0 overflow-y-auto">
              {/* Load Earlier Messages Button */}
              <div className="load-earlier-messages-wrap">
                <button
                  type="button"
                  className="load-earlier-messages-btn"
                  onClick={() => {
                    setLoadEarlierFeedback(true);
                    setTimeout(() => setLoadEarlierFeedback(false), 2200);
                  }}
                >
                  <Clock size={13} />
                  <span>
                    {loadEarlierFeedback
                      ? 'All earlier messages loaded'
                      : 'Load earlier messages (148 more)'}
                  </span>
                </button>
              </div>

              {/* Admin Chat Disabled Notice */}
              {chatDisabled && (
                <div className="mx-4 my-2 p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 flex items-center justify-between text-xs text-rose-200 shadow-md">
                  <div className="flex items-center gap-2">
                    <MessageSquareOff size={16} className="text-rose-400 shrink-0" />
                    <span>
                      <strong>Group Chat Disabled by Admin.</strong> Sending new messages is currently paused.
                    </span>
                  </div>
                </div>
              )}

              {/* Date Separator */}
              <div className="chat-date-separator">
                <span className="chat-date-badge flex items-center gap-1.5">
                  <Calendar size={12} /> Today
                </span>
              </div>

              {messages.map((msg) => {
                if (msg.isSystem) {
                  return (
                    <div key={msg.id} id={msg.id} className="system-message-wrapper">
                      <div className="system-message-content">
                        <span className="system-text">
                          {msg.systemText ||
                            '🛡️ Honesty Alert: Punjabii dubre aa gye oyeeee🕺 removed 25 minutes of accidental study time.\nReason: Got distracted / used phone'}
                        </span>
                        <span className="system-message-time" title={msg.timestamp}>
                          {msg.timestamp}
                        </span>
                      </div>
                    </div>
                  );
                }

                const isMe =
                  msg.isMe ||
                  msg.senderId === user.id ||
                  msg.senderId === 'user-me' ||
                  msg.senderName === 'Shiv Sagá 𝅘𝅥𝅮';

                const combinedReactions = { ...msg.reactions, ...(localReactions[msg.id] || {}) };
                const senderNick = isMe
                  ? user.name
                  : MEMBER_PROFILES[msg.senderName]?.shortName || msg.senderName;
                const displaySenderAvatar = isMe
                  ? user.avatarUrl || msg.senderAvatar
                  : msg.senderAvatar;
                const escapedUserName = user.name
                  .replace(/&/g, '&amp;')
                  .replace(/</g, '&lt;')
                  .replace(/>/g, '&gt;');
                const renderedMsgText = msg.text.replace(
                  /@Shiv Sagá (?:𝅘𝅥𝅮|🎵)/g,
                  `@${escapedUserName}`
                );


                const handleSenderClick = () => {
                  const targetMember = isMe
                    ? members.find((m) => m.isCurrentUser || m.id === user.id || m.id === 'user-me')
                    : members.find((m) => m.id === msg.senderId || m.name === msg.senderName);
                  if (targetMember) {
                    onOpenMemberProfile(targetMember);
                  } else {
                    // Fallback only if member is truly missing from simulation
                    onOpenMemberProfile({
                      id: msg.senderId || `m-chat-${msg.senderName}`,
                      name: msg.senderName,
                      avatar: msg.senderAvatar || '',
                      role: msg.role,
                      todayMinutes: 0,
                      yesterdayMinutes: 0,
                      thisWeekMinutes: 0,
                      coins: 0,
                      isOnline: false,
                    });
                  }
                };

                const isBeingRepliedTo = replyingTo?.id === msg.id;

                return (
                  <div
                    key={msg.id}
                    id={msg.id}
                    className={`message-bubble-wrapper ${isMe ? 'me' : 'them'} ${
                      msg.grouped ? 'grouped' : ''
                    } ${msg.mentionsMe ? 'is-mention-to-me' : ''} ${
                      isBeingRepliedTo ? 'is-being-replied-to' : ''
                    } group relative`}
                  >
                    <div
                      className="msg-avatar-col cursor-pointer hover:opacity-85 transition-opacity"
                      onClick={handleSenderClick}
                      title={`View ${senderNick}'s profile`}
                    >
                      {msg.grouped ? (
                        <div className="msg-avatar-spacer" />
                      ) : displaySenderAvatar ? (
                        <img
                          alt={senderNick}
                          className="msg-avatar"
                          referrerPolicy="no-referrer"
                          src={displaySenderAvatar}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                            const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                            if (fallback) fallback.style.display = 'flex';
                          }}
                        />
                      ) : (
                        <div className="msg-avatar msg-avatar-fallback">
                          {msg.avatarFallback || senderNick.charAt(0) || 'P'}
                        </div>
                      )}
                    </div>

                    <div className="msg-content-col">
                      {!msg.grouped && !isMe && (
                        <span
                          className="message-sender cursor-pointer hover:text-cyan-400 transition-colors"
                          onClick={handleSenderClick}
                          title={`View ${msg.senderName}'s profile`}
                        >
                          {msg.senderName}
                          {msg.role === 'ADMIN' && (
                            <span
                              style={{
                                background: 'rgb(59, 130, 246)',
                                color: 'rgb(255, 255, 255)',
                                fontSize: '10px',
                                fontWeight: 800,
                                padding: '1px 5px',
                                borderRadius: '4px',
                                marginLeft: '6px',
                              }}
                            >
                              ADMIN
                            </span>
                          )}
                          {msg.role === 'OWNER' && (
                            <span
                              style={{
                                background: 'rgb(245, 158, 11)',
                                color: 'rgb(0, 0, 0)',
                                fontSize: '10px',
                                fontWeight: 800,
                                padding: '1px 5px',
                                borderRadius: '4px',
                                marginLeft: '6px',
                              }}
                            >
                              OWNER
                            </span>
                          )}
                        </span>
                      )}

                      <div className="message-bubble-row relative">
                        <div className="message-bubble-swipe-wrap">
                          <div
                            className="swipe-reply-cue"
                            style={{
                              opacity: 0,
                              transform: 'translateY(-50%) translateX(0px) scale(0.6)',
                            }}
                          >
                            <Reply size={15} />
                          </div>

                          <div
                            className={`message-bubble ${isMe ? 'me' : 'them'} ${
                              msg.mentionsMe ? 'mention-highlight-bubble' : ''
                            } ${highlightedMsgId === msg.id ? 'jump-highlight' : ''}`}
                            style={{
                              transform: 'translateX(0px)',
                              transition:
                                'transform 0.22s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                            }}
                          >
                            {msg.replyTo && (
                              <div
                                className="quoted-reply-card cursor-pointer"
                                title="Click to jump to quoted message"
                                onClick={() =>
                                  handleJumpToMessage(
                                    msg.replyTo?.text || '',
                                    msg.replyTo?.senderName || ''
                                  )
                                }
                              >
                                <div className="quote-accent-bar" />
                                <div className="quote-content">
                                  <div className="quote-header">
                                    <Reply size={11} className="quote-reply-icon rotate-180" />
                                    <span className="quote-sender">
                                      {msg.replyTo.senderName === 'Shiv Sagá 𝅘𝅥𝅮' ||
                                      msg.replyTo.senderName === 'Shiv Sagá 🎵'
                                        ? user.name
                                        : msg.replyTo.senderName}
                                    </span>
                                  </div>
                                  <p className="quote-text">
                                    {msg.replyTo.text.replace(/@Shiv Sagá (?:𝅘𝅥𝅮|🎵)/g, `@${user.name}`)}
                                  </p>
                                </div>
                              </div>
                            )}

                            <div className="message-content">
                              {msg.mentionsMe && (
                                <div className="msg-mention-badge">
                                  <AtSign size={10} />
                                  <span>Mentioned you</span>
                                </div>
                              )}

                              <div
                                className="message-text-body"
                                dangerouslySetInnerHTML={{ __html: renderedMsgText }}
                              />

                              <div className="message-meta-footer">
                                {msg.isEdited && <span className="edited-tag">(edited)</span>}
                                <span className="message-time" title={msg.timestamp}>
                                  {msg.timestamp}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Floating Action Menu Bar on Message Hover / Desktop */}
                        <div className={`absolute top-0 ${isMe ? 'right-full mr-2' : 'left-full ml-2'} hidden group-hover:flex items-center gap-1 bg-[#0b1626] border border-[#1b345a] shadow-xl rounded-xl p-1 z-30 opacity-90 hover:opacity-100 transition-all`}>
                          {/* Reactions dropdown */}
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => setShowEmojiPickerForMsg((prev) => (prev === msg.id ? null : msg.id))}
                              className="p-1.5 rounded-lg text-slate-300 hover:text-cyan-400 hover:bg-[#11233f] transition-colors"
                              title="React to message"
                            >
                              <Smile size={14} />
                            </button>

                            {showEmojiPickerForMsg === msg.id && (
                              <div className="absolute bottom-full left-0 mb-1 flex items-center gap-1 bg-[#091426] border border-cyan-500/40 p-1.5 rounded-full shadow-2xl z-50">
                                {['👍', '❤️', '😂', '😭', '😮', '🙏', '🔥', '🎉', '💪'].map((emoji) => (
                                  <button
                                    key={emoji}
                                    type="button"
                                    onClick={() => handleToggleReaction(msg.id, emoji)}
                                    className="p-1 hover:scale-125 transition-transform text-sm"
                                  >
                                    {emoji}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Reply button */}
                          <button
                            type="button"
                            onClick={() => {
                              setReplyingTo({
                                id: msg.id,
                                senderName: isMe ? user.name : msg.senderName,
                                text: msg.text.replace(/<[^>]+>/g, ''),
                              });
                              textareaRef.current?.focus();
                            }}
                            className="p-1.5 rounded-lg text-slate-300 hover:text-cyan-400 hover:bg-[#11233f] transition-colors"
                            title="Reply to message"
                          >
                            <Reply size={14} />
                          </button>

                          {/* Copy button */}
                          <button
                            type="button"
                            onClick={() => {
                              if (navigator.clipboard) {
                                navigator.clipboard.writeText(msg.text.replace(/<[^>]+>/g, ''));
                              }
                            }}
                            className="p-1.5 rounded-lg text-slate-300 hover:text-cyan-400 hover:bg-[#11233f] transition-colors"
                            title="Copy text"
                          >
                            <Paperclip size={14} />
                          </button>

                          {/* Edit button for User's own messages */}
                          {isMe && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingMsgId(msg.id);
                                setInputText(msg.text.replace(/<[^>]+>/g, ''));
                                textareaRef.current?.focus();
                              }}
                              className="p-1.5 rounded-lg text-amber-400 hover:bg-[#11233f] transition-colors"
                              title="Edit your message"
                            >
                              <Plus size={14} className="rotate-45" />
                            </button>
                          )}

                          {/* Delete button (for own messages or admin) */}
                          <button
                            type="button"
                            onClick={() => {
                              if (onDeleteMessage) {
                                onDeleteMessage(msg.id);
                              }
                            }}
                            className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-950/40 hover:text-rose-200 transition-colors"
                            title="Delete message"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      {/* Interactive Reaction & Action Bar below bubble */}
                      <div className={`msg-reactions-list ${isMe ? 'me' : 'them'} flex items-center flex-wrap gap-1 mt-1`}>
                        {/* Reaction Badges */}
                        {Object.entries(combinedReactions).map(([emoji, count]) => (
                          <button
                            key={emoji}
                            type="button"
                            className="reaction-badge cursor-pointer hover:scale-105 active:scale-95 transition-transform"
                            title={`Toggle ${emoji} reaction (${count})`}
                            onClick={() => handleToggleReaction(msg.id, emoji)}
                          >
                            <span className="reaction-emoji">{emoji}</span>
                            <span className="reaction-count">{count}</span>
                          </button>
                        ))}

                        {/* Quick Emoji Reaction (+) button */}
                        <div className="relative">
                          <button
                            type="button"
                            className="reaction-badge cursor-pointer opacity-80 hover:opacity-100 hover:text-cyan-300 transition-colors"
                            title="Add reaction"
                            onClick={() => setShowEmojiPickerForMsg((prev) => (prev === msg.id ? null : msg.id))}
                          >
                            <Smile size={12} className="text-slate-400" />
                          </button>

                          {showEmojiPickerForMsg === msg.id && (
                            <div className="absolute bottom-full left-0 mb-1 flex items-center gap-1 bg-[#091426] border border-cyan-500/40 p-1.5 rounded-full shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150">
                              {['🔥', '❤️', '😂', '💀', '👍', '👏', '🎉', '💯', '😮'].map((emoji) => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => {
                                    handleToggleReaction(msg.id, emoji);
                                    setShowEmojiPickerForMsg(null);
                                  }}
                                  className="p-1 hover:scale-130 transition-transform text-sm cursor-pointer"
                                  title={`React with ${emoji}`}
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Quick Reply button */}
                        <button
                          type="button"
                          className="reaction-badge cursor-pointer opacity-80 hover:opacity-100 hover:text-cyan-300 transition-colors"
                          title="Reply to message"
                          onClick={() => {
                            setReplyingTo({
                              id: msg.id,
                              senderName: isMe ? user.name : msg.senderName,
                              text: msg.text.replace(/<[^>]+>/g, ''),
                            });
                            textareaRef.current?.focus();
                          }}
                        >
                          <Reply size={12} className="text-slate-400" />
                          <span className="text-[10px] ml-0.5">Reply</span>
                        </button>

                        {/* Quick Delete button */}
                        <button
                          type="button"
                          className="reaction-badge cursor-pointer opacity-70 hover:opacity-100 hover:text-rose-400 hover:border-rose-500/40 transition-colors"
                          title="Delete message"
                          onClick={() => {
                            if (onDeleteMessage) {
                              onDeleteMessage(msg.id);
                            }
                          }}
                        >
                          <Trash2 size={11} className="text-rose-400" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={chatBottomRef} />
            </div>

            {/* Editing message banner */}
            {editingMsgId && (
              <div
                className="chat-replying-bar flex items-center justify-between px-3 py-1.5 text-xs border-t border-amber-500/40"
                style={{ background: 'rgba(245, 158, 11, 0.12)' }}
              >
                <div className="flex items-center gap-2 truncate">
                  <span className="text-amber-400 font-bold shrink-0">✏️ Editing message:</span>
                  <span className="text-slate-200 truncate italic">{inputText}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingMsgId(null);
                    setInputText('');
                  }}
                  className="p-1 text-slate-400 hover:text-white cursor-pointer"
                  title="Cancel edit"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            {/* Replying banner UI */}
            {replyingTo && !editingMsgId && (
              <div className="chat-reply-bar-container">
                <div className="chat-reply-bar-inner">
                  <div className="chat-reply-accent-bar" />
                  <div className="chat-reply-icon-box">
                    <Reply size={15} className="rotate-180" />
                  </div>
                  <div className="chat-reply-info truncate">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-medium text-slate-400">Replying to</span>
                      <strong className="text-xs font-bold text-cyan-300">
                        {replyingTo.senderName}
                      </strong>
                      {replyingTo.senderName.includes('Punjabii') && (
                        <span className="px-1.5 py-0.2 bg-blue-600 text-[9px] font-bold text-white rounded">ADMIN</span>
                      )}
                      {replyingTo.senderName.includes('Captain') && (
                        <span className="px-1.5 py-0.2 bg-blue-600 text-[9px] font-bold text-white rounded">ADMIN</span>
                      )}
                      {replyingTo.senderName.includes('Gourav') && (
                        <span className="px-1.5 py-0.2 bg-amber-500 text-[9px] font-bold text-black rounded">OWNER</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-200 truncate italic">
                      "{replyingTo.text}"
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyingTo(null)}
                    className="chat-reply-cancel-btn"
                    title="Cancel reply (Esc)"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>
            )}

            {/* File attach feedback toast */}
            {fileAttachToast && (
              <div className="text-[11px] text-cyan-400 px-3 py-1 bg-cyan-950/40 border-t border-cyan-800/40 flex items-center gap-1.5">
                <Paperclip size={12} />
                <span>{fileAttachToast}</span>
              </div>
            )}

            {/* Dynamic Typing Indicator */}
            {typingMember && (
              <div className="typing-indicator-container">
                <span className="typing-text">{typingMember} is typing</span>
                <div className="typing-dots">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            )}

            {/* Mention Dropdown Popover */}
            {showMentionMenu && (
              <div
                className="absolute bottom-full left-0 right-0 mb-2 max-h-56 overflow-y-auto rounded-xl bg-[#0b1528] border border-cyan-500/40 shadow-2xl p-2 z-50 backdrop-blur-md"
              >
                <div className="flex items-center justify-between px-2 py-1 mb-1 border-b border-cyan-900/40 text-[11px] font-semibold text-cyan-300">
                  <span className="flex items-center gap-1">
                    <AtSign size={12} /> Tag any member to call them to chat instantly! ⚡
                  </span>
                  <span className="text-[10px] text-slate-400">Click to tag</span>
                </div>
                {members
                  .filter((m) => !m.isCurrentUser)
                  .filter((m) => {
                    if (!mentionFilter) return true;
                    return m.name.toLowerCase().includes(mentionFilter.toLowerCase());
                  })
                  .map((m) => {
                    const isStudying = Boolean(m.studyingActivity);
                    const canChatNow = m.isOnline && !isStudying;

                    return (
                      <div
                        key={m.id}
                        className="flex items-center justify-between p-2 rounded-lg hover:bg-cyan-950/60 cursor-pointer transition-colors"
                        onClick={() => {
                          const tag = `@${m.name.split(' ')[0]} `;
                          setInputText((prev) => {
                            if (prev.includes('@')) {
                              return prev.replace(/@[a-zA-Z0-9_]*$/, tag);
                            }
                            return `${prev}${tag}`;
                          });
                          setShowMentionMenu(false);
                          textareaRef.current?.focus();
                        }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="relative w-7 h-7 shrink-0 rounded-full overflow-hidden bg-cyan-800 flex items-center justify-center text-white font-bold text-xs">
                            {m.avatar ? (
                              <img src={m.avatar} alt={m.name} className="w-full h-full object-cover" />
                            ) : (
                              m.name.charAt(0)
                            )}
                          </div>
                          <div className="truncate">
                            <div className="text-xs font-semibold text-slate-200 truncate flex items-center gap-1.5">
                              {m.name}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {isStudying
                                ? `📚 ${m.studyingActivity} (tag to call)`
                                : canChatNow
                                ? '🟢 Active Now in Chat'
                                : '⚪ Offline (tag to call)'}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 text-[10px] font-medium px-2 py-0.5 rounded-full">
                          <span className="text-cyan-400 bg-cyan-950 border border-cyan-800/60 font-semibold px-2 py-0.5 rounded-full">
                            Instant Reply ⚡
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}

            {/* Chat Input Bar */}
            <form onSubmit={handleSend} className={`chat-input-area ${replyingTo ? 'is-replying ring-1 ring-cyan-400/50' : ''}`} style={{ position: 'relative' }}>
              <input
                accept="image/*,application/pdf"
                type="file"
                ref={fileInputRef}
                style={{ display: 'none' }}
                onChange={handleFileAttach}
              />
              <button
                type="button"
                className="attach-btn"
                title="Attach Image or PDF (Max 5MB)"
                disabled={chatDisabled}
                onClick={() => fileInputRef.current?.click()}
              >
                <Paperclip size={19} />
              </button>
              <button
                type="button"
                className="attach-btn text-cyan-400 hover:text-cyan-300"
                title="Tag / Mention a member (@)"
                disabled={chatDisabled}
                onClick={() => {
                  if (chatDisabled) return;
                  setShowMentionMenu((prev) => !prev);
                  setMentionFilter('');
                }}
              >
                <AtSign size={18} />
              </button>
              <textarea
                ref={textareaRef}
                disabled={chatDisabled}
                value={inputText}
                onChange={(e) => {
                  const val = e.target.value;
                  setInputText(val);
                  const lastWord = val.split(/\s+/).pop() || '';
                  if (lastWord.startsWith('@')) {
                    setShowMentionMenu(true);
                    setMentionFilter(lastWord.slice(1));
                  } else if (showMentionMenu && !val.includes('@')) {
                    setShowMentionMenu(false);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    if (replyingTo) {
                      setReplyingTo(null);
                    }
                    if (showMentionMenu) {
                      setShowMentionMenu(false);
                    }
                  } else if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    setShowMentionMenu(false);
                    handleSend();
                  }
                }}
                placeholder={
                  chatDisabled
                    ? 'Group chat is disabled by Admin.'
                    : replyingTo
                    ? `Replying to @${replyingTo.senderName.split(' ')[0]}... (Esc to cancel)`
                    : 'Send a message… (Type @ to call anyone! 🎉)'
                }
                rows={1}
                className={`chat-textarea ${chatDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
              />
              <button
                type="button"
                className="chat-coin-indicator free-mode"
                title={`Chat is Free! Your SagaBWX Coins: ${user.coins}`}
              >
                <Coins size={13} />
                <span>{user.coins} • Free</span>
              </button>
              <button
                type="submit"
                disabled={chatDisabled || !inputText.trim()}
                className={`send-btn ${chatDisabled ? 'opacity-40 cursor-not-allowed' : ''}`}
                title={chatDisabled ? 'Chat disabled by Admin' : 'Send message'}
              >
                <Send size={17} />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* MODAL: Group Link Copied */}
      {showShareModal && (
        <div className="dialog-overlay">
          <div className="dialog-content">
            <div className="dialog-header">
              <div className="dialog-icon success">
                <Check size={22} />
              </div>
              <div>
                <h3 className="dialog-title">Group Link Copied!</h3>
                <p className="dialog-subtitle">Group invite link copied to clipboard.</p>
              </div>
            </div>
            <div className="py-3 text-xs text-slate-300 space-y-2">
              <div
                className="p-3 rounded-xl break-all font-mono-timer text-cyan-400"
                style={{ background: 'rgba(0, 0, 0, 0.4)', border: '1px solid rgba(0, 212, 255, 0.3)' }}
              >
                {(typeof window !== 'undefined' ? window.location.origin : 'https://sagabwx.app')}/groups?join={selectedGroup.code}
              </div>
              <p className="text-slate-400">
                Group Code: <strong className="text-white font-mono-timer">{selectedGroup.code}</strong>
              </p>
            </div>
            <div className="dialog-footer">
              <button
                type="button"
                onClick={() => setShowShareModal(false)}
                className="dialog-btn confirm primary"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: @ Mentions For You */}
      {showMentionsModal && (
        <div className="dialog-overlay">
          <div className="dialog-content" style={{ maxWidth: '480px' }}>
            <div className="flex items-center justify-between pb-3 border-b border-[#142642]">
              <div className="flex items-center gap-2">
                <div
                  className="p-2 rounded-xl"
                  style={{
                    background: 'rgba(245, 158, 11, 0.15)',
                    color: 'rgb(251, 191, 36)',
                    border: '1px solid rgba(245, 158, 11, 0.4)',
                  }}
                >
                  <AtSign size={18} />
                </div>
                <div>
                  <h3 className="dialog-title text-sm font-bold text-white">@ Mentions for you</h3>
                  <p className="text-[11px] text-slate-400">11 mentions &amp; replies in this group</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowMentionsModal(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-2 my-4 p-1 rounded-xl bg-[#071120] border border-[#162945] text-xs">
              <button
                type="button"
                onClick={() => setMentionsModalTab('mentions')}
                className={`flex-1 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                  mentionsModalTab === 'mentions'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                @ @Mentions 1
              </button>
              <button
                type="button"
                onClick={() => setMentionsModalTab('replies')}
                className={`flex-1 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                  mentionsModalTab === 'replies'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                ↳ Replies 10
              </button>
            </div>

            {/* Body */}
            <div className="max-h-[380px] overflow-y-auto space-y-2.5 pr-1">
              {mentionsModalTab === 'mentions' ? (
                <div
                  onClick={() => {
                    setShowMentionsModal(false);
                    setActiveSectionTab('chat');
                    setTimeout(() => {
                      const el = document.getElementById('msg-FpjTOAfMDsp2ctLtWysJ');
                      if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        setHighlightedMsgId('msg-FpjTOAfMDsp2ctLtWysJ');
                        setTimeout(() => setHighlightedMsgId(null), 2000);
                      }
                    }, 100);
                  }}
                  className="p-3.5 rounded-2xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/15 transition-all cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-cyan-600 text-white font-bold flex items-center justify-center text-[11px]">
                        P
                      </div>
                      <span className="font-bold text-slate-100 flex items-center gap-1">
                        Punjabii dubre aa gye oyeeee🕺
                        <span className="bg-blue-600 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded">
                          ADMIN
                        </span>
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400">Today, 6:18 pm</span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    aj itne sherr dherrr kyu hai @Gourav Saini ,@Captain Self-Sabotage😮‍💨 ,@Kavya Rai{' '}
                    <span className="text-amber-400 bg-amber-500/20 font-bold px-1 rounded">
                      @{user.name}
                    </span>{' '}
                    kdihr ho ??? @Seraphic 🌸 didi tum bas chat karne atee ho kya ?
                  </p>

                  <div className="flex items-center justify-between text-[11px] pt-1 border-t border-amber-500/20 text-amber-300">
                    <span className="flex items-center gap-1 font-semibold">
                      <AtSign size={11} /> Mentioned in JEE Warriors 🔥
                    </span>
                    <span className="text-cyan-400 font-bold hover:underline">
                      Jump to message →
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {[
                    {
                      id: 'msg-c5hrjhak2boxADtqusAx',
                      author: 'Punjabii dubre aa gye oyeeee🕺',
                      badge: 'ADMIN',
                      text: 'mere se kar le',
                      replyTarget: `${user.name}: sorry abhi to nhi kar pauga`,
                      time: 'Today, 3:33 pm',
                    },
                    {
                      id: 'msg-7A45UxbSfaTThaI1ULim',
                      author: 'Sneha Yadav',
                      text: 'aye aye segreant , shivay aap karoge ?',
                      replyTarget: 'Punjabii dubre: warrior mindset on top',
                      time: 'Today, 3:32 pm',
                    },
                    {
                      id: 'msg-kKJEyKEm1MtA7OcZ1DKq',
                      author: 'Sneha Yadav',
                      text: 'chalo theek hai but 50 50 wala 12 hr sprint okie ?',
                      replyTarget: 'Punjabii dubre: sneha tum',
                      time: 'Today, 3:33 pm',
                    },
                    {
                      id: 'msg-7nZDkXyUbXEZf0pOro9Z',
                      author: 'Punjabii dubre aa gye oyeeee🕺',
                      badge: 'ADMIN',
                      text: 'ready to face defeat because i am invincible ( angrezi on top XD )',
                      replyTarget: 'Sneha: chalo theek hai but 50 50 wala',
                      time: 'Today, 3:34 pm',
                    },
                    {
                      id: 'msg-nMuM4kORgTnNXsnPFBhH',
                      author: 'Captain Self-Sabotage😮‍💨',
                      badge: 'ADMIN',
                      text: "Kam padhta hu taaki tum jaiso ko seat mil jaaye. You won't understand my sacrifices 🥀",
                      replyTarget: 'Punjabii dubre: aj itne sherr dherrr kyu hai',
                      time: 'Today, 6:22 pm',
                    },
                  ].map((r) => (
                    <div
                      key={r.id}
                      onClick={() => {
                        setShowMentionsModal(false);
                        setActiveSectionTab('chat');
                        setTimeout(() => {
                          const el = document.getElementById(r.id);
                          if (el) {
                            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            setHighlightedMsgId(r.id);
                            setTimeout(() => setHighlightedMsgId(null), 2000);
                          }
                        }, 100);
                      }}
                      className="p-3 rounded-xl border border-[#1b345a] bg-[#0c182c] hover:bg-[#10203a] transition-all cursor-pointer space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-200 flex items-center gap-1">
                          {r.author}
                          {r.badge && (
                            <span className="bg-blue-600 text-white text-[9px] font-extrabold px-1 rounded">
                              {r.badge}
                            </span>
                          )}
                        </span>
                        <span className="text-[10px] text-slate-400">{r.time}</span>
                      </div>
                      <div className="text-[10.5px] text-slate-400 bg-black/30 px-2 py-0.5 rounded border-l-2 border-cyan-500 truncate">
                        ↳ {r.replyTarget}
                      </div>
                      <p className="text-xs text-slate-200">{r.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="dialog-footer pt-3 border-t border-[#142642]">
              <button
                type="button"
                onClick={() => setShowMentionsModal(false)}
                className="dialog-btn cancel"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
