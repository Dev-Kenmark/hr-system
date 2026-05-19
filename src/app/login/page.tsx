'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, LogIn, Users, Building2, CheckCircle, TrendingUp, Briefcase, UserCheck, ClipboardList, Shield } from 'lucide-react';
import { setSession } from '@/lib/auth';

const FLOAT_ICONS = [
  { Icon: Users, x: 8, y: 12, delay: 0, dur: 6 },
  { Icon: Building2, x: 78, y: 8, delay: 1.5, dur: 7 },
  { Icon: CheckCircle, x: 15, y: 75, delay: 0.8, dur: 5.5 },
  { Icon: TrendingUp, x: 72, y: 70, delay: 2, dur: 6.5 },
  { Icon: Briefcase, x: 45, y: 5, delay: 1, dur: 7.5 },
  { Icon: UserCheck, x: 88, y: 40, delay: 3, dur: 6 },
  { Icon: ClipboardList, x: 5, y: 45, delay: 2.5, dur: 5 },
  { Icon: Shield, x: 55, y: 85, delay: 0.5, dur: 8 },
];

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ username: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [particles, setParticles] = useState<{ x: number; y: number; size: number; dur: number; delay: number }[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setParticles(
      Array.from({ length: 40 }, () => ({
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: Math.random() * 3 + 1,
        dur: Math.random() * 8 + 6,
        delay: Math.random() * 5,
      }))
    );
  }, []);

  const handleLogin = async () => {
    if (!form.username || !form.password) {
      setError('Please enter username and password.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: form.username, password: form.password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Login failed');
        return;
      }
      setSession(data.user);
      router.push('/');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e: React.KeyboardEvent) => { if (e.key === 'Enter') handleLogin(); };

  return (
    <div className="login-root" onKeyDown={handleKey}>
      {/* Animated BG orbs */}
      <div className="orb orb-1" />
      <div className="orb orb-2" />
      <div className="orb orb-3" />
      <div className="orb orb-4" />

      {/* Grid overlay */}
      <div className="login-grid" />

      {/* Floating particles */}
      {particles.map((p, i) => (
        <div key={i} className="particle"
          style={{
            left: `${p.x}%`, top: `${p.y}%`,
            width: p.size, height: p.size,
            animationDuration: `${p.dur}s`,
            animationDelay: `${p.delay}s`,
          }} />
      ))}

      {/* Floating icons */}
      {FLOAT_ICONS.map(({ Icon, x, y, delay, dur }, i) => (
        <div key={i} className="float-icon"
          style={{ left: `${x}%`, top: `${y}%`, animationDuration: `${dur}s`, animationDelay: `${delay}s` }}>
          <Icon size={22} />
        </div>
      ))}

      {/* Main layout */}
      <div className="login-layout">
        {/* Left branding panel */}
        <div className="login-brand">
          <div className="brand-logo-wrap">
            <div className="brand-logo">
              <Briefcase size={32} color="white" />
            </div>
            <div className="brand-pulse" />
          </div>
          <h1 className="brand-title">Applicant<br />Management<br />System</h1>
          <p className="brand-sub">Streamline your hiring pipeline from inquiry to deployment</p>

          <div className="brand-stats">
            {[
              { label: 'Pipeline Stages', val: '8' },
              { label: 'Modules', val: '5' },
              { label: 'Real-time Sync', val: '✓' },
            ].map(s => (
              <div key={s.label} className="brand-stat">
                <div className="brand-stat-val">{s.val}</div>
                <div className="brand-stat-label">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Moving tags */}
          <div className="tag-track">
            <div className="tag-slider">
              {['Inquiring','For Reference','For Endorsement','For Interview','For Requirements','For Hiring','Hired','Forfeited',
                'Inquiring','For Reference','For Endorsement','For Interview','For Requirements','For Hiring','Hired','Forfeited'].map((t,i) => (
                <span key={i} className="stage-tag">{t}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Right login card */}
        <div className="login-card-wrap">
          <div className="login-card">
            <div className="login-card-header">
              <div className="login-card-icon">
                <Shield size={22} className="text-indigo-400" />
              </div>
              <h2>Welcome back</h2>
              <p>Sign in to your account to continue</p>
            </div>

            <div className="login-fields">
              <div className="login-field">
                <label>Username</label>
                <input
                  type="text"
                  placeholder="Enter your username"
                  value={form.username}
                  onChange={e => setForm(p => ({ ...p, username: e.target.value }))}
                  autoComplete="username"
                  className={error ? 'err' : ''}
                />
              </div>
              <div className="login-field">
                <label>Password</label>
                <div className="pw-wrap">
                  <input
                    type={showPw ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                    autoComplete="current-password"
                    className={error ? 'err' : ''}
                  />
                  <button type="button" onClick={() => setShowPw(p => !p)} className="pw-eye">
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="login-error">
                  <span>⚠ {error}</span>
                </div>
              )}

              <button className="login-btn" onClick={handleLogin} disabled={loading}>
                {loading ? (
                  <span className="login-spinner" />
                ) : (
                  <>
                    <LogIn size={18} />
                    Sign In
                  </>
                )}
              </button>

              <p className="login-hint">
                Default: <strong>admin</strong> / <strong>Admin@123</strong><br />
                <span style={{ fontSize: '0.7rem', opacity: 0.5 }}>
                  First time? Visit <code>/api/auth/seed</code> to create admin account
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .login-root {
          position: relative; min-height: 100vh; width: 100%;
          background: linear-gradient(160deg, #03051a 0%, #0a0d35 40%, #060d2a 100%);
          overflow-x: hidden;
          display: flex; align-items: center; justify-content: center;
          font-family: 'Outfit', sans-serif;
          padding: 1.5rem;
          box-sizing: border-box;
        }
        /* Orbs */
        .orb { position: absolute; border-radius: 50%; filter: blur(80px); pointer-events: none; }
        .orb-1 { width: 600px; height: 600px; background: rgba(99,102,241,0.18); top: -200px; left: -150px; animation: orbMove1 12s ease-in-out infinite; }
        .orb-2 { width: 500px; height: 500px; background: rgba(139,92,246,0.14); bottom: -150px; right: -100px; animation: orbMove2 15s ease-in-out infinite; }
        .orb-3 { width: 350px; height: 350px; background: rgba(20,184,166,0.1); top: 50%; left: 35%; animation: orbMove3 10s ease-in-out infinite; }
        .orb-4 { width: 250px; height: 250px; background: rgba(99,102,241,0.12); bottom: 10%; left: 15%; animation: orbMove4 8s ease-in-out infinite; }
        @keyframes orbMove1 { 0%,100%{transform:translate(0,0)} 50%{transform:translate(60px,-40px)} }
        @keyframes orbMove2 { 0%,100%{transform:translate(0,0)} 50%{transform:translate(-50px,30px)} }
        @keyframes orbMove3 { 0%,100%{transform:translate(0,0) scale(1)} 50%{transform:translate(30px,20px) scale(1.1)} }
        @keyframes orbMove4 { 0%,100%{transform:translate(0,0)} 50%{transform:translate(40px,-20px)} }
        /* Grid */
        .login-grid {
          position: absolute; inset: 0; pointer-events: none;
          background-image: linear-gradient(rgba(99,102,241,0.07) 1px, transparent 1px),
            linear-gradient(90deg, rgba(99,102,241,0.07) 1px, transparent 1px);
          background-size: 60px 60px;
          animation: gridShift 20s linear infinite;
        }
        @keyframes gridShift { 0%{background-position:0 0} 100%{background-position:60px 60px} }
        /* Particles */
        .particle {
          position: absolute; border-radius: 50%;
          background: rgba(99,102,241,0.6);
          box-shadow: 0 0 6px rgba(99,102,241,0.8);
          animation: particleFloat linear infinite;
        }
        @keyframes particleFloat {
          0%{transform:translateY(0) scale(1); opacity:0.7}
          50%{transform:translateY(-30px) scale(1.2); opacity:1}
          100%{transform:translateY(0) scale(1); opacity:0.7}
        }
        /* Float icons */
        .float-icon {
          position: absolute; color: rgba(99,102,241,0.25);
          animation: iconFloat ease-in-out infinite;
          pointer-events: none;
        }
        @keyframes iconFloat {
          0%,100%{transform:translateY(0) rotate(0deg); opacity:0.25}
          50%{transform:translateY(-18px) rotate(8deg); opacity:0.45}
        }
        /* Layout */
        .login-layout {
          display: flex; width: 100%; max-width: 1100px;
          align-items: stretch; gap: 0;
          position: relative; z-index: 10;
          border-radius: 28px; overflow: hidden;
          background: rgba(0,0,0,0.15);
          border: 1px solid rgba(255,255,255,0.05);
        }
        /* Brand */
        .login-brand {
          flex: 1 1 0; min-width: 0;
          display: flex; flex-direction: column; justify-content: center;
          padding: clamp(2rem, 4vw, 3.5rem) clamp(1.5rem, 3vw, 3rem);
          gap: 1.5rem;
        }
        .brand-logo-wrap { position: relative; width: fit-content; }
        .brand-logo {
          width: 68px; height: 68px; border-radius: 18px;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          display: flex; align-items: center; justify-content: center;
          box-shadow: 0 0 40px rgba(99,102,241,0.5);
          animation: logoPulse 3s ease-in-out infinite;
        }
        .brand-pulse {
          position: absolute; inset: -8px; border-radius: 26px;
          border: 2px solid rgba(99,102,241,0.3);
          animation: pulsRing 2s ease-out infinite;
        }
        @keyframes pulsRing { 0%{transform:scale(1);opacity:0.6} 100%{transform:scale(1.3);opacity:0} }
        @keyframes logoPulse { 0%,100%{box-shadow:0 0 40px rgba(99,102,241,0.5)} 50%{box-shadow:0 0 60px rgba(99,102,241,0.8)} }
        .brand-title {
          font-size: clamp(1.8rem, 3.2vw, 2.6rem); font-weight: 800; color: white;
          line-height: 1.15; margin: 0;
          background: linear-gradient(135deg, #c7d2fe 0%, #a78bfa 50%, #67e8f9 100%);
          -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
          animation: titleFade 0.8s ease forwards;
        }
        @keyframes titleFade { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:none} }
        .brand-sub { color: rgba(255,255,255,0.45); font-size: 0.95rem; margin: 0; max-width: 320px; line-height: 1.6; }
        .brand-stats { display: flex; gap: 1rem; flex-wrap: wrap; }
        .brand-stat { text-align: center; padding: 0.75rem 1rem; border-radius: 12px;
          background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1);
          flex: 1 1 auto; min-width: 90px; }
        .brand-stat-val { font-size: 1.5rem; font-weight: 800; color: #818cf8; }
        .brand-stat-label { font-size: 0.65rem; color: rgba(255,255,255,0.4); font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }
        /* Tag track */
        .tag-track { overflow: hidden; width: 100%; position: relative; }
        .tag-track::before,.tag-track::after {
          content: ''; position: absolute; top: 0; bottom: 0; width: 60px; z-index: 2; pointer-events: none;
        }
        .tag-track::before { left: 0; background: linear-gradient(90deg, #03051a, transparent); }
        .tag-track::after { right: 0; background: linear-gradient(-90deg, #03051a, transparent); }
        .tag-slider { display: flex; gap: 0.5rem; animation: tagScroll 20s linear infinite; width: max-content; }
        @keyframes tagScroll { 0%{transform:translateX(0)} 100%{transform:translateX(-50%)} }
        .stage-tag {
          display: inline-flex; align-items: center; padding: 0.3rem 0.8rem; border-radius: 20px;
          font-size: 0.72rem; font-weight: 600; white-space: nowrap;
          background: rgba(99,102,241,0.15); color: rgba(165,180,252,0.9);
          border: 1px solid rgba(99,102,241,0.25);
        }
        /* Login card */
        .login-card-wrap {
          flex: 0 0 auto;
          width: clamp(360px, 38%, 460px);
          display: flex; align-items: center; justify-content: center;
          padding: clamp(1.5rem, 2vw, 2rem);
          border-left: 1px solid rgba(255,255,255,0.06);
          background: rgba(0,0,0,0.2);
          backdrop-filter: blur(2px);
        }
        .login-card {
          width: 100%;
          background: rgba(13,19,64,0.7);
          backdrop-filter: blur(40px);
          border: 1px solid rgba(99,102,241,0.3);
          border-radius: 24px;
          padding: clamp(1.5rem, 3vw, 2.5rem);
          box-shadow: 0 24px 80px rgba(0,0,0,0.6), 0 0 40px rgba(99,102,241,0.12);
          animation: cardSlide 0.5s cubic-bezier(0.16,1,0.3,1) forwards;
        }
        @keyframes cardSlide { from{opacity:0;transform:translateX(20px)} to{opacity:1;transform:none} }
        .login-card-header { text-align: center; margin-bottom: 2rem; }
        .login-card-icon {
          width: 52px; height: 52px; border-radius: 14px; margin: 0 auto 1rem;
          background: rgba(99,102,241,0.15); border: 1px solid rgba(99,102,241,0.3);
          display: flex; align-items: center; justify-content: center;
        }
        .login-card-header h2 { color: white; font-size: 1.5rem; font-weight: 700; margin: 0 0 0.3rem; }
        .login-card-header p { color: rgba(255,255,255,0.4); font-size: 0.875rem; margin: 0; }
        .login-fields { display: flex; flex-direction: column; gap: 1.1rem; }
        .login-field label {
          display: block; font-size: 0.75rem; font-weight: 600;
          color: rgba(255,255,255,0.5); text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 0.4rem;
        }
        .login-field input, .pw-wrap input {
          width: 100%; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.14);
          color: white; padding: 0.7rem 0.9rem; border-radius: 12px; font-family: 'Outfit',sans-serif;
          font-size: 0.9rem; outline: none; transition: all 0.2s; box-sizing: border-box;
        }
        .login-field input::placeholder, .pw-wrap input::placeholder { color: rgba(255,255,255,0.3); }
        .login-field input:focus, .pw-wrap input:focus {
          border-color: rgba(99,102,241,0.6); background: rgba(255,255,255,0.09);
          box-shadow: 0 0 0 3px rgba(99,102,241,0.15);
        }
        .login-field input.err, .pw-wrap input.err { border-color: rgba(239,68,68,0.6); }
        .pw-wrap { position: relative; }
        .pw-wrap input { padding-right: 2.5rem; }
        .pw-eye {
          position: absolute; right: 0.75rem; top: 50%; transform: translateY(-50%);
          background: none; border: none; color: rgba(255,255,255,0.4); cursor: pointer;
          display: flex; align-items: center; transition: color 0.2s;
        }
        .pw-eye:hover { color: rgba(255,255,255,0.8); }
        .login-error {
          background: rgba(239,68,68,0.12); border: 1px solid rgba(239,68,68,0.3);
          border-radius: 10px; padding: 0.6rem 0.9rem;
          color: #fca5a5; font-size: 0.82rem; animation: shake 0.4s ease;
        }
        @keyframes shake {
          0%,100%{transform:none} 20%{transform:translateX(-4px)} 60%{transform:translateX(4px)}
        }
        .login-btn {
          width: 100%; padding: 0.85rem; border-radius: 12px; border: none; cursor: pointer;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          color: white; font-family: 'Outfit',sans-serif; font-size: 1rem; font-weight: 700;
          display: flex; align-items: center; justify-content: center; gap: 0.6rem;
          box-shadow: 0 4px 20px rgba(99,102,241,0.45);
          transition: all 0.2s; position: relative; overflow: hidden;
        }
        .login-btn::before {
          content: ''; position: absolute; inset: 0;
          background: linear-gradient(135deg, rgba(255,255,255,0.15), transparent);
          opacity: 0; transition: opacity 0.2s;
        }
        .login-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 8px 30px rgba(99,102,241,0.6); }
        .login-btn:hover::before { opacity: 1; }
        .login-btn:disabled { opacity: 0.7; cursor: not-allowed; transform: none; }
        .login-spinner {
          width: 20px; height: 20px; border: 2px solid rgba(255,255,255,0.3);
          border-top-color: white; border-radius: 50%; animation: spin 0.7s linear infinite;
        }
        @keyframes spin { to{transform:rotate(360deg)} }
        .login-hint { text-align: center; font-size: 0.78rem; color: rgba(255,255,255,0.3); margin: 0; line-height: 1.7; }
        .login-hint strong { color: rgba(255,255,255,0.55); }
        .login-hint code { background: rgba(255,255,255,0.08); padding: 0.1rem 0.4rem; border-radius: 4px; }
        /* Small laptop / tablet landscape */
        @media (max-width: 1024px) {
          .login-layout { max-width: 880px; }
          .login-card-wrap { width: clamp(340px, 42%, 420px); }
          .brand-stats { gap: 0.6rem; }
          .brand-stat { padding: 0.6rem 0.75rem; }
          .brand-stat-val { font-size: 1.3rem; }
        }
        /* Tablet portrait — stack vertically */
        @media (max-width: 860px) {
          .login-root { padding: 1rem; align-items: flex-start; }
          .login-layout {
            flex-direction: column; max-width: 560px;
            border-radius: 24px;
          }
          .login-brand {
            padding: 2.5rem 2rem 1.5rem; gap: 1.25rem;
            align-items: flex-start;
          }
          .brand-sub { max-width: 100%; }
          .login-card-wrap {
            width: 100%; border-left: none;
            border-top: 1px solid rgba(255,255,255,0.06);
            padding: 1.5rem;
          }
        }
        /* Phones */
        @media (max-width: 560px) {
          .login-root { padding: 0; }
          .login-layout {
            max-width: 100%; border-radius: 0;
            border: none; background: transparent;
            min-height: 100vh;
          }
          .login-brand { display: none; }
          .login-card-wrap {
            width: 100%; border-top: none;
            padding: 1.25rem;
            min-height: 100vh;
          }
          .login-card { padding: 1.75rem 1.25rem; border-radius: 20px; }
          .login-card-header { margin-bottom: 1.5rem; }
          .login-card-header h2 { font-size: 1.3rem; }
        }
        /* Very short screens — let content scroll */
        @media (max-height: 700px) {
          .login-root { align-items: flex-start; padding-top: 1rem; padding-bottom: 1rem; }
        }
      ` }} />
    </div>
  );
}
