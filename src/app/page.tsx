'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Applicant, BusinessUnit, ClientRequest, ApplicantStatus, STATUS_LABELS } from '@/lib/types';
import { Users, UserCheck, UserX, Briefcase, Building2, TrendingUp, ClipboardList, BarChart3, ArrowUpRight, Calendar, Sparkles } from 'lucide-react';
import { format, isToday, parseISO } from 'date-fns';

const STATUS_BADGE: Record<string,string> = {
  inquiring:'bg-blue-500/20 text-blue-300 border-blue-500/30', for_reference:'bg-purple-500/20 text-purple-300 border-purple-500/30',
  for_endorsement:'bg-indigo-500/20 text-indigo-300 border-indigo-500/30', for_interview:'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  qualified:'bg-teal-500/20 text-teal-300 border-teal-500/30', not_qualified:'bg-red-500/20 text-red-300 border-red-500/30',
  for_requirements:'bg-orange-500/20 text-orange-300 border-orange-500/30', for_hiring:'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  hired:'bg-green-500/20 text-green-300 border-green-500/30', forfeited:'bg-gray-500/20 text-gray-400 border-gray-500/30',
};

const PIPELINE: ApplicantStatus[] = ['inquiring','for_reference','for_endorsement','for_interview','for_requirements','for_hiring','hired'];
const PIPE_COLORS = ['#60a5fa','#c084fc','#818cf8','#fbbf24','#fb923c','#34d399','#4ade80'];

export default function DashboardPage() {
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [businessUnits, setBUs] = useState<BusinessUnit[]>([]);
  const [clientRequests, setCRs] = useState<ClientRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(()=>{
    setMounted(true);
    async function load(){
      const [aR,buR,crR]=await Promise.all([
        supabase.from('applicants').select('*, business_units(name)').order('created_at',{ascending:false}),
        supabase.from('business_units').select('*').order('name'),
        supabase.from('client_requests').select('*, positions(title), business_units(name)').order('created_at',{ascending:false}),
      ]);
      setApplicants((aR.data||[]) as Applicant[]);
      setBUs((buR.data||[]) as BusinessUnit[]);
      setCRs((crR.data||[]) as ClientRequest[]);
      setLoading(false);
    }
    load();
  },[]);

  const byStatus=(s:string)=>applicants.filter(a=>a.status===s).length;
  const hiredToday=applicants.filter(a=>a.status==='hired'&&isToday(parseISO(a.updated_at))).length;
  const todayAll=applicants.filter(a=>isToday(parseISO(a.inquiry_date))).length;

  const STATS=[
    {label:'Total Applicants',val:applicants.length,icon:Users,color:'text-indigo-400',bg:'from-indigo-500/20 to-indigo-600/5 border-indigo-500/20',sub:`${todayAll} today`},
    {label:'Hired Today',val:hiredToday,icon:UserCheck,color:'text-green-400',bg:'from-green-500/20 to-green-600/5 border-green-500/20',sub:`${byStatus('hired')} total hired`},
    {label:'For Interview',val:byStatus('for_interview'),icon:Briefcase,color:'text-yellow-400',bg:'from-yellow-500/20 to-yellow-600/5 border-yellow-500/20',sub:`${byStatus('for_endorsement')} endorsed`},
    {label:'For Requirements',val:byStatus('for_requirements'),icon:ClipboardList,color:'text-orange-400',bg:'from-orange-500/20 to-orange-600/5 border-orange-500/20',sub:`${byStatus('for_hiring')} ready`},
    {label:'Business Units',val:businessUnits.length,icon:Building2,color:'text-teal-400',bg:'from-teal-500/20 to-teal-600/5 border-teal-500/20',sub:`${clientRequests.length} requests`},
    {label:'Forfeited',val:byStatus('forfeited'),icon:UserX,color:'text-red-400',bg:'from-red-500/20 to-red-600/5 border-red-500/20',sub:'Dropped'},
  ];

  const buStats=businessUnits.map(bu=>{
    const buApps=applicants.filter(a=>a.business_unit_id===bu.id);
    const buReqs=clientRequests.filter(r=>r.business_unit_id===bu.id);
    return {bu,count:buApps.length,needed:buReqs.reduce((s,r)=>s+r.quantity_needed,0),hired:buReqs.reduce((s,r)=>s+r.quantity_hired,0)};
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Sparkles size={18} className="text-indigo-400"/>
            <span className="text-xs font-semibold text-indigo-400 uppercase tracking-widest">Dashboard</span>
          </div>
          <h1 className="text-2xl font-black text-white">Overview</h1>
          <p className="text-sm text-white/40 mt-0.5 flex items-center gap-1"><Calendar size={12}/>{format(new Date(),'EEEE, MMMM d, yyyy')}</p>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {STATS.map((s,i)=>(
          <div key={s.label} className={`glass rounded-2xl p-5 bg-gradient-to-br ${s.bg} border card-hover animate-slide-up`} style={{animationDelay:`${i*0.07}s`,animationFillMode:'both'}}>
            <div className="flex items-start justify-between mb-3">
              <div className={`${s.color} p-2 rounded-xl`} style={{background:'rgba(255,255,255,0.07)'}}><s.icon size={20}/></div>
              <ArrowUpRight size={13} className="text-white/20"/>
            </div>
            {loading?<div className="h-9 w-16 rounded-lg shimmer mb-1"/>:<div className={`text-3xl font-black ${s.color} animate-count`}>{s.val}</div>}
            <div className="text-xs font-semibold text-white/65 mt-1">{s.label}</div>
            <div className="text-xs text-white/30 mt-0.5">{s.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Pipeline */}
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-5"><TrendingUp size={17} className="text-indigo-400"/><h2 className="text-sm font-bold text-white">Applicant Pipeline</h2></div>
          <div className="space-y-2.5">
            {PIPELINE.map((status,i)=>{
              const cnt=byStatus(status);
              const max=Math.max(...PIPELINE.map(s=>byStatus(s)),1);
              const pct=(cnt/max)*100;
              return(
                <div key={status} className="flex items-center gap-3">
                  <div className="text-xs text-white/40 w-28 shrink-0 truncate">{STATUS_LABELS[status]}</div>
                  <div className="flex-1 h-2 rounded-full overflow-hidden" style={{background:'rgba(255,255,255,0.06)'}}>
                    {mounted&&<div className="h-full rounded-full transition-all duration-1000 ease-out" style={{width:`${pct}%`,background:PIPE_COLORS[i],boxShadow:`0 0 8px ${PIPE_COLORS[i]}60`,transitionDelay:`${i*0.1}s`}}/>}
                  </div>
                  <div className="text-xs font-bold w-5 text-right" style={{color:PIPE_COLORS[i]}}>{cnt}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Client Requests */}
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-5"><Building2 size={17} className="text-teal-400"/><h2 className="text-sm font-bold text-white">Client Requests</h2></div>
          {loading?<div className="space-y-3">{[1,2,3].map(i=><div key={i} className="h-12 rounded-xl shimmer"/>)}</div>
          :buStats.length===0?<div className="text-center py-8 text-white/30 text-sm">No business units yet</div>
          :<div className="space-y-3">
            {buStats.map(({bu,count,needed,hired})=>{
              const pct=needed>0?Math.min((hired/needed)*100,100):0;
              const remaining=needed-hired;
              return(
                <div key={bu.id} className="p-3 rounded-xl transition-colors hover:bg-white/5" style={{background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.08)'}}>
                  <div className="flex items-center justify-between mb-2">
                    <div><div className="text-sm font-semibold text-white">{bu.name}</div><div className="text-xs text-white/40">{bu.location} · {count} applicants</div></div>
                    <div className="text-right"><span className="text-sm font-black text-teal-400">{hired}</span><span className="text-xs text-white/40">/{needed}</span></div>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{background:'rgba(255,255,255,0.08)'}}>
                    {mounted&&<div className="h-full rounded-full bg-gradient-to-r from-teal-500 to-green-500 transition-all duration-1000" style={{width:`${pct}%`}}/>}
                  </div>
                  {remaining>0&&<div className="text-xs text-amber-400/70 mt-1">{remaining} slot{remaining>1?'s':''} remaining</div>}
                </div>
              );
            })}
          </div>}
        </div>
      </div>

      {/* Recent Applicants */}
      <div className="glass rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2"><BarChart3 size={17} className="text-violet-400"/><h2 className="text-sm font-bold text-white">Recent Applicants</h2></div>
          <a href="/applicants" className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors font-medium">View all →</a>
        </div>
        {loading?<div className="space-y-2">{[1,2,3,4].map(i=><div key={i} className="h-10 rounded-lg shimmer"/>)}</div>
        :applicants.length===0?<div className="text-center py-8 text-white/30 text-sm">No applicants yet</div>
        :<div className="overflow-x-auto">
          <table className="table-glass">
            <thead><tr><th>Name</th><th>Position</th><th>Type</th><th>Client</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {applicants.slice(0,10).map(a=>(
                <tr key={a.id}>
                  <td className="font-semibold">{a.name}</td>
                  <td className="text-white/60 text-sm">{a.position}</td>
                  <td><span className={`badge ${a.application_type==='online'?'bg-blue-500/15 text-blue-300 border-blue-500/25':'bg-purple-500/15 text-purple-300 border-purple-500/25'}`}>{a.application_type==='online'?'Online':'Walk-in'}</span></td>
                  <td className="text-white/50 text-xs">{(a.business_units as any)?.name||'—'}</td>
                  <td><span className={`badge ${STATUS_BADGE[a.status]||''}`}>{STATUS_LABELS[a.status as ApplicantStatus]}</span></td>
                  <td className="text-white/40 text-xs">{format(parseISO(a.inquiry_date),'MMM d, yy')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>}
      </div>
    </div>
  );
}
