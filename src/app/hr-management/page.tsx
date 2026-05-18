'use client';
import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { HRUser, Applicant, ApplicantStatus } from '@/lib/types';
import { BarChart3, Users, UserCheck, Briefcase, ClipboardList, TrendingUp, Award, Calendar, UserX, ArrowRight } from 'lucide-react';
import { format, isToday, parseISO } from 'date-fns';

const STAGES: { key: ApplicantStatus; label: string; color: string }[] = [
  { key: 'inquiring', label: 'Inquired', color: '#60a5fa' },
  { key: 'for_endorsement', label: 'Endorsed', color: '#818cf8' },
  { key: 'for_interview', label: 'Interviewed', color: '#fbbf24' },
  { key: 'for_requirements', label: 'Requirements', color: '#fb923c' },
  { key: 'for_hiring', label: 'For Hiring', color: '#34d399' },
  { key: 'hired', label: 'Hired', color: '#4ade80' },
  { key: 'forfeited', label: 'Forfeited', color: '#9ca3af' },
];

export default function HRManagementPage() {
  const [hrUsers, setHrUsers] = useState<HRUser[]>([]);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [hrR, appR] = await Promise.all([
      supabase.from('hr_users').select('*').eq('is_active', true).order('first_name'),
      supabase.from('applicants').select('*, hr_users(first_name,last_name), business_units(name)').order('created_at', { ascending: false }),
    ]);
    setHrUsers((hrR.data || []) as HRUser[]);
    setApplicants((appR.data || []) as Applicant[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const getHrStats = (hrId: string) => {
    const hrApps = applicants.filter(a => a.hr_user_id === hrId);
    const todayApps = hrApps.filter(a => isToday(parseISO(a.inquiry_date)));
    const statuses: Record<string, number> = {};
    const todayStatuses: Record<string, number> = {};
    for (const a of hrApps) statuses[a.status] = (statuses[a.status] || 0) + 1;
    for (const a of todayApps) todayStatuses[a.status] = (todayStatuses[a.status] || 0) + 1;
    return { total: hrApps.length, today: todayApps.length, statuses, todayStatuses, recent: hrApps.slice(0, 3) };
  };

  // Overall stats
  const totalApps = applicants.length;
  const todayApps = applicants.filter(a => isToday(parseISO(a.inquiry_date)));
  const hiredCount = applicants.filter(a => a.status === 'hired').length;
  const forfeitedCount = applicants.filter(a => a.status === 'forfeited').length;

  const positionCounts: Record<string, string> = {
    'HR Supervisor': 'bg-violet-500/20 text-violet-300 border-violet-500/30',
    'HR Manager': 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
    'HR Assistant': 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    'Recruiter': 'bg-teal-500/20 text-teal-300 border-teal-500/30',
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">HR Management</h1>
        <p className="text-sm text-white/45 mt-0.5">Monitor HR team performance and applicant pipeline activity</p>
      </div>

      {/* Overall KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Applicants', val: totalApps, icon: Users, color: 'text-indigo-400', bg: 'from-indigo-500/20 to-indigo-600/10 border-indigo-500/25' },
          { label: "Today's Inquiries", val: todayApps.length, icon: Calendar, color: 'text-blue-400', bg: 'from-blue-500/20 to-blue-600/10 border-blue-500/25' },
          { label: 'Total Hired', val: hiredCount, icon: Award, color: 'text-green-400', bg: 'from-green-500/20 to-green-600/10 border-green-500/25' },
          { label: 'Forfeited', val: forfeitedCount, icon: UserX, color: 'text-red-400', bg: 'from-red-500/20 to-red-600/10 border-red-500/25' },
        ].map(s => (
          <div key={s.label} className={`glass rounded-2xl p-4 bg-gradient-to-br ${s.bg} border card-hover`}>
            <div className={`${s.color} mb-2`}><s.icon size={22}/></div>
            <div className={`text-3xl font-black ${s.color}`}>{s.val}</div>
            <div className="text-xs text-white/55 mt-1 font-semibold">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Pipeline Overview */}
      <div className="glass rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4"><TrendingUp size={18} className="text-indigo-400"/><h2 className="text-sm font-bold text-white">Pipeline Breakdown — Today</h2></div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {STAGES.map(s => {
            const cnt = todayApps.filter(a => a.status === s.key).length;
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

      {/* HR Staff Cards */}
      <div>
        <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
          <BarChart3 size={18} className="text-violet-400"/>HR Staff Performance
        </h2>
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[1,2,3,4].map(i=><div key={i} className="h-48 rounded-2xl shimmer"/>)}
          </div>
        ) : hrUsers.length === 0 ? (
          <div className="glass rounded-2xl p-12 text-center text-white/30 text-sm">No HR staff registered yet.</div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {hrUsers.map(hr => {
              const stats = getHrStats(hr.id);
              return (
                <div key={hr.id} className="glass rounded-2xl p-5 card-hover">
                  {/* HR Header */}
                  <div className="flex items-center gap-3 mb-4">
                    <div className="relative">
                      {hr.photo_url
                        ? <img src={hr.photo_url} alt={hr.first_name} className="w-12 h-12 rounded-xl object-cover" style={{ border: '2px solid rgba(99,102,241,0.4)' }}/>
                        : <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,rgba(99,102,241,0.3),rgba(139,92,246,0.3))', border: '2px solid rgba(99,102,241,0.3)' }}>
                            <span className="font-bold text-indigo-300 text-base">{hr.first_name[0]}{hr.last_name[0]}</span>
                          </div>
                      }
                      <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-green-500 border-2 border-[#060818]"/>
                    </div>
                    <div>
                      <div className="font-bold text-white">{hr.first_name} {hr.last_name}</div>
                      <span className={`badge text-xs ${positionCounts[hr.position||''] || 'bg-gray-500/20 text-gray-300 border-gray-500/30'}`}>
                        {hr.position || 'Staff'}
                      </span>
                    </div>
                    <div className="ml-auto text-right">
                      <div className="text-2xl font-black text-indigo-400">{stats.total}</div>
                      <div className="text-xs text-white/40">total</div>
                    </div>
                  </div>

                  {/* Today stat strip */}
                  <div className="flex items-center gap-2 p-2.5 rounded-xl mb-3" style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}>
                    <Calendar size={14} className="text-indigo-400"/>
                    <span className="text-xs text-indigo-300 font-semibold">Today: {stats.today} applicants handled</span>
                  </div>

                  {/* Stage breakdown */}
                  <div className="grid grid-cols-3 gap-2">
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

                  {/* Recent applicants */}
                  {stats.recent.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-white/8">
                      <div className="text-xs text-white/35 mb-2 font-semibold uppercase tracking-wide">Recent</div>
                      <div className="space-y-1">
                        {stats.recent.map(a => (
                          <div key={a.id} className="flex items-center gap-2 text-xs">
                            <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: STAGES.find(s => s.key === a.status)?.color || '#6b7280' }}/>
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
