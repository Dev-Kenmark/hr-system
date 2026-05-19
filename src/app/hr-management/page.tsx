'use client';
import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Applicant, ApplicantStatus, BusinessUnit } from '@/lib/types';
import {
  BarChart3, Users, Award, Calendar, UserX, TrendingUp,
  Building2, ChevronDown, Check, Loader2,
} from 'lucide-react';
import { isToday, parseISO } from 'date-fns';

interface HRSystemUser {
  id: string;
  display_name: string;
  photo_url?: string;
  role: string;
  hr_position?: string;
  hr_user_id?: string;
  assigned_business_unit_ids?: string[];
  is_active: boolean;
}

const STAGES: { key: ApplicantStatus; label: string; color: string }[] = [
  { key: 'inquiring',       label: 'Inquired',     color: '#60a5fa' },
  { key: 'for_endorsement', label: 'Endorsed',     color: '#818cf8' },
  { key: 'for_interview',   label: 'Interviewed',  color: '#fbbf24' },
  { key: 'for_requirements',label: 'Requirements', color: '#fb923c' },
  { key: 'for_hiring',      label: 'For Hiring',   color: '#34d399' },
  { key: 'hired',           label: 'Hired',        color: '#4ade80' },
  { key: 'forfeited',       label: 'Forfeited',    color: '#9ca3af' },
];

const POS_COLORS: Record<string, string> = {
  'HR Supervisor': 'bg-violet-500/20 text-violet-300 border-violet-500/30',
  'HR Manager':    'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
  'HR Assistant':  'bg-blue-500/20 text-blue-300 border-blue-500/30',
  'Recruiter':     'bg-teal-500/20 text-teal-300 border-teal-500/30',
};

function BUMultiSelect({ hrUser, businessUnits, onAssign }: {
  hrUser: HRSystemUser;
  businessUnits: BusinessUnit[];
  onAssign: (hrId: string, buIds: string[]) => Promise<void>;
}) {
  const [open, setOpen]     = useState(false);
  const [saving, setSaving] = useState(false);
  const selected = hrUser.assigned_business_unit_ids || [];

  const toggle = async (buId: string) => {
    const next = selected.includes(buId) ? selected.filter(id => id !== buId) : [...selected, buId];
    setSaving(true);
    await onAssign(hrUser.id, next);
    setSaving(false);
  };

  const label = selected.length === 0
    ? 'Assign Business Units'
    : selected.length === 1
      ? (businessUnits.find(b => b.id === selected[0])?.name ?? '1 unit')
      : `${selected.length} units assigned`;

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(p => !p)}
        className="btn-ghost text-xs py-1.5 px-2.5 w-full flex items-center gap-1.5"
        disabled={saving}
      >
        {saving ? <Loader2 size={12} className="animate-spin" /> : <Building2 size={12} />}
        <span className="truncate flex-1 text-left">{label}</span>
        <ChevronDown size={11} />
      </button>
      {open && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 40 }} onClick={() => setOpen(false)} />
          <div style={{ position: 'absolute', bottom: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 50, background: 'rgba(8,10,32,0.98)', backdropFilter: 'blur(24px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: '0.4rem', boxShadow: '0 -8px 32px rgba(0,0,0,0.6)', maxHeight: 220, overflowY: 'auto' }}>
            {businessUnits.map(b => {
              const checked = selected.includes(b.id);
              return (
                <button key={b.id} onClick={() => toggle(b.id)} className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs text-white/70 hover:bg-white/08 hover:text-white transition-colors text-left">
                  <div style={{ width: 14, height: 14, borderRadius: 4, border: checked ? '2px solid #6366f1' : '2px solid rgba(255,255,255,0.2)', background: checked ? '#6366f1' : 'transparent', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {checked && <Check size={9} className="text-white" />}
                  </div>
                  <span className="flex-1 truncate">{b.name}</span>
                </button>
              );
            })}
            {businessUnits.length === 0 && <p className="text-xs text-white/30 px-3 py-2">No business units</p>}
          </div>
        </>
      )}
    </div>
  );
}

export default function HRManagementPage() {
  const [hrUsers, setHrUsers]         = useState<HRSystemUser[]>([]);
  const [applicants, setApplicants]   = useState<Applicant[]>([]);
  const [businessUnits, setBusinessUnits] = useState<BusinessUnit[]>([]);
  const [loading, setLoading]         = useState(true);

  const load = useCallback(async () => {
    const [hrR, appR, buR] = await Promise.all([
      supabase.from('system_users').select('id,display_name,photo_url,role,hr_position,hr_user_id,assigned_business_unit_ids,is_active').eq('role', 'hr').eq('is_active', true).order('display_name'),
      supabase.from('applicants').select('*, hr_users(first_name,last_name), business_units(name)').order('created_at', { ascending: false }),
      supabase.from('business_units').select('id,name,location').order('name'),
    ]);
    setHrUsers((hrR.data || []) as HRSystemUser[]);
    setApplicants((appR.data || []) as Applicant[]);
    setBusinessUnits((buR.data || []) as BusinessUnit[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const getHrStats = (hrUserId: string | undefined) => {
    if (!hrUserId) return { total: 0, today: 0, statuses: {}, recent: [] };
    const hrApps   = applicants.filter(a => a.hr_user_id === hrUserId);
    const todayApp = hrApps.filter(a => isToday(parseISO(a.inquiry_date)));
    const statuses: Record<string, number> = {};
    for (const a of hrApps) statuses[a.status] = (statuses[a.status] || 0) + 1;
    return { total: hrApps.length, today: todayApp.length, statuses, recent: hrApps.slice(0, 3) };
  };

  const assignBusinessUnit = async (hrSystemUserId: string, buIds: string[]) => {
    await supabase.from('system_users').update({ assigned_business_unit_ids: buIds }).eq('id', hrSystemUserId);
    setHrUsers(prev => prev.map(u => u.id === hrSystemUserId ? { ...u, assigned_business_unit_ids: buIds } : u));
  };

  const totalApps     = applicants.length;
  const todayApps     = applicants.filter(a => isToday(parseISO(a.inquiry_date)));
  const hiredCount    = applicants.filter(a => a.status === 'hired').length;
  const forfeitedCount= applicants.filter(a => a.status === 'forfeited').length;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">HR Management</h1>
        <p className="text-sm text-white/45 mt-0.5">Monitor HR staff performance and applicant pipeline — manage users in <span className="text-indigo-400">User Management</span></p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Applicants', val: totalApps,      icon: Users,    color: 'text-indigo-400', bg: 'from-indigo-500/20 to-indigo-600/10 border-indigo-500/25' },
          { label: "Today's Inquiries", val: todayApps.length, icon: Calendar, color: 'text-blue-400',   bg: 'from-blue-500/20 to-blue-600/10 border-blue-500/25' },
          { label: 'Total Hired',       val: hiredCount,    icon: Award,    color: 'text-green-400',  bg: 'from-green-500/20 to-green-600/10 border-green-500/25' },
          { label: 'Forfeited',         val: forfeitedCount,icon: UserX,    color: 'text-red-400',    bg: 'from-red-500/20 to-red-600/10 border-red-500/25' },
        ].map(s => (
          <div key={s.label} className={`glass rounded-2xl p-4 bg-gradient-to-br ${s.bg} border card-hover`}>
            <div className={`${s.color} mb-2`}><s.icon size={22} /></div>
            <div className={`text-3xl font-black ${s.color}`}>{s.val}</div>
            <div className="text-xs text-white/55 mt-1 font-semibold">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Pipeline today */}
      <div className="glass rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp size={18} className="text-indigo-400" />
          <h2 className="text-sm font-bold text-white">Pipeline Breakdown — Today</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {STAGES.map(s => {
            const cnt   = todayApps.filter(a => a.status === s.key).length;
            const total = applicants.filter(a => a.status === s.key).length;
            return (
              <div key={s.key} className="p-3 rounded-xl text-center" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div className="text-2xl font-black" style={{ color: s.color }}>{cnt}</div>
                <div className="text-xs text-white/40 mt-0.5">Today</div>
                <div className="text-xs font-semibold text-white/60 mt-1 leading-tight">{s.label}</div>
                <div className="text-xs text-white/30 mt-0.5">({total} total)</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* HR Staff cards */}
      <div>
        <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
          <BarChart3 size={18} className="text-violet-400" />HR Staff Performance
          <span className="text-xs text-white/30 font-normal ml-1">— read-only monitoring. To add/remove staff, use User Management.</span>
        </h2>

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-52 rounded-2xl shimmer" />)}
          </div>
        ) : hrUsers.length === 0 ? (
          <div className="glass rounded-2xl p-12 text-center text-white/30 text-sm">
            No active HR staff. Create users with the <strong className="text-white/50">HR role</strong> in User Management — they will appear here automatically.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {hrUsers.map(hr => {
              const stats = getHrStats(hr.hr_user_id);
              const assignedBUs = businessUnits.filter(b => (hr.assigned_business_unit_ids || []).includes(b.id));
              return (
                <div key={hr.id} className="glass rounded-2xl p-5 card-hover">
                  {/* Header */}
                  <div className="flex items-center gap-3 mb-3">
                    <div className="relative">
                      {hr.photo_url
                        ? <img src={hr.photo_url} alt={hr.display_name} className="w-12 h-12 rounded-xl object-cover" style={{ border: '2px solid rgba(99,102,241,0.4)' }} />
                        : <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,rgba(99,102,241,0.3),rgba(139,92,246,0.3))', border: '2px solid rgba(99,102,241,0.3)' }}>
                            <span className="font-bold text-indigo-300 text-base">
                              {hr.display_name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
                            </span>
                          </div>
                      }
                      <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-green-500 border-2 border-[#060818]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-white truncate">{hr.display_name}</div>
                      <span className={`badge text-xs ${POS_COLORS[hr.hr_position || ''] || 'bg-gray-500/20 text-gray-300 border-gray-500/30'}`}>
                        {hr.hr_position || 'HR Staff'}
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-black text-indigo-400">{stats.total}</div>
                      <div className="text-xs text-white/40">total</div>
                    </div>
                  </div>

                  {/* Business unit assignment */}
                  <div className="mb-3">
                    {assignedBUs.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-1.5">
                        {assignedBUs.map(b => (
                          <span key={b.id} className="text-xs text-indigo-300 flex items-center gap-1">
                            <Building2 size={10} className="text-indigo-400" />{b.name}
                          </span>
                        ))}
                      </div>
                    )}
                    <BUMultiSelect hrUser={hr} businessUnits={businessUnits} onAssign={assignBusinessUnit} />
                  </div>

                  {/* Today strip */}
                  <div className="flex items-center gap-2 p-2.5 rounded-xl mb-3" style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}>
                    <Calendar size={14} className="text-indigo-400" />
                    <span className="text-xs text-indigo-300 font-semibold">Today: {stats.today} applicants handled</span>
                  </div>

                  {/* Stage breakdown */}
                  {Object.keys(stats.statuses).length > 0 && (
                    <div className="grid grid-cols-3 gap-2 mb-3">
                      {STAGES.slice(0, 6).map(s => {
                        const cnt = stats.statuses[s.key] || 0;
                        if (cnt === 0) return null;
                        return (
                          <div key={s.key} className="p-2 rounded-lg text-center" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
                            <div className="text-lg font-bold" style={{ color: s.color }}>{cnt}</div>
                            <div className="text-xs text-white/40 leading-tight">{s.label}</div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Recent */}
                  {stats.recent.length > 0 && (
                    <div className="pt-3 border-t border-white/8">
                      <div className="text-xs text-white/35 mb-2 font-semibold uppercase tracking-wide">Recent</div>
                      <div className="space-y-1">
                        {stats.recent.map(a => (
                          <div key={a.id} className="flex items-center gap-2 text-xs">
                            <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: STAGES.find(s => s.key === a.status)?.color || '#6b7280' }} />
                            <span className="text-white/70 font-medium truncate flex-1">{a.name}</span>
                            <span className="text-white/35 truncate">{a.position}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
