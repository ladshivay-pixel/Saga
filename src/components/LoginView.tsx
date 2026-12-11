import React, { useRef, useState } from 'react';
import {
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  ShieldCheck,
  Camera,
  User,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';

interface LoginViewProps {
  initialName: string;
  initialAvatarUrl: string;
  onLogin: (profile?: { name?: string; avatarUrl?: string; sessionToken?: string }) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  initialName,
  initialAvatarUrl,
  onLogin,
}) => {
  const [step, setStep] = useState<'password' | 'profile'>('password');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [verifiedToken, setVerifiedToken] = useState<string | undefined>(undefined);

  const [displayName, setDisplayName] = useState(initialName || 'Scholar');
  const [avatarPreview, setAvatarPreview] = useState(initialAvatarUrl);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setErrorMsg('Please enter the access password.');
      return;
    }

    setChecking(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/auth/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ password }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        if (typeof data.token === 'string') {
          try {
            sessionStorage.setItem('sagabwx_session_token', data.token);
          } catch {
            // ignore storage errors
          }
          setVerifiedToken(data.token);
        }
        setPassword('');
        setStep('profile');
        return;
      }

      setErrorMsg(data.error || 'Incorrect access password. Please try again.');
    } catch {
      setErrorMsg('Unable to reach verification server. Please check your connection and retry.');
    } finally {
      setChecking(false);
    }
  };

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result;
      if (typeof result === 'string') {
        setAvatarPreview(result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleEnterApp = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = displayName.trim() || initialName || 'Scholar';
    onLogin({
      name: cleanName,
      avatarUrl: avatarPreview || initialAvatarUrl,
      sessionToken: verifiedToken,
    });
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 bg-[#070e1b] overflow-hidden">
      {/* Dynamic atmospheric radial background lights */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-[#0060ff]/15 rounded-full blur-[100px] animate-pulse" />
        <div
          className="absolute -bottom-32 -right-32 w-96 h-96 bg-[#7c3aed]/15 rounded-full blur-[100px] animate-pulse"
          style={{ animationDelay: '3s' }}
        />
      </div>

      <div className="relative z-10 w-full max-w-[430px] rounded-2xl bg-gradient-to-b from-[#0b1628]/95 to-[#0f1e35]/90 border border-[#639bff]/30 backdrop-blur-2xl p-8 sm:p-10 shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_40px_80px_rgba(0,0,0,0.6),0_0_80px_rgba(0,96,255,0.12)]">
        {/* Top cyan gradient border accent */}
        <div className="absolute top-0 left-[10%] right-[10%] h-[1px] bg-gradient-to-r from-transparent via-[#00d4ff]/80 to-transparent" />

        {/* Header */}
        <div className="text-center mb-6">
          <div className="relative w-20 h-20 rounded-2xl mx-auto mb-4 p-[2px] bg-gradient-to-br from-[#00d4ff]/60 via-[#0060ff]/40 to-[#7c3aed]/50 shadow-[0_0_30px_rgba(0,212,255,0.28),0_8px_24px_rgba(0,96,255,0.25)]">
            <img
              src="/bwx-logo.png"
              alt="SagaBWX BWX Logo"
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-[14px] object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-lg bg-[#0b1628] border border-cyan-400/50 flex items-center justify-center shadow-md"
            >
              {step === 'password' ? (
                <Lock className="w-3.5 h-3.5 text-cyan-300" />
              ) : (
                <User className="w-3.5 h-3.5 text-cyan-300" />
              )}
            </div>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white mb-2">
            Saga<span className="bg-gradient-to-r from-[#00d4ff] via-[#38bdf8] to-[#818cf8] bg-clip-text text-transparent">BWX</span>
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed font-medium">
            {step === 'password'
              ? 'Private focus room locked for invited study partners'
              : 'Access verified — confirm your display name & PFP'}
          </p>
        </div>

        {step === 'password' ? (
          <>
            {/* Feature summary */}
            <div className="flex flex-col gap-2.5 rounded-xl bg-white/[0.03] border border-white/10 p-4 mb-6">
              <div className="flex items-center gap-3 text-xs sm:text-sm text-slate-300">
                <div className="w-2 h-2 rounded-full bg-[#00d4ff] shadow-[0_0_8px_#00d4ff] shrink-0" />
                <span>Precision Pomodoro, 60-Day &amp; MISSION 52 trackers</span>
              </div>
              <div className="flex items-center gap-3 text-xs sm:text-sm text-slate-300">
                <div className="w-2 h-2 rounded-full bg-[#a78bfa] shadow-[0_0_8px_#a78bfa] shrink-0" />
                <span>Scripted bot co-study schedule with live competition</span>
              </div>
              <div className="flex items-center gap-3 text-xs sm:text-sm text-slate-300">
                <div className="w-2 h-2 rounded-full bg-[#10b981] shadow-[0_0_8px_#10b981] shrink-0" />
                <span>Private access protected by shared room password</span>
              </div>
            </div>

            {/* Step 1: Password Unlock Form */}
            <form onSubmit={handleSubmitPassword} className="space-y-4">
              <div>
                <label
                  htmlFor="access-password"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2"
                >
                  Access Password
                </label>
                <div className="relative">
                  <input
                    id="access-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    autoComplete="current-password"
                    autoFocus
                    placeholder="Enter room password..."
                    className="w-full pl-4 pr-11 py-3 rounded-xl bg-[#060c18] border border-slate-700/90 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs font-semibold text-rose-200"
                >
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={checking}
                className="w-full flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#00d4ff] to-[#0060ff] text-slate-950 font-extrabold text-sm hover:brightness-110 active:scale-[0.99] transition-all duration-200 shadow-[0_4px_20px_rgba(0,212,255,0.3)] disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>{checking ? 'Verifying Password...' : 'Unlock SagaBWX'}</span>
              </button>
            </form>
          </>
        ) : (
          /* Step 2: Local Name & PFP Confirmation */
          <form onSubmit={handleEnterApp} className="space-y-5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarFileChange}
              className="hidden"
            />

            <div className="flex flex-col items-center gap-3">
              <div className="relative group">
                <img
                  src={avatarPreview}
                  alt="Your profile preview"
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-full object-cover border-2 border-cyan-400/60 shadow-[0_0_24px_rgba(0,212,255,0.28)]"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Upload profile picture"
                  className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 flex items-center justify-center shadow-lg cursor-pointer transition-colors"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs font-bold text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                Change Profile Photo (PFP)
              </button>
            </div>

            <div>
              <label
                htmlFor="scholar-display-name"
                className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2"
              >
                Your Display Name
              </label>
              <input
                id="scholar-display-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={32}
                placeholder="Enter your name..."
                className="w-full px-4 py-3 rounded-xl bg-[#060c18] border border-slate-700/90 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 transition-all"
              />
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setStep('password')}
                className="px-4 py-3.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
              <button
                type="submit"
                className="flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#00d4ff] to-[#0060ff] text-slate-950 font-extrabold text-sm hover:brightness-110 active:scale-[0.99] transition-all duration-200 shadow-[0_4px_20px_rgba(0,212,255,0.3)] cursor-pointer"
              >
                <span>Enter SagaBWX</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {/* Security footnote */}
        <p className="text-center text-xs text-slate-400/80 leading-relaxed mt-6">
          Private SagaBWX instance. Saved locally in your browser ($0).
        </p>
      </div>
    </div>
  );
};
