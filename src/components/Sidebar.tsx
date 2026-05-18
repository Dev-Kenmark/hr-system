'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  LayoutDashboard, Users, Building2, UserCheck, LogOut,
  Briefcase, BarChart3, ShieldCheck, ChevronDown, Menu, X
} from 'lucide-react';
import { getSession, clearSession } from '@/lib/auth';
import type { SystemUser } from '@/lib/auth';

const NAV = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard, perm: 'perm_dashboard' },
  { href: '/applicants', label: 'Applicants', icon: Users, perm: 'perm_applicants_view' },
  { href: '/business-units', label: 'Business Units', icon: Building2, perm: 'perm_business_units_view' },
  { href: '/hr-management', label: 'HR Management', icon: BarChart3, perm: 'perm_hr_management' },
  { href: '/hr-registry', label: 'HR Registry', icon: UserCheck, perm: 'perm_hr_registry_view' },
  { href: '/user-management', label: 'User Management', icon: ShieldCheck, perm: 'perm_user_management' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SystemUser | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    setUser(getSession());
  }, [pathname]);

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

  return (
    <aside className="sidebar" style={{ width: collapsed ? 64 : 240 }}>
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <Briefcase size={18} color="white" />
        </div>
        {!collapsed && (
          <div className="sidebar-logo-text">
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'white', lineHeight: 1.2 }}>AMS Portal</div>
            <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.35)' }}>HR Management</div>
          </div>
        )}
        <button className="sidebar-collapse-btn" onClick={() => setCollapsed(p => !p)}>
          {collapsed ? <Menu size={14} /> : <X size={14} />}
        </button>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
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

      {/* User footer */}
      <div className="sidebar-footer">
        {user && !collapsed && (
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">
              {user.photo_url
                ? <img src={user.photo_url} alt={user.display_name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px' }} />
                : <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#a5b4fc' }}>
                    {user.display_name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
                  </span>
              }
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'white', truncate: true, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user.display_name}
              </div>
              <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.35)', textTransform: 'capitalize' }}>{user.role}</div>
            </div>
          </div>
        )}
        <button onClick={handleLogout} className={`sidebar-link logout-btn ${collapsed ? 'collapsed' : ''}`} title="Sign out">
          <LogOut size={16} style={{ flexShrink: 0 }} />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>

      <style>{`
        .sidebar {
          position: fixed; left: 0; top: 0; height: 100vh;
          background: rgba(5,7,20,0.92);
          backdrop-filter: blur(32px);
          border-right: 1px solid rgba(255,255,255,0.08);
          display: flex; flex-direction: column; z-index: 40;
          transition: width 0.25s cubic-bezier(0.16,1,0.3,1);
          overflow: hidden;
        }
        .sidebar-logo {
          display: flex; align-items: center; gap: 0.6rem;
          padding: 1.1rem 0.75rem; border-bottom: 1px solid rgba(255,255,255,0.07);
          position: relative;
        }
        .sidebar-logo-icon {
          width: 34px; height: 34px; border-radius: 10px; flex-shrink: 0;
          background: linear-gradient(135deg,#6366f1,#8b5cf6);
          display: flex; align-items: center; justify-content: center;
          box-shadow: 0 4px 12px rgba(99,102,241,0.4);
        }
        .sidebar-logo-text { flex: 1; min-width: 0; }
        .sidebar-collapse-btn {
          margin-left: auto; width: 24px; height: 24px; border-radius: 6px;
          background: rgba(255,255,255,0.07); border: none; color: rgba(255,255,255,0.4);
          cursor: pointer; display: flex; align-items: center; justify-content: center;
          flex-shrink: 0; transition: all 0.15s;
        }
        .sidebar-collapse-btn:hover { background: rgba(255,255,255,0.14); color: white; }
        .sidebar-nav { flex: 1; padding: 0.75rem 0.5rem; display: flex; flex-direction: column; gap: 2px; overflow-y: auto; }
        .sidebar-link {
          display: flex; align-items: center; gap: 0.65rem; padding: 0.6rem 0.7rem;
          border-radius: 10px; font-size: 0.82rem; font-weight: 500;
          color: rgba(255,255,255,0.5); cursor: pointer; transition: all 0.18s;
          border: 1px solid transparent; text-decoration: none; position: relative; overflow: hidden;
          white-space: nowrap;
        }
        .sidebar-link:hover { color: rgba(255,255,255,0.85); background: rgba(255,255,255,0.07); }
        .sidebar-link.active {
          color: white; background: linear-gradient(135deg,rgba(99,102,241,0.28),rgba(139,92,246,0.28));
          border-color: rgba(99,102,241,0.32); box-shadow: 0 2px 12px rgba(99,102,241,0.2);
        }
        .sidebar-active-dot {
          position: absolute; right: 0.6rem; width: 5px; height: 5px;
          border-radius: 50%; background: #818cf8;
          box-shadow: 0 0 6px #818cf8; margin-left: auto;
        }
        .sidebar-footer { padding: 0.5rem; border-top: 1px solid rgba(255,255,255,0.07); display: flex; flex-direction: column; gap: 0.3rem; }
        .sidebar-user { display: flex; align-items: center; gap: 0.6rem; padding: 0.5rem; border-radius: 10px; background: rgba(255,255,255,0.05); margin-bottom: 0.25rem; }
        .sidebar-user-avatar {
          width: 32px; height: 32px; border-radius: 8px; flex-shrink: 0;
          background: linear-gradient(135deg,rgba(99,102,241,0.4),rgba(139,92,246,0.4));
          display: flex; align-items: center; justify-content: center; overflow: hidden;
        }
        .logout-btn { color: rgba(255,255,255,0.4); }
        .logout-btn:hover { color: #fca5a5; background: rgba(239,68,68,0.12); border-color: rgba(239,68,68,0.2); }
      `}</style>
    </aside>
  );
}
