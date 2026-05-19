'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard, Users, Building2, LogOut,
  Briefcase, BarChart3, ShieldCheck, Menu, X, Search, Palette, Check,
} from 'lucide-react';
import { getSession, clearSession } from '@/lib/auth';
import type { SystemUser } from '@/lib/auth';
import { useTheme, THEMES, ThemeId } from './ThemeProvider';

const NAV = [
  { href: '/',                label: 'Dashboard',       icon: LayoutDashboard, perm: 'perm_dashboard' },
  { href: '/applicants',      label: 'Applicants',       icon: Users,           perm: 'perm_applicants_view' },
  { href: '/business-units',  label: 'Business Units',   icon: Building2,       perm: 'perm_business_units_view' },
  { href: '/hr-management',   label: 'HR Management',    icon: BarChart3,       perm: 'perm_hr_management' },
  { href: '/search-applicant',label: 'Search Applicant', icon: Search,          perm: 'perm_applicants_view' },
  { href: '/user-management', label: 'User Management',  icon: ShieldCheck,     perm: 'perm_user_management' },
];

interface Props { collapsed: boolean; setCollapsed: (v: boolean) => void; }

export default function Sidebar({ collapsed, setCollapsed }: Props) {
  const pathname  = usePathname();
  const router    = useRouter();
  const [user, setUser] = useState<SystemUser | null>(null);
  const [showThemes, setShowThemes] = useState(false);
  const themeRef  = useRef<HTMLDivElement>(null);
  const { theme, setTheme } = useTheme();

  useEffect(() => { setUser(getSession()); }, [pathname]);

  // Close theme panel when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (themeRef.current && !themeRef.current.contains(e.target as Node)) setShowThemes(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  if (pathname === '/login') return null;

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    clearSession();
    router.push('/login');
  };

  const visibleNav = NAV.filter(n => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    return user[n.perm as keyof SystemUser] === true;
  });

  const darkThemes  = THEMES.filter(t => t.dark);
  const lightThemes = THEMES.filter(t => !t.dark);

  return (
    <aside style={{ width: collapsed ? 64 : 240 }} className="sidebar-root">
      {/* Logo */}
      <div className="sb-logo">
        <div className="sb-logo-icon"><Briefcase size={18} color="white" /></div>
        {!collapsed && (
          <div className="sb-logo-text">
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'white', lineHeight: 1.2 }}>AMS Portal</div>
            <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.35)' }}>HR Management</div>
          </div>
        )}
        <button className="sb-collapse-btn" onClick={() => setCollapsed(!collapsed)}>
          {collapsed ? <Menu size={14} /> : <X size={14} />}
        </button>
      </div>

      {/* Nav */}
      <nav className="sb-nav">
        {!collapsed && (
          <div style={{ padding: '0 0.5rem', marginBottom: '0.5rem' }}>
            <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'rgba(255,255,255,0.25)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              Navigation
            </span>
          </div>
        )}
        {visibleNav.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== '/' && pathname.startsWith(href));
          return (
            <Link key={href} href={href} className={`sidebar-link ${active ? 'active' : ''}`} title={collapsed ? label : undefined}>
              <Icon size={18} style={{ flexShrink: 0 }} />
              {!collapsed && <span>{label}</span>}
              {active && !collapsed && <div className="sidebar-active-dot" />}
            </Link>
          );
        })}
      </nav>

      {/* Theme picker */}
      <div ref={themeRef} style={{ padding: '0.5rem', position: 'relative' }}>
        <button
          onClick={() => setShowThemes(p => !p)}
          className={`sidebar-link ${showThemes ? 'active' : ''}`}
          style={{ width: '100%', justifyContent: collapsed ? 'center' : 'flex-start' }}
          title={collapsed ? 'Themes' : undefined}
        >
          <Palette size={18} style={{ flexShrink: 0 }} />
          {!collapsed && <span>Themes</span>}
        </button>

        {showThemes && (
          <div className="theme-panel" style={collapsed ? { position: 'fixed', left: 68, bottom: 16, top: 'auto', right: 'auto', width: 220 } : {}}>
            <div className="theme-panel-section">
              <div className="theme-panel-label">Dark</div>
              <div className="theme-swatches">
                {darkThemes.map(t => (
                  <button key={t.id} className="theme-swatch" title={t.name} onClick={() => { setTheme(t.id as ThemeId); setShowThemes(false); }}
                    style={{ background: `linear-gradient(135deg, ${t.primary}, ${t.secondary})` }}>
                    {theme === t.id && <Check size={12} color="white" />}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', marginTop: '4px' }}>
                {darkThemes.map(t => (
                  <button key={t.id} className={`theme-row ${theme === t.id ? 'active' : ''}`} onClick={() => { setTheme(t.id as ThemeId); setShowThemes(false); }}>
                    <span style={{ background: `linear-gradient(135deg, ${t.primary}, ${t.secondary})`, width: 12, height: 12, borderRadius: '50%', flexShrink: 0, display: 'inline-block' }} />
                    <span>{t.emoji} {t.name}</span>
                    {theme === t.id && <Check size={11} style={{ marginLeft: 'auto', color: t.primary }} />}
                  </button>
                ))}
              </div>
            </div>
            <div className="theme-panel-section">
              <div className="theme-panel-label">Light</div>
              <div className="theme-swatches">
                {lightThemes.map(t => (
                  <button key={t.id} className="theme-swatch light-swatch" title={t.name} onClick={() => { setTheme(t.id as ThemeId); setShowThemes(false); }}
                    style={{ background: `linear-gradient(135deg, ${t.primary}33, ${t.secondary}33)`, border: `2px solid ${theme === t.id ? t.primary : 'rgba(0,0,0,0.15)'}` }}>
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: t.primary, display: 'block' }} />
                    {theme === t.id && <Check size={10} style={{ position: 'absolute', top: 1, right: 1, color: t.primary }} />}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', marginTop: '4px' }}>
                {lightThemes.map(t => (
                  <button key={t.id} className={`theme-row ${theme === t.id ? 'active' : ''}`} onClick={() => { setTheme(t.id as ThemeId); setShowThemes(false); }}>
                    <span style={{ background: `linear-gradient(135deg, ${t.primary}, ${t.secondary})`, width: 12, height: 12, borderRadius: '50%', flexShrink: 0, display: 'inline-block' }} />
                    <span>{t.emoji} {t.name}</span>
                    {theme === t.id && <Check size={11} style={{ marginLeft: 'auto', color: t.primary }} />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* User footer */}
      <div className="sb-footer">
        {user && !collapsed && (
          <div className="sb-user">
            <div className="sb-user-avatar">
              {user.photo_url
                ? <img src={user.photo_url} alt={user.display_name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px' }} />
                : <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#a5b4fc' }}>
                    {user.display_name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
                  </span>
              }
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'white', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user.display_name}
              </div>
              <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.35)', textTransform: 'capitalize' }}>{user.role}</div>
            </div>
          </div>
        )}
        <button onClick={handleLogout} className="sidebar-link logout-btn" style={{ width: '100%', justifyContent: collapsed ? 'center' : 'flex-start' }} title="Sign out">
          <LogOut size={16} style={{ flexShrink: 0 }} />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .sidebar-root {
          position: fixed; left: 0; top: 0; height: 100vh;
          background: rgba(5,7,20,0.92);
          backdrop-filter: blur(32px);
          border-right: 1px solid rgba(255,255,255,0.08);
          display: flex; flex-direction: column; z-index: 40;
          transition: width 0.25s cubic-bezier(0.16,1,0.3,1);
          overflow: hidden;
        }
        .light-mode .sidebar-root {
          background: rgba(248,250,255,0.96);
          border-right-color: rgba(0,0,0,0.08);
        }
        .sb-logo {
          display: flex; align-items: center; gap: 0.6rem;
          padding: 1.1rem 0.75rem; border-bottom: 1px solid rgba(255,255,255,0.07);
        }
        .light-mode .sb-logo { border-bottom-color: rgba(0,0,0,0.07); }
        .sb-logo-icon {
          width: 34px; height: 34px; border-radius: 10px; flex-shrink: 0;
          background: linear-gradient(135deg, rgb(var(--primary)), rgb(var(--secondary)));
          display: flex; align-items: center; justify-content: center;
          box-shadow: 0 4px 12px rgba(var(--primary),0.4);
        }
        .sb-logo-text { flex: 1; min-width: 0; }
        .sb-collapse-btn {
          margin-left: auto; width: 24px; height: 24px; border-radius: 6px;
          background: rgba(255,255,255,0.07); border: none; color: rgba(255,255,255,0.4);
          cursor: pointer; display: flex; align-items: center; justify-content: center;
          flex-shrink: 0; transition: all 0.15s;
        }
        .light-mode .sb-collapse-btn { background: rgba(0,0,0,0.06); color: rgba(30,27,75,0.45); }
        .sb-collapse-btn:hover { background: rgba(255,255,255,0.14); color: white; }
        .light-mode .sb-collapse-btn:hover { background: rgba(0,0,0,0.12); color: #1e1b4b; }
        .sb-nav { flex: 1; padding: 0.75rem 0.5rem; display: flex; flex-direction: column; gap: 2px; overflow-y: auto; }
        .sidebar-link {
          display: flex; align-items: center; gap: 0.65rem; padding: 0.6rem 0.7rem;
          border-radius: 10px; font-size: 0.82rem; font-weight: 500;
          color: rgba(255,255,255,0.5); cursor: pointer; transition: all 0.18s;
          border: 1px solid transparent; text-decoration: none; position: relative;
          overflow: hidden; white-space: nowrap; background: none;
        }
        .light-mode .sidebar-link { color: rgba(30,27,75,0.55); }
        .sidebar-link:hover { color: rgba(255,255,255,0.85); background: rgba(255,255,255,0.07); }
        .light-mode .sidebar-link:hover { color: rgba(30,27,75,0.85); background: rgba(0,0,0,0.05); }
        .sidebar-link.active {
          color: white; background: linear-gradient(135deg, rgba(var(--primary),0.28), rgba(var(--secondary),0.28));
          border-color: rgba(var(--primary),0.32); box-shadow: 0 2px 12px rgba(var(--primary),0.2);
        }
        .light-mode .sidebar-link.active { color: white; }
        .sidebar-active-dot {
          position: absolute; right: 0.6rem; width: 5px; height: 5px;
          border-radius: 50%; background: rgb(var(--primary));
          box-shadow: 0 0 6px rgb(var(--primary)); margin-left: auto;
        }
        .logout-btn { color: rgba(255,255,255,0.4); }
        .logout-btn:hover { color: #fca5a5; background: rgba(239,68,68,0.12); border-color: rgba(239,68,68,0.2); }
        .light-mode .logout-btn { color: rgba(30,27,75,0.45); }
        .sb-footer { padding: 0.5rem; border-top: 1px solid rgba(255,255,255,0.07); display: flex; flex-direction: column; gap: 0.3rem; }
        .light-mode .sb-footer { border-top-color: rgba(0,0,0,0.07); }
        .sb-user { display: flex; align-items: center; gap: 0.6rem; padding: 0.5rem; border-radius: 10px; background: rgba(255,255,255,0.05); margin-bottom: 0.25rem; }
        .light-mode .sb-user { background: rgba(0,0,0,0.04); }
        .sb-user-avatar {
          width: 32px; height: 32px; border-radius: 8px; flex-shrink: 0;
          background: linear-gradient(135deg, rgba(var(--primary),0.4), rgba(var(--secondary),0.4));
          display: flex; align-items: center; justify-content: center; overflow: hidden;
        }
        /* Theme panel */
        .theme-panel {
          position: absolute; bottom: calc(100% + 4px); left: 0; right: 0;
          background: rgba(8,10,32,0.98); backdrop-filter: blur(32px);
          border: 1px solid rgba(255,255,255,0.1); border-radius: 14px;
          padding: 0.75rem; z-index: 100;
          box-shadow: 0 -8px 40px rgba(0,0,0,0.6);
          animation: themePanelIn 0.2s ease;
        }
        .light-mode .theme-panel {
          background: rgba(255,255,255,0.98);
          border-color: rgba(0,0,0,0.1);
          box-shadow: 0 -8px 40px rgba(0,0,0,0.15);
        }
        @keyframes themePanelIn { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:none} }
        .theme-panel-section { margin-bottom: 0.6rem; }
        .theme-panel-section:last-child { margin-bottom: 0; }
        .theme-panel-label {
          font-size: 0.6rem; font-weight: 700; color: rgba(255,255,255,0.3);
          text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 0.4rem;
        }
        .light-mode .theme-panel-label { color: rgba(30,27,75,0.4); }
        .theme-swatches { display: flex; gap: 0.35rem; flex-wrap: wrap; margin-bottom: 0.35rem; }
        .theme-swatch {
          width: 26px; height: 26px; border-radius: 8px; border: 2px solid transparent;
          cursor: pointer; display: flex; align-items: center; justify-content: center;
          transition: all 0.15s; flex-shrink: 0; position: relative;
        }
        .theme-swatch:hover { transform: scale(1.15); border-color: rgba(255,255,255,0.4); }
        .light-swatch { display: flex; align-items: center; justify-content: center; }
        .theme-row {
          display: flex; align-items: center; gap: 0.5rem; padding: 0.3rem 0.4rem;
          border-radius: 8px; font-size: 0.75rem; color: rgba(255,255,255,0.55);
          cursor: pointer; transition: all 0.15s; border: none; background: none; width: 100%;
          text-align: left;
        }
        .light-mode .theme-row { color: rgba(30,27,75,0.55); }
        .theme-row:hover { background: rgba(255,255,255,0.06); color: rgba(255,255,255,0.85); }
        .light-mode .theme-row:hover { background: rgba(0,0,0,0.05); color: rgba(30,27,75,0.85); }
        .theme-row.active { color: white; background: rgba(255,255,255,0.08); }
        .light-mode .theme-row.active { color: #1e1b4b; background: rgba(0,0,0,0.06); }
      ` }} />
    </aside>
  );
}
