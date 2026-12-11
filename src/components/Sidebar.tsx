import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Timer,
  CheckSquare,
  Users,
  Dices,
  Calendar,
  Layers,
  BarChart2,
  Clock,
  Settings,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { NavTab, UserProfile } from '../types/index.ts';

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  user: UserProfile;
  onOpenProfile: () => void;
}

export default function Sidebar({
  currentTab,
  onSelectTab,
  user,
  onOpenProfile,
}: SidebarProps) {
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile((prev) => {
        if (prev !== mobile) {
          setIsCollapsed(mobile);
        }
        return mobile;
      });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleNavSelect = (tab: NavTab) => {
    onSelectTab(tab);
    if (isMobile) {
      setIsCollapsed(true);
    }
  };

  return (
    <aside className={`sidebar h-full max-h-[100dvh] sticky top-0 shrink-0 ${isCollapsed ? 'collapsed' : ''}`}>
      {/* Brand Header */}
      <div className="sidebar-brand shrink-0">
        <div
          className="brand-content"
          style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}
          onClick={() => handleNavSelect('dashboard')}
        >
          <img
            alt="SagaBWX Logo"
            className="brand-logo-img"
            referrerPolicy="no-referrer"
            src="/bwx-logo.png"
          />
          {!isCollapsed && (
            <span className="brand-name">
              <span style={{ color: '#f8fafc' }}>Saga</span>
              <span style={{ color: '#22d3ee' }}>BWX</span>
            </span>
          )}
        </div>
      </div>

      {/* Collapse Toggle Button */}
      <button
        className="sidebar-toggle-btn"
        aria-label={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        onClick={() => setIsCollapsed(!isCollapsed)}
      >
        {isCollapsed ? (
          <ChevronRight className="w-3.5 h-3.5" />
        ) : (
          <ChevronLeft className="w-3.5 h-3.5" />
        )}
      </button>

      {/* Main Navigation */}
      <nav className="sidebar-nav main-nav flex-1 min-h-0 overflow-y-auto">
        {/* Dashboard */}
        <button
          aria-label="Dashboard"
          title="Dashboard"
          className={`nav-item ${currentTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => handleNavSelect('dashboard')}
        >
          <div className="nav-icon-wrap" style={{ display: 'flex', alignItems: 'center' }}>
            <LayoutDashboard className="nav-icon" />
          </div>
          <span className="nav-label">Dashboard</span>
        </button>

        {/* Timer */}
        <button
          aria-label="Timer"
          title="Timer"
          className={`nav-item highlight ${currentTab === 'timer' ? 'active' : ''}`}
          onClick={() => handleNavSelect('timer')}
        >
          <div className="nav-icon-wrap" style={{ display: 'flex', alignItems: 'center' }}>
            <Timer className="nav-icon" />
          </div>
          <span className="nav-label">Timer</span>
        </button>

        {/* Targets */}
        <button
          aria-label="Targets"
          title="Targets"
          className={`nav-item ${currentTab === 'targets' ? 'active' : ''}`}
          onClick={() => handleNavSelect('targets')}
        >
          <div className="nav-icon-wrap" style={{ display: 'flex', alignItems: 'center' }}>
            <CheckSquare className="nav-icon" />
          </div>
          <span className="nav-label">Targets</span>
        </button>

        {/* Groups */}
        <button
          aria-label="Groups"
          title="Groups"
          className={`nav-item ${currentTab === 'groups' ? 'active' : ''}`}
          onClick={() => handleNavSelect('groups')}
        >
          <div className="nav-icon-wrap" style={{ display: 'flex', alignItems: 'center' }}>
            <Users className="nav-icon" />
          </div>
          <span className="nav-label">Groups</span>
        </button>

        {/* Study Casino */}
        <button
          aria-label="Study Casino"
          title="Study Casino"
          className={`nav-item ${currentTab === 'casino' ? 'active' : ''}`}
          onClick={() => handleNavSelect('casino')}
        >
          <div className="nav-icon-wrap" style={{ display: 'flex', alignItems: 'center' }}>
            <Dices className="nav-icon" />
          </div>
          <span className="nav-label">Study Casino</span>
        </button>

        {/* 60 Days JEE 2027 */}
        <button
          aria-label="60 Days JEE 2027"
          title="60 Days JEE 2027"
          className={`nav-item ${currentTab === 'syllabus' ? 'active' : ''}`}
          onClick={() => handleNavSelect('syllabus')}
        >
          <div className="nav-icon-wrap" style={{ display: 'flex', alignItems: 'center' }}>
            <Layers className="nav-icon" />
          </div>
          <span className="nav-label">60 Days JEE 2027</span>
        </button>

        {/* MISSION 52 */}
        <button
          aria-label="MISSION 52"
          title="MISSION 52"
          className={`nav-item ${currentTab === 'mission52' ? 'active' : ''}`}
          onClick={() => handleNavSelect('mission52')}
        >
          <div className="nav-icon-wrap" style={{ display: 'flex', alignItems: 'center' }}>
            <Calendar className="nav-icon" />
          </div>
          <span className="nav-label">MISSION 52</span>
        </button>

        {/* Analytics */}
        <button
          aria-label="Analytics"
          title="Analytics"
          className={`nav-item ${currentTab === 'analytics' ? 'active' : ''}`}
          onClick={() => handleNavSelect('analytics')}
        >
          <div className="nav-icon-wrap" style={{ display: 'flex', alignItems: 'center' }}>
            <BarChart2 className="nav-icon" />
          </div>
          <span className="nav-label">Analytics</span>
        </button>


        {/* History */}
        <button
          aria-label="History"
          title="History"
          className={`nav-item ${currentTab === 'history' ? 'active' : ''}`}
          onClick={() => handleNavSelect('history')}
        >
          <div className="nav-icon-wrap" style={{ display: 'flex', alignItems: 'center' }}>
            <Clock className="nav-icon" />
          </div>
          <span className="nav-label">History</span>
        </button>

        {/* Settings */}
        <button
          aria-label="Settings"
          title="Settings"
          className={`nav-item ${currentTab === 'settings' ? 'active' : ''}`}
          onClick={() => handleNavSelect('settings')}
        >
          <div className="nav-icon-wrap" style={{ display: 'flex', alignItems: 'center' }}>
            <Settings className="nav-icon" />
          </div>
          <span className="nav-label">Settings</span>
        </button>

      </nav>

      <div className="sidebar-spacer shrink-0 h-1"></div>
      <div className="sidebar-divider shrink-0"></div>

      {/* Pinned Bottom Nav - Permanently visible at the very end of sidebar */}
      <nav className="sidebar-nav bottom-nav shrink-0 pb-1">
        {/* Admin Tool - Guaranteed visible at the end of sidebar */}
        <button
          aria-label="Admin Tool PANEL"
          className={`nav-item ${currentTab === 'admin' ? 'active' : ''}`}
          onClick={() => handleNavSelect('admin')}
          title="Admin Control Panel"
          style={{
            borderColor: currentTab === 'admin' ? 'rgba(6, 182, 212, 0.6)' : 'rgba(6, 182, 212, 0.25)',
            background: currentTab === 'admin' ? 'rgba(6, 182, 212, 0.18)' : 'rgba(8, 14, 28, 0.75)',
            marginBottom: '4px',
          }}
        >
          <div className="nav-icon-wrap" style={{ display: 'flex', alignItems: 'center' }}>
            <ShieldCheck className="nav-icon" style={{ color: currentTab === 'admin' ? '#22d3ee' : '#38bdf8' }} />
          </div>
          <span
            className="nav-label"
            style={
              isCollapsed
                ? { display: 'none' }
                : { display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }
            }
          >
            <span style={{ fontWeight: 800, color: currentTab === 'admin' ? '#22d3ee' : '#e2e8f0' }}>Admin Tool</span>
            {!isCollapsed && (
              <span style={{
                fontSize: '9px',
                fontWeight: 900,
                letterSpacing: '0.5px',
                background: 'rgba(6, 182, 212, 0.25)',
                color: '#22d3ee',
                border: '1px solid rgba(6, 182, 212, 0.5)',
                padding: '1px 5px',
                borderRadius: '4px',
                marginLeft: '6px',
              }}>
                PANEL
              </span>
            )}
          </span>
        </button>

        <button
          aria-label={user.name}
          title={user.name}
          className="nav-item"
          onClick={() => {
            onOpenProfile();
            if (isMobile) setIsCollapsed(true);
          }}
        >
          <div className="nav-icon-wrap" style={{ display: 'flex', alignItems: 'center' }}>
            <img
              alt="avatar"
              referrerPolicy="no-referrer"
              src={user.avatarUrl}
              style={{
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                objectFit: 'cover',
                flexShrink: 0,
              }}
            />
          </div>
          <span className="nav-label">{user.name}</span>
        </button>
      </nav>
    </aside>
  );
}

