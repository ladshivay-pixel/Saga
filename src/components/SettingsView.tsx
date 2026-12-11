import { useState, useRef, useEffect } from 'react';
import {
  User,
  Target,
  Palette,
  Check,
  ImagePlus,
  Music,
  Upload,
  Shield,
  Smartphone,
  RefreshCw,
  Download,
  TriangleAlert,
  Trash2,
  LogOut,
  Save,
  X,
} from 'lucide-react';
import { UserProfile, AccentTheme } from '../types/index.ts';
import { lofiAudio } from '../utils/audio.ts';
import confetti from 'canvas-confetti';

interface SettingsViewProps {
  user: UserProfile;
  onUpdateUser: (updated: Partial<UserProfile>) => void;
  onClearData: () => void;
  onSignOut?: () => void;
  onExportBackup?: () => void;
  onImportBackup?: (rawJson: string) => { ok: boolean; error?: string; summary?: string };
}

interface CustomTrack {
  id: string;
  name: string;
  url: string;
}

export default function SettingsView({
  user,
  onUpdateUser,
  onClearData,
  onSignOut,
  onExportBackup,
  onImportBackup,
}: SettingsViewProps) {
  const [displayName, setDisplayName] = useState<string>(user.name);
  useEffect(() => {
    setDisplayName(user.name);
  }, [user.name]);
  const [weeklyGoal, setWeeklyGoal] = useState<number>(user.weeklyGoalHours || 60);
  const [accentTheme, setAccentTheme] = useState<AccentTheme>(user.accentTheme || 'cyber-cyan');
  const [wallpaper, setWallpaper] = useState<string>(user.wallpaper || 'Atmospheric Minimalist');
  const [companion, setCompanion] = useState<'Rohan' | 'Aria'>(user.studyCompanion || 'Rohan');

  // Privacy toggles
  const [showStudyActivity, setShowStudyActivity] = useState<boolean>(
    user.privacy?.showStudyActivity ?? false
  );
  const [appearInRankings, setAppearInRankings] = useState<boolean>(
    user.privacy?.appearInRankings ?? false
  );
  const [showProfilePicture, setShowProfilePicture] = useState<boolean>(
    user.privacy?.showProfilePicture ?? true
  );

  // Custom music list state
  const [customTracks, setCustomTracks] = useState<CustomTrack[]>([]);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const wallpaperInputRef = useRef<HTMLInputElement>(null);
  const backupFileInputRef = useRef<HTMLInputElement>(null);

  // Status feedback states
  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [updateStatus, setUpdateStatus] = useState<string | null>(null);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState<boolean>(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<boolean>(false);
  const [backupNotice, setBackupNotice] = useState<{ text: string; ok: boolean } | null>(null);

  // Save display name
  const handleSaveDisplayName = () => {
    if (!displayName.trim()) return;
    onUpdateUser({ name: displayName.trim() });
    lofiAudio.playCoinSound();
    confetti({ particleCount: 30, spread: 45, origin: { y: 0.6 } });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  // Slider change
  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    setWeeklyGoal(val);
    onUpdateUser({ weeklyGoalHours: val });
  };

  // Accent theme selection
  const handleSelectAccent = (theme: AccentTheme) => {
    setAccentTheme(theme);
    onUpdateUser({ accentTheme: theme });
    lofiAudio.playCoinSound();
  };

  // Wallpaper selection
  const handleSelectWallpaper = (name: string) => {
    setWallpaper(name);
    onUpdateUser({ wallpaper: name });
    lofiAudio.playCoinSound();
  };

  // Local wallpaper upload
  const handleWallpaperUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const url = event.target?.result as string;
      setWallpaper(url);
      onUpdateUser({ wallpaper: url });
      lofiAudio.playCoinSound();
    };
    reader.readAsDataURL(file);
  };

  // Study companion selection
  const handleSelectCompanion = (comp: 'Rohan' | 'Aria') => {
    setCompanion(comp);
    onUpdateUser({ studyCompanion: comp });
    lofiAudio.playCoinSound();
  };

  // Audio files upload
  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newTracks: CustomTrack[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const url = URL.createObjectURL(f);
      newTracks.push({
        id: `track-${Date.now()}-${i}`,
        name: f.name.replace(/\.[^/.]+$/, ''),
        url,
      });
    }

    setCustomTracks((prev) => [...prev, ...newTracks]);
    lofiAudio.playCoinSound();
  };

  const handleRemoveTrack = (id: string) => {
    setCustomTracks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleTogglePrivacy = (
    key: 'showStudyActivity' | 'appearInRankings' | 'showProfilePicture',
    curr: boolean
  ) => {
    const next = !curr;
    if (key === 'showStudyActivity') setShowStudyActivity(next);
    if (key === 'appearInRankings') setAppearInRankings(next);
    if (key === 'showProfilePicture') setShowProfilePicture(next);

    onUpdateUser({
      privacy: {
        showStudyActivity: key === 'showStudyActivity' ? next : showStudyActivity,
        appearInRankings: key === 'appearInRankings' ? next : appearInRankings,
        showProfilePicture: key === 'showProfilePicture' ? next : showProfilePicture,
      },
    });
  };

  // Check update simulation
  const handleCheckUpdate = () => {
    setIsCheckingUpdate(true);
    setTimeout(() => {
      setIsCheckingUpdate(false);
      setUpdateStatus('Latest version v1.0.11 (Build 12) is installed.');
      setTimeout(() => setUpdateStatus(null), 3500);
    }, 900);
  };

  // Download APK
  const handleDownloadApk = () => {
    setUpdateStatus('SagaBWX APK (v1.0.11 - 18.4 MB) build link is queued for download.');
    setTimeout(() => setUpdateStatus(null), 4000);
  };

  return (
    <div className="settings-page">
      {/* Settings Hero */}
      <div className="settings-hero">
        <h1 className="settings-title">Settings</h1>
        <p className="settings-subtitle">Manage your account, appearance, and privacy.</p>
      </div>

      {/* 1. Profile Settings */}
      <div className="settings-section">
        <div className="settings-section-header">
          <h2 className="settings-section-title">
            <User className="section-icon" size={20} aria-hidden="true" />
            Profile Settings
          </h2>
          <p className="settings-section-sub">Update your display name</p>
        </div>
        <div className="settings-section-body">
          <div className="settings-row">
            <img
              alt="avatar"
              className="settings-avatar"
              referrerPolicy="no-referrer"
              src={user.avatarUrl}
            />
            <div className="settings-field-group">
              <label className="settings-label">Display Name</label>
              <div className="settings-input-row">
                <input
                  className="settings-input"
                  placeholder="Your name"
                  maxLength={30}
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveDisplayName();
                  }}
                />
                <button
                  type="button"
                  className={`settings-save-btn ${isSaved ? 'saved' : ''}`}
                  onClick={handleSaveDisplayName}
                >
                  {isSaved ? (
                    <>
                      <Check size={16} aria-hidden="true" />
                      Saved
                    </>
                  ) : (
                    <>
                      <Save size={16} aria-hidden="true" />
                      Save
                    </>
                  )}
                </button>
              </div>
              <p className="settings-hint">This name appears in leaderboards and group chat.</p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Weekly Goal */}
      <div className="settings-section">
        <div className="settings-section-header">
          <h2 className="settings-section-title">
            <Target className="section-icon" size={20} aria-hidden="true" />
            Weekly Goal
          </h2>
          <p className="settings-section-sub">Set how many hours you want to study each week</p>
        </div>
        <div className="settings-section-body">
          <div className="settings-goal-row">
            <div className="goal-display">
              <span className="goal-hrs">{weeklyGoal}</span>
              <span className="goal-label">hours / week</span>
            </div>
            <input
              min={1}
              max={60}
              className="settings-slider"
              type="range"
              value={weeklyGoal}
              onChange={handleSliderChange}
            />
            <div className="slider-labels">
              <span>1h</span>
              <span>30h</span>
              <span>60h</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Appearance */}
      <div className="settings-section">
        <div className="settings-section-header">
          <h2 className="settings-section-title">
            <Palette className="section-icon" size={20} aria-hidden="true" />
            Appearance
          </h2>
          <p className="settings-section-sub">
            Choose your accent color &amp; custom background wallpaper
          </p>
        </div>
        <div className="settings-section-body">
          {/* Accent Theme */}
          <div className="appearance-subheading">Accent Color Theme</div>
          <div className="accent-grid">
            <button
              type="button"
              className={`accent-chip ${accentTheme === 'cyber-cyan' ? 'active' : ''}`}
              style={{
                background: 'linear-gradient(135deg, rgb(0, 212, 255), rgb(0, 96, 255))',
              }}
              onClick={() => handleSelectAccent('cyber-cyan')}
            >
              {accentTheme === 'cyber-cyan' && (
                <Check size={16} className="accent-check" aria-hidden="true" />
              )}
              <span className="accent-label">Cyber Cyan</span>
            </button>
            <button
              type="button"
              className={`accent-chip ${accentTheme === 'neon-purple' ? 'active' : ''}`}
              style={{
                background: 'linear-gradient(135deg, rgb(168, 85, 247), rgb(124, 58, 237))',
              }}
              onClick={() => handleSelectAccent('neon-purple')}
            >
              {accentTheme === 'neon-purple' && (
                <Check size={16} className="accent-check" aria-hidden="true" />
              )}
              <span className="accent-label">Neon Purple</span>
            </button>
            <button
              type="button"
              className={`accent-chip ${accentTheme === 'emerald' ? 'active' : ''}`}
              style={{
                background: 'linear-gradient(135deg, rgb(16, 185, 129), rgb(5, 150, 105))',
              }}
              onClick={() => handleSelectAccent('emerald')}
            >
              {accentTheme === 'emerald' && (
                <Check size={16} className="accent-check" aria-hidden="true" />
              )}
              <span className="accent-label">Emerald</span>
            </button>
            <button
              type="button"
              className={`accent-chip ${accentTheme === 'rose' ? 'active' : ''}`}
              style={{
                background: 'linear-gradient(135deg, rgb(251, 113, 133), rgb(225, 29, 72))',
              }}
              onClick={() => handleSelectAccent('rose')}
            >
              {accentTheme === 'rose' && (
                <Check size={16} className="accent-check" aria-hidden="true" />
              )}
              <span className="accent-label">Rose</span>
            </button>
          </div>

          {/* Wallpapers */}
          <div className="appearance-subheading" style={{ marginTop: '1.75rem' }}>
            App Background Wallpaper
          </div>
          <div className="wallpaper-grid">
            {/* 1. Atmospheric Minimal */}
            <button
              type="button"
              className={`wallpaper-card ${
                wallpaper === 'Atmospheric Minimalist' || wallpaper === '/background/3.jpeg'
                  ? 'active'
                  : ''
              }`}
              onClick={() => handleSelectWallpaper('Atmospheric Minimalist')}
            >
              <div className="wallpaper-preview">
                <img alt="Atmospheric Minimal (Default)" src="/background/3.jpeg" />
                {(wallpaper === 'Atmospheric Minimalist' ||
                  wallpaper === '/background/3.jpeg') && (
                  <div className="wallpaper-selected-overlay">
                    <Check size={20} aria-hidden="true" />
                  </div>
                )}
              </div>
              <span className="wallpaper-name">Atmospheric Minimal (Default)</span>
            </button>

            {/* 2. Cosmic Dark */}
            <button
              type="button"
              className={`wallpaper-card ${wallpaper === 'Cosmic Dark' ? 'active' : ''}`}
              onClick={() => handleSelectWallpaper('Cosmic Dark')}
            >
              <div className="wallpaper-preview">
                <div className="default-cosmic-preview"></div>
                {wallpaper === 'Cosmic Dark' && (
                  <div className="wallpaper-selected-overlay">
                    <Check size={20} aria-hidden="true" />
                  </div>
                )}
              </div>
              <span className="wallpaper-name">Cosmic Dark</span>
            </button>

            {/* 3. Cyber Neon Grid */}
            <button
              type="button"
              className={`wallpaper-card ${wallpaper === 'Cyber Neon Grid' ? 'active' : ''}`}
              onClick={() => handleSelectWallpaper('Cyber Neon Grid')}
            >
              <div className="wallpaper-preview">
                <img alt="Cyber Neon Grid" src="/background/1.jpeg" />
                {wallpaper === 'Cyber Neon Grid' && (
                  <div className="wallpaper-selected-overlay">
                    <Check size={20} aria-hidden="true" />
                  </div>
                )}
              </div>
              <span className="wallpaper-name">Cyber Neon Grid</span>
            </button>

            {/* 4. Deep Focus Nebula */}
            <button
              type="button"
              className={`wallpaper-card ${wallpaper === 'Deep Focus Nebula' ? 'active' : ''}`}
              onClick={() => handleSelectWallpaper('Deep Focus Nebula')}
            >
              <div className="wallpaper-preview">
                <img alt="Deep Focus Nebula" src="/background/2.jpeg" />
                {wallpaper === 'Deep Focus Nebula' && (
                  <div className="wallpaper-selected-overlay">
                    <Check size={20} aria-hidden="true" />
                  </div>
                )}
              </div>
              <span className="wallpaper-name">Deep Focus Nebula</span>
            </button>

            {/* 5. Midnight Galaxy */}
            <button
              type="button"
              className={`wallpaper-card ${wallpaper === 'Midnight Galaxy' ? 'active' : ''}`}
              onClick={() => handleSelectWallpaper('Midnight Galaxy')}
            >
              <div className="wallpaper-preview">
                <img alt="Midnight Galaxy" src="/background/4.jpeg" />
                {wallpaper === 'Midnight Galaxy' && (
                  <div className="wallpaper-selected-overlay">
                    <Check size={20} aria-hidden="true" />
                  </div>
                )}
              </div>
              <span className="wallpaper-name">Midnight Galaxy</span>
            </button>

            {/* 6. Custom Local Upload */}
            <button
              type="button"
              className={`wallpaper-card ${
                wallpaper.startsWith('data:') ? 'active' : ''
              }`}
              onClick={() => wallpaperInputRef.current?.click()}
            >
              <div
                className="wallpaper-preview"
                style={{
                  background: 'rgb(17, 24, 39)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {wallpaper.startsWith('data:') ? (
                  <>
                    <img alt="Custom Wallpaper" src={wallpaper} />
                    <div className="wallpaper-selected-overlay">
                      <Check size={20} aria-hidden="true" />
                    </div>
                  </>
                ) : (
                  <>
                    <ImagePlus size={24} stroke="#9ca3af" aria-hidden="true" />
                    <div style={{ fontSize: '10px', color: 'rgb(156, 163, 175)', marginTop: '4px' }}>
                      Upload Local
                    </div>
                  </>
                )}
              </div>
              <span className="wallpaper-name">Custom (Local)</span>
            </button>
            <input
              ref={wallpaperInputRef}
              accept="image/*"
              type="file"
              style={{ display: 'none' }}
              onChange={handleWallpaperUpload}
            />
          </div>

          {/* Study Companion */}
          <div className="appearance-subheading" style={{ marginTop: '1.75rem' }}>
            Study Companion
          </div>
          <div className="companion-grid">
            <button
              type="button"
              className={`companion-chip ${companion === 'Rohan' ? 'active' : ''}`}
              onClick={() => handleSelectCompanion('Rohan')}
            >
              Rohan
              {companion === 'Rohan' && <Check size={18} aria-hidden="true" />}
            </button>
            <button
              type="button"
              className={`companion-chip ${companion === 'Aria' ? 'active' : ''}`}
              onClick={() => handleSelectCompanion('Aria')}
            >
              Aria
              {companion === 'Aria' && <Check size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>

      {/* 4. Custom Music */}
      <div className="settings-section">
        <div className="settings-section-header">
          <h2 className="settings-section-title">
            <Music className="section-icon" size={20} aria-hidden="true" />
            Custom Music
          </h2>
          <p className="settings-section-sub">
            Upload your own songs for the study timer (saved locally)
          </p>
        </div>
        <div className="settings-section-body">
          <div className="custom-music-section">
            <div className="music-list">
              {customTracks.length === 0 ? (
                <p className="settings-hint">
                  No custom songs uploaded yet. They will play during your timer.
                </p>
              ) : (
                customTracks.map((t) => (
                  <div
                    key={t.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      borderRadius: '8px',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                    }}
                  >
                    <span style={{ fontSize: '13px', color: '#e2e8f0', fontWeight: 600 }}>
                      🎵 {t.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTrack(t.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#f87171',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
            <button
              type="button"
              className="music-upload-btn"
              onClick={() => audioInputRef.current?.click()}
            >
              <Upload size={16} aria-hidden="true" />
              Upload Audio Files
            </button>
            <input
              ref={audioInputRef}
              accept="audio/*"
              multiple
              type="file"
              style={{ display: 'none' }}
              onChange={handleAudioUpload}
            />
          </div>
        </div>
      </div>


      {/* 6. Privacy */}
      <div className="settings-section">
        <div className="settings-section-header">
          <h2 className="settings-section-title">
            <Shield className="section-icon" size={20} aria-hidden="true" />
            Privacy
          </h2>
          <p className="settings-section-sub">Control what others can see about you</p>
        </div>
        <div className="settings-section-body">
          <div className="settings-toggles">
            <div className="toggle-row">
              <div className="toggle-info">
                <span className="toggle-label">Show Study Activity</span>
                <span className="toggle-desc">Let group members see when you're studying</span>
              </div>
              <button
                type="button"
                className={`toggle ${showStudyActivity ? 'on' : ''}`}
                onClick={() => handleTogglePrivacy('showStudyActivity', showStudyActivity)}
              >
                <span className="toggle-thumb"></span>
              </button>
            </div>
            <div className="toggle-row">
              <div className="toggle-info">
                <span className="toggle-label">Appear in Rankings</span>
                <span className="toggle-desc">Show your name on public leaderboards</span>
              </div>
              <button
                type="button"
                className={`toggle ${appearInRankings ? 'on' : ''}`}
                onClick={() => handleTogglePrivacy('appearInRankings', appearInRankings)}
              >
                <span className="toggle-thumb"></span>
              </button>
            </div>
            <div className="toggle-row">
              <div className="toggle-info">
                <span className="toggle-label">Show Profile Picture</span>
                <span className="toggle-desc">Display your profile avatar to other users</span>
              </div>
              <button
                type="button"
                className={`toggle ${showProfilePicture ? 'on' : ''}`}
                onClick={() => handleTogglePrivacy('showProfilePicture', showProfilePicture)}
              >
                <span className="toggle-thumb"></span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 7. App Version & Updates */}
      <div className="settings-section">
        <div className="settings-section-header">
          <h2 className="settings-section-title">
            <Smartphone className="section-icon" size={20} aria-hidden="true" />
            App Version &amp; Updates
          </h2>
          <p className="settings-section-sub">Direct APK &amp; in-app updates</p>
        </div>
        <div className="settings-section-body">
          <div className="toggle-row" style={{ flexWrap: 'wrap', gap: '12px' }}>
            <div className="toggle-info">
              <span className="toggle-label">SagaBWX Android App</span>
              <span className="toggle-desc">
                Current Version: v1.0.11 (Build 12)
                {updateStatus && (
                  <span style={{ display: 'block', color: '#38bdf8', marginTop: '3px' }}>
                    {updateStatus}
                  </span>
                )}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="settings-save-btn"
                style={{ padding: '8px 14px', fontSize: '13px' }}
                onClick={handleCheckUpdate}
                disabled={isCheckingUpdate}
              >
                <RefreshCw
                  size={14}
                  aria-hidden="true"
                  style={{
                    marginRight: '6px',
                    animation: isCheckingUpdate ? 'spin 1s linear infinite' : 'none',
                  }}
                />
                {isCheckingUpdate ? 'Checking...' : 'Check Updates'}
              </button>
              <button
                type="button"
                className="settings-save-btn"
                style={{
                  padding: '8px 14px',
                  fontSize: '13px',
                  background: 'rgba(56, 189, 248, 0.15)',
                  borderColor: 'rgba(56, 189, 248, 0.35)',
                  color: 'rgb(56, 189, 248)',
                }}
                onClick={handleDownloadApk}
              >
                <Download
                  size={14}
                  aria-hidden="true"
                  style={{ marginRight: '6px' }}
                />
                Download APK
              </button>
            </div>
          </div>

          <div
            className="toggle-row"
            style={{
              flexWrap: 'wrap',
              gap: '12px',
              marginTop: '14px',
              paddingTop: '14px',
              borderTop: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <img
                src="/bwx-logo.png"
                alt="BWX Publish Logo"
                referrerPolicy="no-referrer"
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '10px',
                  objectFit: 'cover',
                  border: '1px solid rgba(34, 211, 238, 0.45)',
                }}
              />
              <div className="toggle-info">
                <span className="toggle-label">SagaBWX Official Logo (1024×1024 PNG)</span>
                <span className="toggle-desc">
                  Save this BWX emblem to upload in your Publish settings
                </span>
              </div>
            </div>
            <a
              href="/bwx-logo.png"
              download="sagabwx-logo.png"
              className="settings-save-btn"
              style={{
                padding: '8px 14px',
                fontSize: '13px',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <Download size={14} aria-hidden="true" />
              Download BWX Logo (.png)
            </a>
          </div>
        </div>
      </div>


      {/* 8. Full Save & Restore Backup File */}
      <div className="settings-section">
        <div className="settings-section-header">
          <h2 className="settings-section-title">
            <Save className="section-icon" size={20} aria-hidden="true" />
            Save &amp; Restore All Data (Backup File)
          </h2>
          <p className="settings-section-sub">
            Export or restore literally everything — your analytics, study hours, coins, 60-Day Plan, Mission 52, chat, Casino, and ALL squad members.
          </p>
        </div>
        <div className="settings-section-body">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
            <button
              type="button"
              className="settings-save-btn"
              onClick={() => {
                onExportBackup?.();
                setBackupNotice({
                  text: 'Full Save File (.json) downloaded! Keep it safe to restore all data anytime.',
                  ok: true,
                });
                setTimeout(() => setBackupNotice(null), 5000);
              }}
            >
              <Download size={16} aria-hidden="true" />
              Download Full Save File (.json)
            </button>

            <button
              type="button"
              className="settings-save-btn"
              style={{
                background: 'rgba(16, 185, 129, 0.14)',
                borderColor: 'rgba(16, 185, 129, 0.4)',
                color: '#6ee7b7',
              }}
              onClick={() => backupFileInputRef.current?.click()}
            >
              <Upload size={16} aria-hidden="true" />
              Load / Restore Save File (.json)
            </button>

            <input
              ref={backupFileInputRef}
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file || !onImportBackup) return;
                const reader = new FileReader();
                reader.onload = (ev) => {
                  const text = String(ev.target?.result || '');
                  const res = onImportBackup(text);
                  setBackupNotice({
                    text: res.ok
                      ? res.summary || 'All saved data restored successfully!'
                      : res.error || 'Could not restore save file.',
                    ok: res.ok,
                  });
                  setTimeout(() => setBackupNotice(null), 6000);
                };
                reader.readAsText(file);
                e.target.value = '';
              }}
            />
          </div>

          {backupNotice && (
            <p
              style={{
                marginTop: '12px',
                fontSize: '13px',
                fontWeight: 700,
                color: backupNotice.ok ? '#34d399' : '#fb7185',
              }}
            >
              {backupNotice.text}
            </p>
          )}
        </div>
      </div>

      {/* 9. Danger Zone */}
      <div className="settings-section">
        <div className="settings-section-header">
          <h2 className="settings-section-title">
            <TriangleAlert className="section-icon" size={20} aria-hidden="true" />
            Danger Zone
          </h2>
          <p className="settings-section-sub">Irreversible actions</p>
        </div>
        <div className="settings-section-body">
          <div className="danger-zone-content">
            <div className="danger-row">
              <div className="toggle-info">
                <span className="toggle-label" style={{ color: 'rgb(248, 113, 113)' }}>
                  Clear All Data
                </span>
                <span className="toggle-desc">
                  Permanently delete your profile and study history
                </span>
              </div>
              <button
                type="button"
                className="danger-action-btn"
                onClick={() => setShowDeleteConfirm(true)}
              >
                <Trash2 size={16} aria-hidden="true" />
                Delete Data
              </button>
            </div>
          </div>

          <div className="danger-zone" style={{ marginTop: '1.5rem' }}>
            <button
              type="button"
              className="sign-out-danger"
              onClick={onSignOut}
            >
              <LogOut size={16} aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </div>


      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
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
        >
          <div
            style={{
              background: '#0c1626',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              borderRadius: '20px',
              maxWidth: '420px',
              width: '100%',
              padding: '1.75rem',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.8), 0 0 30px rgba(239, 68, 68, 0.25)',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: '50px',
                height: '50px',
                borderRadius: '50%',
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                color: '#ef4444',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem',
              }}
            >
              <Trash2 size={24} />
            </div>

            <h3 style={{ color: '#fff', fontSize: '18px', fontWeight: 800, marginBottom: '6px' }}>
              Clear All Data?
            </h3>
            <p style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '1.5rem', lineHeight: 1.5 }}>
              This will permanently reset your study sessions, timer streaks, coins, and targets to initial defaults. This action cannot be undone.
            </p>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  color: '#cbd5e1',
                  borderRadius: '12px',
                  padding: '10px 18px',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  flex: 1,
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDeleteConfirm(false);
                  onClearData();
                }}
                style={{
                  background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                  border: 'none',
                  color: '#fff',
                  borderRadius: '12px',
                  padding: '10px 18px',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 4px 15px rgba(239, 68, 68, 0.4)',
                  flex: 1,
                }}
              >
                Yes, Delete All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
