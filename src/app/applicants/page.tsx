'use client';
import { useEffect, useState, useRef, useCallback } from 'react';
import { supabase, uploadFile } from '@/lib/supabase';
import {
  Applicant, BusinessUnit, HRUser, ApplicantRequirements, ApplicantStatus,
  ClientRequest, REQUIREMENT_KEYS, STATUS_LABELS,
} from '@/lib/types';
import Modal from '@/components/ui/Modal';
import { swalConfirm, swalSuccess, swalError, swalToast } from '@/lib/swal';
import {
  Plus, UserX, CheckCircle, XCircle, Upload, FileText, Eye, ArrowRight,
  Search, RefreshCw, ClipboardCheck, UserCheck, Loader2, X, RotateCcw,
  Calendar, ChevronDown,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { getSession, SystemUser } from '@/lib/auth';

const TABS = [
  { key: 'inquiring',        label: 'Inquiring',        color: '#60a5fa' },
  { key: 'for_reference',    label: 'For Reference',    color: '#c084fc' },
  { key: 'for_endorsement',  label: 'For Endorsement',  color: '#818cf8' },
  { key: 'for_interview',    label: 'For Interview',    color: '#fbbf24' },
  { key: 'for_requirements', label: 'For Requirements', color: '#fb923c' },
  { key: 'for_hiring',       label: 'For Deployment',   color: '#34d399' },
  { key: 'not_hired',        label: 'Not Hired',        color: '#f87171' },
  { key: 'hired',            label: 'Hired',            color: '#4ade80' },
  { key: 'forfeited',        label: 'Forfeited',        color: '#9ca3af' },
];

const SB: Record<string, string> = {
  inquiring: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  for_reference: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
  for_endorsement: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
  for_interview: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  qualified: 'bg-teal-500/20 text-teal-300 border-teal-500/30',
  not_qualified: 'bg-red-500/20 text-red-300 border-red-500/30',
  for_requirements: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  for_hiring: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  not_hired: 'bg-red-500/20 text-red-300 border-red-500/30',
  hired: 'bg-green-500/20 text-green-300 border-green-500/30',
  forfeited: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
};

// Pipeline order for backward revert
const PIPELINE = ['inquiring','for_reference','for_endorsement','for_interview','for_requirements','for_hiring'];

interface InquiryForm {
  inquiry_date: string; name: string; gender: string; position: string;
  application_type: string; contact_no: string; email: string;
  status: string; remarks: string; hr_user_id: string;
}
const EMPTY_FORM: InquiryForm = {
  inquiry_date: new Date().toISOString().split('T')[0], name: '', gender: '',
  position: '', application_type: 'walkin', contact_no: '', email: '',
  status: 'for_endorsement', remarks: '', hr_user_id: '',
};

export default function ApplicantsPage() {
  const [activeTab, setActiveTab]     = useState('inquiring');
  const [applicants, setApplicants]   = useState<Applicant[]>([]);
  const [businessUnits, setBUs]       = useState<BusinessUnit[]>([]);
  const [hrUsers, setHrUsers]         = useState<HRUser[]>([]);
  const [clientRequests, setCRs]      = useState<ClientRequest[]>([]);
  const [reqsMap, setReqsMap]         = useState<Record<string, ApplicantRequirements>>({});
  const [loading, setLoading]         = useState(true);
  const [submitting, setSubmitting]   = useState(false);
  const [search, setSearch]           = useState('');
  const [session, setSession]         = useState<SystemUser | null>(null);
  const [mounted, setMounted]         = useState(false);

  useEffect(() => { setSession(getSession()); setMounted(true); }, []);
  const canManage   = mounted && (session?.role === 'admin' || !!session?.perm_applicants_manage);
  const canRevert   = mounted && (session?.role === 'admin' || !!(session as any)?.perm_revert_status);

  // ── Inquiry form ──
  const [showForm, setShowForm] = useState(false);
  const [form, setForm]         = useState<InquiryForm>(EMPTY_FORM);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // ── Endorse modal ──
  const [endorseModal, setEndorseModal]   = useState<{ open: boolean; applicant: Applicant | null }>({ open: false, applicant: null });
  const [selectedBU, setSelectedBU]       = useState('');
  const [selectedPos, setSelectedPos]     = useState('');
  const [buPositions, setBuPositions]     = useState<any[]>([]);

  // ── Interview modal (for_endorsement → for_interview) ──
  const [intModal, setIntModal]       = useState<{ open: boolean; applicant: Applicant | null }>({ open: false, applicant: null });
  const [intBU, setIntBU]             = useState('');
  const [intPos, setIntPos]           = useState('');
  const [intDate, setIntDate]         = useState('');
  const [intPositions, setIntPositions] = useState<any[]>([]);

  // ── Requirements modal ──
  const [reqModal, setReqModal]   = useState<{ open: boolean; applicant: Applicant | null; reqs: ApplicantRequirements | null }>({ open: false, applicant: null, reqs: null });
  const [reqSaving, setReqSaving] = useState(false);

  // ── Hiring modal ──
  const [hiringModal, setHiringModal] = useState<{ open: boolean; applicant: Applicant | null }>({ open: false, applicant: null });
  const [dateHired, setDateHired]     = useState('');
  const [posHired, setPosHired]       = useState('');

  // ── Revert modal ──
  const [revertModal, setRevertModal] = useState<{ open: boolean; applicant: Applicant | null }>({ open: false, applicant: null });
  const [revertTarget, setRevertTarget] = useState('');

  // ── Load ──
  const load = useCallback(async () => {
    const [aR, buR, hrR, crR] = await Promise.all([
      supabase.from('applicants').select('*, hr_users(first_name,last_name,position), business_units(name,location), positions(title)').order('created_at', { ascending: false }),
      supabase.from('business_units').select('*, positions(*)').order('name'),
      supabase.from('hr_users').select('*').eq('is_active', true).order('first_name'),
      supabase.from('client_requests').select('*, positions(title)').order('created_at'),
    ]);
    const apps = (aR.data || []) as Applicant[];
    setApplicants(apps);
    setBUs((buR.data || []) as BusinessUnit[]);
    setHrUsers((hrR.data || []) as HRUser[]);
    setCRs((crR.data || []) as ClientRequest[]);
    const reqIds = apps.filter(a => a.status === 'for_requirements').map(a => a.id);
    if (reqIds.length > 0) {
      const { data: reqs } = await supabase.from('applicant_requirements').select('*').in('applicant_id', reqIds);
      const m: Record<string, ApplicantRequirements> = {};
      for (const r of (reqs || [])) m[r.applicant_id] = r as ApplicantRequirements;
      setReqsMap(m);
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const counts  = TABS.reduce((a, t) => ({ ...a, [t.key]: applicants.filter(ap => ap.status === t.key).length }), {} as Record<string, number>);
  const tabApps = applicants.filter(a => a.status === activeTab).filter(a => !search || a.name.toLowerCase().includes(search.toLowerCase()) || a.position.toLowerCase().includes(search.toLowerCase()));

  const setF = (k: keyof InquiryForm, v: string) => setForm(p => ({ ...p, [k]: v }));

  // ── Change status ──
  const changeStatus = async (a: Applicant, ns: ApplicantStatus, extra?: Record<string, any>) => {
    const { error } = await supabase.from('applicants').update({ status: ns, ...extra }).eq('id', a.id);
    if (error) { swalError('Error', error.message); return false; }
    await supabase.from('status_logs').insert({ applicant_id: a.id, from_status: a.status, to_status: ns });
    await load(); return true;
  };

  // ── Submit inquiry ──
  const handleSubmit = async () => {
    if (!form.name.trim() || !form.position.trim()) { swalError('Required Fields', 'Name and Position are required.'); return; }
    const ok = await swalConfirm({ title: 'Register Applicant?', text: `Add <strong>${form.name}</strong> as a new applicant?`, confirmText: 'Yes, Register' });
    if (!ok) return;
    setSubmitting(true);
    try {
      let resume_url: string | undefined;
      if (resumeFile) {
        const path = `resumes/${Date.now()}_${resumeFile.name.replace(/\s+/g, '_')}`;
        const url = await uploadFile('hr-files', path, resumeFile);
        if (url) resume_url = url;
      }
      const { error } = await supabase.from('applicants').insert({ ...form, resume_url, hr_user_id: form.hr_user_id || null });
      if (error) throw error;
      await swalSuccess('Applicant Registered!', `${form.name} has been added to the pipeline.`);
      setForm(EMPTY_FORM); setResumeFile(null); setShowForm(false);
      setActiveTab(form.status); await load();
    } catch (e: any) { swalError('Error', e.message); }
    finally { setSubmitting(false); }
  };

  // ── Forfeit ──
  const handleForfeit = async (a: Applicant) => {
    const { value: reason } = await (await import('sweetalert2')).default.fire({
      customClass: { popup: 'swal-glass-popup', confirmButton: 'swal-danger-btn', cancelButton: 'swal-cancel-btn' },
      buttonsStyling: false,
      title: 'Forfeit Applicant',
      html: `<p style="color:rgba(255,255,255,0.6);font-size:0.9rem;margin-bottom:1rem">Forfeiting: <strong style="color:white">${a.name}</strong></p>`,
      input: 'select',
      inputOptions: {
        'Applicant backed out': 'Applicant backed out',
        'No show for interview': 'No show for interview',
        'Failed requirements': 'Failed requirements',
        'Hired elsewhere': 'Hired elsewhere',
        'Position filled': 'Position filled',
        'Did not qualify': 'Did not qualify',
        'Other': 'Other reason',
      },
      inputPlaceholder: 'Select reason...',
      showCancelButton: true, confirmButtonText: 'Forfeit', cancelButtonText: 'Cancel',
      inputValidator: (v: string) => { if (!v) return 'Please select a reason'; },
    });
    if (!reason) return;
    await supabase.from('forfeit_logs').insert({ applicant_id: a.id, reason, previous_status: a.status });
    const ok = await changeStatus(a, 'forfeited');
    if (ok) swalToast(`${a.name} has been forfeited`, 'info');
  };

  // ── Endorse (for_reference / inquiring → for_endorsement) ──
  const openEndorse = (a: Applicant) => {
    setEndorseModal({ open: true, applicant: a });
    setSelectedBU(a.business_unit_id || '');
    setSelectedPos(a.position_id || '');
    if (a.business_unit_id) {
      const bu = businessUnits.find(b => b.id === a.business_unit_id);
      setBuPositions(bu?.positions || []);
    } else { setBuPositions([]); }
  };
  const handleBUChange = (buId: string) => {
    setSelectedBU(buId);
    const bu = businessUnits.find(b => b.id === buId);
    setBuPositions(bu?.positions || []);
    setSelectedPos('');
  };
  const handleEndorse = async () => {
    if (!endorseModal.applicant || !selectedBU) { swalError('Required', 'Please select a client/business unit.'); return; }
    const bu = businessUnits.find(b => b.id === selectedBU);
    const ok = await swalConfirm({ title: 'Endorse to Client?', text: `Endorse <strong>${endorseModal.applicant.name}</strong> to <strong>${bu?.name}</strong>?`, confirmText: 'Endorse' });
    if (!ok) return;
    await changeStatus(endorseModal.applicant, 'for_endorsement', { business_unit_id: selectedBU, position_id: selectedPos || null });
    setEndorseModal({ open: false, applicant: null });
    swalToast('Applicant endorsed!', 'success');
    setActiveTab('for_endorsement');
  };

  // ── Interview modal (for_endorsement → for_interview) ──
  const openIntModal = (a: Applicant) => {
    setIntModal({ open: true, applicant: a });
    setIntDate(new Date().toISOString().split('T')[0]);
    setIntBU(a.business_unit_id || '');
    setIntPos(a.position_id || '');
    if (a.business_unit_id) {
      const openPosIds = clientRequests
        .filter(cr => cr.business_unit_id === a.business_unit_id && cr.quantity_hired < cr.quantity_needed)
        .map(cr => cr.position_id);
      const bu = businessUnits.find(b => b.id === a.business_unit_id);
      setIntPositions((bu?.positions || []).filter((p: any) => openPosIds.includes(p.id)));
    } else { setIntPositions([]); }
  };
  const handleIntBUChange = (buId: string) => {
    setIntBU(buId); setIntPos('');
    const openPosIds = clientRequests
      .filter(cr => cr.business_unit_id === buId && cr.quantity_hired < cr.quantity_needed)
      .map(cr => cr.position_id);
    const bu = businessUnits.find(b => b.id === buId);
    setIntPositions((bu?.positions || []).filter((p: any) => openPosIds.includes(p.id)));
  };
  const handleMoveToInterview = async () => {
    if (!intModal.applicant || !intBU) { swalError('Required', 'Please select a client.'); return; }
    if (!intDate) { swalError('Required', 'Please select an interview date.'); return; }
    const bu = businessUnits.find(b => b.id === intBU);
    const ok = await swalConfirm({
      title: 'Schedule Interview?',
      text: `Schedule <strong>${intModal.applicant.name}</strong> for interview at <strong>${bu?.name}</strong> on <strong>${format(parseISO(intDate), 'MMM d, yyyy')}</strong>?`,
      confirmText: 'Schedule',
    });
    if (!ok) return;
    await changeStatus(intModal.applicant, 'for_interview', {
      business_unit_id: intBU, position_id: intPos || null, interview_date: intDate,
    });
    setIntModal({ open: false, applicant: null });
    swalToast('Scheduled for interview!', 'success');
    setActiveTab('for_interview');
  };

  // ── Re-endorse (for_interview → for_endorsement) ──
  const handleReEndorse = async (a: Applicant) => {
    const ok = await swalConfirm({
      title: 'Re-endorse?',
      text: `Move <strong>${a.name}</strong> back to For Endorsement to reassign client, position, and interview date?`,
      confirmText: 'Re-endorse', icon: 'question',
    });
    if (!ok) return;
    await changeStatus(a, 'for_endorsement', { interview_date: null });
    swalToast('Moved back to For Endorsement', 'info');
    setActiveTab('for_endorsement');
  };

  // ── Interview qualify / not qualify ──
  const handleQualified = async (a: Applicant) => {
    const ok = await swalConfirm({ title: 'Mark as Qualified?', text: `${a.name} will move to For Requirements.`, confirmText: 'Qualified ✓', icon: 'question' });
    if (!ok) return;
    await changeStatus(a, 'for_requirements');
    swalToast('Marked as Qualified', 'success');
    setActiveTab('for_requirements');
  };
  const handleNotQualified = async (a: Applicant) => {
    const ok = await swalConfirm({ title: 'Mark as Not Qualified?', text: `${a.name} will be marked as not qualified.`, confirmText: 'Not Qualified', danger: true });
    if (!ok) return;
    await changeStatus(a, 'not_qualified');
    swalToast('Marked as Not Qualified', 'info');
  };

  // ── Requirements ──
  const openReqs = async (a: Applicant) => {
    let reqs = reqsMap[a.id] || null;
    if (!reqs) {
      const { data: existing } = await supabase.from('applicant_requirements').select('*').eq('applicant_id', a.id).single();
      if (!existing) {
        const { data: newReq } = await supabase.from('applicant_requirements').insert({ applicant_id: a.id }).select().single();
        reqs = newReq as ApplicantRequirements;
      } else { reqs = existing as ApplicantRequirements; }
    }
    setReqModal({ open: true, applicant: a, reqs });
  };
  const toggleReq = async (key: keyof ApplicantRequirements, val: boolean) => {
    if (!reqModal.reqs) return;
    setReqSaving(true);
    const { data } = await supabase.from('applicant_requirements').update({ [key]: val }).eq('id', reqModal.reqs.id).select().single();
    const updated = data as ApplicantRequirements;
    setReqModal(p => ({ ...p, reqs: updated }));
    if (reqModal.applicant) setReqsMap(m => ({ ...m, [reqModal.applicant!.id]: updated }));
    setReqSaving(false);
  };
  const reqCount = (reqs: ApplicantRequirements | null) => reqs ? REQUIREMENT_KEYS.filter(r => reqs[r.key]).length : 0;
  const allDone  = reqModal.reqs ? reqCount(reqModal.reqs) === REQUIREMENT_KEYS.length : false;

  const confirmReqs = async () => {
    if (!reqModal.applicant || !allDone) return;
    const ok = await swalConfirm({ title: 'Move to For Deployment?', text: 'All requirements are complete. Proceed to For Deployment stage?', confirmText: 'Proceed' });
    if (!ok) return;
    await changeStatus(reqModal.applicant, 'for_hiring');
    swalToast('Moved to For Deployment!', 'success');
    setReqModal({ open: false, applicant: null, reqs: null });
    setActiveTab('for_hiring');
  };

  // ── Hiring ──
  const openHiring  = (a: Applicant) => { setHiringModal({ open: true, applicant: a }); setDateHired(new Date().toISOString().split('T')[0]); setPosHired(a.position); };
  const handleHire  = async () => {
    if (!hiringModal.applicant || !dateHired) { swalError('Required', 'Date hired is required.'); return; }
    const ok = await swalConfirm({ title: 'Confirm Hire?', text: `Hire <strong>${hiringModal.applicant.name}</strong> as <strong>${posHired}</strong>?`, confirmText: 'Confirm Hire' });
    if (!ok) return;
    await supabase.from('applicant_hiring').upsert({ applicant_id: hiringModal.applicant.id, date_hired: dateHired, position_hired: posHired, business_unit_id: hiringModal.applicant.business_unit_id || null });
    if (hiringModal.applicant.position_id && hiringModal.applicant.business_unit_id) {
      const { data: cr } = await supabase.from('client_requests').select('*').eq('position_id', hiringModal.applicant.position_id).eq('business_unit_id', hiringModal.applicant.business_unit_id).single();
      if (cr && cr.quantity_hired < cr.quantity_needed) await supabase.from('client_requests').update({ quantity_hired: cr.quantity_hired + 1 }).eq('id', cr.id);
    }
    await changeStatus(hiringModal.applicant, 'hired');
    await swalSuccess('Hired!', `${hiringModal.applicant.name} has been successfully hired.`);
    setHiringModal({ open: false, applicant: null });
    setActiveTab('hired');
  };
  const handleNotHired = async (a: Applicant) => {
    const ok = await swalConfirm({ title: 'Mark as Not Hired?', text: `<strong>${a.name}</strong> was not hired at deployment stage.`, confirmText: 'Not Hired', danger: true });
    if (!ok) return;
    await changeStatus(a, 'not_hired');
    swalToast('Marked as Not Hired', 'info');
  };

  // ── Revert status (backward movement) ──
  const openRevert = (a: Applicant) => {
    const idx = PIPELINE.indexOf(a.status);
    if (idx <= 0) return;
    setRevertTarget(PIPELINE[idx - 1]);
    setRevertModal({ open: true, applicant: a });
  };
  const handleRevert = async () => {
    if (!revertModal.applicant || !revertTarget) return;
    const ok = await swalConfirm({
      title: 'Revert Status?',
      text: `Move <strong>${revertModal.applicant.name}</strong> back to <strong>${STATUS_LABELS[revertTarget as ApplicantStatus]}</strong>?`,
      confirmText: 'Revert', icon: 'question',
    });
    if (!ok) return;
    await changeStatus(revertModal.applicant, revertTarget as ApplicantStatus);
    setRevertModal({ open: false, applicant: null });
    swalToast('Status reverted', 'info');
    setActiveTab(revertTarget);
  };
  const backwardOptions = (a: Applicant) => {
    const idx = PIPELINE.indexOf(a.status);
    return idx > 0 ? PIPELINE.slice(0, idx) : [];
  };

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Applicants</h1>
          <p className="text-sm text-white/45 mt-0.5">Full hiring pipeline management</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="btn-ghost"><RefreshCw size={15} /> Refresh</button>
          {canManage && <button onClick={() => setShowForm(p => !p)} className="btn-primary"><Plus size={15} />{showForm ? 'Hide' : 'New Applicant'}</button>}
        </div>
      </div>

      {/* Inquiry Form */}
      {showForm && canManage && (
        <div className="glass rounded-2xl p-5 animate-slide-up">
          <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2"><Plus size={16} className="text-indigo-400" />New Applicant Inquiry</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            <div><label className="form-label">Date</label><input className="input-glass" type="date" value={form.inquiry_date} onChange={e => setF('inquiry_date', e.target.value)} /></div>
            <div><label className="form-label">Full Name *</label><input className="input-glass" placeholder="Juan dela Cruz" value={form.name} onChange={e => setF('name', e.target.value)} /></div>
            <div><label className="form-label">Gender</label><select className="input-glass" value={form.gender} onChange={e => setF('gender', e.target.value)}><option value="">Select</option><option>Male</option><option>Female</option><option>Other</option></select></div>
            <div><label className="form-label">Position Applied *</label><input className="input-glass" placeholder="e.g. Picker" value={form.position} onChange={e => setF('position', e.target.value)} /></div>
            <div><label className="form-label">Application Type</label><select className="input-glass" value={form.application_type} onChange={e => setF('application_type', e.target.value)}><option value="walkin">Walk-in</option><option value="online">Online</option></select></div>
            <div><label className="form-label">Contact No.</label><input className="input-glass" placeholder="09XX XXX XXXX" value={form.contact_no} onChange={e => setF('contact_no', e.target.value)} /></div>
            <div><label className="form-label">Email</label><input className="input-glass" type="email" placeholder="email@example.com" value={form.email} onChange={e => setF('email', e.target.value)} /></div>
            <div><label className="form-label">Initial Status</label><select className="input-glass" value={form.status} onChange={e => setF('status', e.target.value)}><option value="for_endorsement">For Endorsement</option><option value="for_reference">For Reference</option></select></div>
            <div><label className="form-label">HR In-charge</label><select className="input-glass" value={form.hr_user_id} onChange={e => setF('hr_user_id', e.target.value)}><option value="">Select HR</option>{hrUsers.map(h => <option key={h.id} value={h.id}>{h.first_name} {h.last_name} — {h.position}</option>)}</select></div>
            <div className="md:col-span-2 lg:col-span-3"><label className="form-label">Remarks</label><textarea className="input-glass" rows={2} value={form.remarks} onChange={e => setF('remarks', e.target.value)} style={{ resize: 'vertical' }} /></div>
            <div className="md:col-span-2 lg:col-span-3">
              <label className="form-label">Resume / CV</label>
              <div className={`dropzone ${dragging ? 'active' : ''}`}
                onDragOver={e => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)}
                onDrop={e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) setResumeFile(f); }}
                onClick={() => fileRef.current?.click()}>
                <input ref={fileRef} type="file" accept=".pdf,.docx,.jpg,.jpeg,.png,image/jpeg,image/png" className="hidden"
                  onChange={e => { const f = e.target.files?.[0]; if (f) setResumeFile(f); }} />
                {resumeFile
                  ? <div className="flex items-center justify-center gap-2 text-indigo-300">
                      <FileText size={16} />
                      <span className="text-sm">{resumeFile.name}</span>
                      <button onClick={e => { e.stopPropagation(); setResumeFile(null); }} className="text-white/40 hover:text-red-400"><X size={13} /></button>
                    </div>
                  : <div>
                      <Upload size={18} className="text-white/30 mx-auto mb-1" />
                      <p className="text-sm text-white/40">Drag & drop or <span className="text-indigo-400">browse</span></p>
                      <p className="text-xs text-white/25 mt-0.5">PDF, DOCX, JPG, or PNG</p>
                    </div>
                }
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <button className="btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn-primary" onClick={handleSubmit} disabled={submitting}>
              {submitting ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />} Register Applicant
            </button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="tab-bar">
        {TABS.map(t => (
          <button key={t.key} className={`tab-item ${activeTab === t.key ? 'active' : ''}`} onClick={() => setActiveTab(t.key)}>
            <span style={activeTab === t.key ? { color: t.color } : {}}>{t.label}</span>
            {counts[t.key] > 0 && <span className="badge-count">{counts[t.key]}</span>}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-xs">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35" />
        <input className="input-glass pl-9 text-sm" placeholder="Search…" value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {/* Table */}
      <div className="glass rounded-2xl overflow-hidden">
        {loading
          ? <div className="flex items-center justify-center py-16"><Loader2 size={22} className="animate-spin text-indigo-400" /></div>
          : tabApps.length === 0
            ? <div className="text-center py-14 text-white/35 text-sm"><UserCheck size={28} className="mx-auto mb-2 opacity-30" />No applicants in this stage</div>
            : <div className="overflow-x-auto">
                <table className="table-glass">
                  <thead><tr>
                    <th>Name</th><th>Position</th><th>Type</th><th>Contact</th><th>Client</th>
                    {activeTab === 'for_interview' && <th>Interview Date</th>}
                    {activeTab === 'for_requirements' && <th>Requirements</th>}
                    <th>HR</th><th>Date</th>
                    {(canManage || canRevert) && <th>Actions</th>}
                  </tr></thead>
                  <tbody>
                    {tabApps.map(a => {
                      const hr   = a.hr_users as any;
                      const bu   = a.business_units as any;
                      const reqs = reqsMap[a.id] || null;
                      const rc   = reqCount(reqs);
                      const bkOpts = backwardOptions(a);
                      return (
                        <tr key={a.id}>
                          <td>
                            <div className="font-semibold text-white">{a.name}</div>
                            {a.gender && <div className="text-xs text-white/35">{a.gender}</div>}
                          </td>
                          <td className="text-white/70 text-sm">{a.position}</td>
                          <td><span className={`badge ${a.application_type === 'online' ? 'bg-blue-500/15 text-blue-300 border-blue-500/25' : 'bg-purple-500/15 text-purple-300 border-purple-500/25'}`}>{a.application_type === 'online' ? 'Online' : 'Walk-in'}</span></td>
                          <td className="text-white/50 text-xs"><div>{a.contact_no || '—'}</div><div className="truncate max-w-[100px]">{a.email || ''}</div></td>
                          <td className="text-white/50 text-xs">{bu?.name || '—'}</td>
                          {activeTab === 'for_interview' && (
                            <td className="text-white/50 text-xs">
                              {a.interview_date ? (
                                <span className="flex items-center gap-1"><Calendar size={11} className="text-yellow-400" />{format(parseISO(a.interview_date), 'MMM d, yyyy')}</span>
                              ) : '—'}
                            </td>
                          )}
                          {activeTab === 'for_requirements' && (
                            <td>
                              <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border ${rc === REQUIREMENT_KEYS.length ? 'bg-green-500/20 text-green-300 border-green-500/30' : rc >= 5 ? 'bg-orange-500/20 text-orange-300 border-orange-500/30' : 'bg-red-500/20 text-red-300 border-red-500/30'}`}>
                                {rc === REQUIREMENT_KEYS.length && <CheckCircle size={12} />}{rc}/{REQUIREMENT_KEYS.length}
                              </div>
                            </td>
                          )}
                          <td className="text-white/45 text-xs">{hr ? `${hr.first_name} ${hr.last_name}` : '—'}</td>
                          <td className="text-white/40 text-xs">{format(parseISO(a.inquiry_date), 'MMM d, yy')}</td>
                          {(canManage || canRevert) && (
                            <td>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {/* Forward actions (require canManage) */}
                                {canManage && <>
                                  {activeTab === 'inquiring' && <>
                                    <button className="btn-ghost text-xs py-1 px-2" onClick={() => changeStatus(a, 'for_reference')}>Reference</button>
                                    <button className="btn-primary text-xs py-1 px-2" onClick={() => openEndorse(a)}><ArrowRight size={11} />Endorse</button>
                                  </>}
                                  {activeTab === 'for_reference' && (
                                    <button className="btn-primary text-xs py-1 px-2" onClick={() => openEndorse(a)}><ArrowRight size={11} />Endorse</button>
                                  )}
                                  {activeTab === 'for_endorsement' && (
                                    <button className="btn-primary text-xs py-1 px-2" onClick={() => openIntModal(a)}><Calendar size={11} />For Interview</button>
                                  )}
                                  {activeTab === 'for_interview' && a.status !== 'not_qualified' && <>
                                    <button className="btn-success text-xs py-1 px-2" onClick={() => handleQualified(a)}><CheckCircle size={11} />Qualified</button>
                                    <button className="btn-danger text-xs py-1 px-2" onClick={() => handleNotQualified(a)}><XCircle size={11} />Not</button>
                                    <button className="btn-ghost text-xs py-1 px-2" onClick={() => handleReEndorse(a)} title="Re-endorse to different client"><RotateCcw size={11} />Re-endorse</button>
                                  </>}
                                  {activeTab === 'for_requirements' && (
                                    <button className="btn-primary text-xs py-1 px-2" onClick={() => openReqs(a)}>
                                      <Eye size={11} />Requirements{reqs && <span className="ml-1 opacity-70">{rc}/{REQUIREMENT_KEYS.length}</span>}
                                    </button>
                                  )}
                                  {activeTab === 'for_hiring' && <>
                                    <button className="btn-success text-xs py-1 px-2" onClick={() => openHiring(a)}><UserCheck size={11} />Hired</button>
                                    <button className="btn-danger text-xs py-1 px-2" onClick={() => handleNotHired(a)}><XCircle size={11} />Not Hired</button>
                                  </>}
                                </>}

                                {/* Resume link */}
                                {a.resume_url && (
                                  <a href={a.resume_url} target="_blank" rel="noopener noreferrer" className="btn-ghost text-xs py-1 px-2"><FileText size={11} /></a>
                                )}

                                {/* Forfeit */}
                                {canManage && !['forfeited', 'hired', 'not_hired'].includes(activeTab) && (
                                  <button className="btn-danger text-xs py-1 px-2" onClick={() => handleForfeit(a)}><UserX size={11} /></button>
                                )}

                                {/* Revert backward (admin/perm_revert_status only) */}
                                {canRevert && bkOpts.length > 0 && (
                                  <div style={{ position: 'relative', display: 'inline-block' }}>
                                    <select
                                      className="text-xs py-1 px-2 rounded-lg cursor-pointer"
                                      style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.15)', color: 'rgba(255,255,255,0.55)', fontFamily: 'inherit' }}
                                      value=""
                                      onChange={async e => {
                                        if (!e.target.value) return;
                                        const target = e.target.value;
                                        const ok = await swalConfirm({
                                          title: 'Revert Status?',
                                          text: `Move <strong>${a.name}</strong> back to <strong>${STATUS_LABELS[target as ApplicantStatus]}</strong>?`,
                                          confirmText: 'Revert', icon: 'question',
                                        });
                                        if (!ok) { e.target.value = ''; return; }
                                        await changeStatus(a, target as ApplicantStatus);
                                        swalToast('Status reverted', 'info');
                                        setActiveTab(target);
                                      }}
                                    >
                                      <option value="">↩ Revert</option>
                                      {bkOpts.map(s => (
                                        <option key={s} value={s} style={{ background: '#1a1b4b', color: 'white' }}>{STATUS_LABELS[s as ApplicantStatus]}</option>
                                      ))}
                                    </select>
                                  </div>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
        }
      </div>

      {/* Endorse Modal */}
      <Modal open={endorseModal.open} onClose={() => setEndorseModal({ open: false, applicant: null })} title="Endorse to Client" subtitle={endorseModal.applicant?.name}>
        <div className="space-y-4">
          <div>
            <label className="form-label">Business Unit / Client *</label>
            <select className="input-glass" value={selectedBU} onChange={e => handleBUChange(e.target.value)}>
              <option value="">Choose client...</option>
              {businessUnits.map(bu => <option key={bu.id} value={bu.id}>{bu.name} — {bu.location}</option>)}
            </select>
          </div>
          {selectedBU && (
            <div>
              <label className="form-label">Position</label>
              <select className="input-glass" value={selectedPos} onChange={e => setSelectedPos(e.target.value)}>
                <option value="">Select position (optional)</option>
                {buPositions.map((p: any) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
              {buPositions.length === 0 && <p className="text-xs text-amber-400 mt-1">No positions defined for this client.</p>}
            </div>
          )}
          <div className="flex gap-3 justify-end">
            <button className="btn-ghost" onClick={() => setEndorseModal({ open: false, applicant: null })}>Cancel</button>
            <button className="btn-primary" onClick={handleEndorse} disabled={!selectedBU}><ArrowRight size={14} />Endorse</button>
          </div>
        </div>
      </Modal>

      {/* Interview Modal */}
      <Modal open={intModal.open} onClose={() => setIntModal({ open: false, applicant: null })} title="Schedule Interview" subtitle={intModal.applicant?.name}>
        <div className="space-y-4">
          <div>
            <label className="form-label">Client / Business Unit *</label>
            <select className="input-glass" value={intBU} onChange={e => handleIntBUChange(e.target.value)}>
              <option value="">Choose client...</option>
              {businessUnits.map(bu => <option key={bu.id} value={bu.id}>{bu.name} — {bu.location}</option>)}
            </select>
          </div>
          {intBU && (
            <div>
              <label className="form-label">Position (open requests only)</label>
              <select className="input-glass" value={intPos} onChange={e => setIntPos(e.target.value)}>
                <option value="">Select position</option>
                {intPositions.map((p: any) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
              {intPositions.length === 0 && <p className="text-xs text-amber-400 mt-1">No open staffing requests for this client. Add a request in Business Units first.</p>}
            </div>
          )}
          <div>
            <label className="form-label">Interview Date *</label>
            <input className="input-glass" type="date" value={intDate} onChange={e => setIntDate(e.target.value)} />
          </div>
          <div className="flex gap-3 justify-end">
            <button className="btn-ghost" onClick={() => setIntModal({ open: false, applicant: null })}>Cancel</button>
            <button className="btn-primary" onClick={handleMoveToInterview} disabled={!intBU || !intDate}><Calendar size={14} />Schedule Interview</button>
          </div>
        </div>
      </Modal>

      {/* Requirements Modal */}
      <Modal open={reqModal.open} onClose={() => setReqModal({ open: false, applicant: null, reqs: null })} title="Requirements Checklist" subtitle={reqModal.applicant?.name} maxWidth="580px">
        <div className="space-y-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-white/50">Completion Progress</span>
            <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-sm font-bold border ${allDone ? 'bg-green-500/20 text-green-300 border-green-500/30' : 'bg-orange-500/20 text-orange-300 border-orange-500/30'}`}>
              {allDone && <CheckCircle size={14} />}{reqCount(reqModal.reqs)}/{REQUIREMENT_KEYS.length}
            </div>
          </div>
          <div className="h-2 rounded-full bg-white/8 mb-4 overflow-hidden">
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(reqCount(reqModal.reqs) / REQUIREMENT_KEYS.length) * 100}%`, background: 'linear-gradient(90deg,#6366f1,#10b981)' }} />
          </div>
          {/* Two columns on PC, one on mobile */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {REQUIREMENT_KEYS.map(r => {
              const checked = (reqModal.reqs?.[r.key] ?? false) as boolean;
              return (
                <label key={r.key} className="flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all hover:bg-white/5" style={{ border: '1px solid rgba(255,255,255,0.08)', background: checked ? 'rgba(34,197,94,0.06)' : 'transparent' }}>
                  <input type="checkbox" className="checkbox-glass" checked={checked} onChange={e => toggleReq(r.key, e.target.checked)} disabled={reqSaving} />
                  <span className={`text-sm flex-1 ${checked ? 'text-white' : 'text-white/55'}`}>{r.label}</span>
                  {checked && <CheckCircle size={14} className="text-green-400 flex-shrink-0" />}
                </label>
              );
            })}
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button className="btn-ghost" onClick={() => setReqModal({ open: false, applicant: null, reqs: null })}>Close</button>
            <button className={`${allDone ? 'btn-success' : 'btn-ghost'} text-sm`} onClick={confirmReqs} disabled={!allDone} style={!allDone ? { opacity: 0.4, cursor: 'not-allowed' } : {}}>
              <ClipboardCheck size={14} />{allDone ? 'Confirm — Move to Deployment' : 'Complete all requirements first'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Hiring Modal */}
      <Modal open={hiringModal.open} onClose={() => setHiringModal({ open: false, applicant: null })} title="Finalize Hiring" subtitle={hiringModal.applicant?.name}>
        <div className="space-y-4">
          <div><label className="form-label">Date Hired *</label><input className="input-glass" type="date" value={dateHired} onChange={e => setDateHired(e.target.value)} /></div>
          <div>
            <label className="form-label">Final Position Hired</label>
            <input className="input-glass" placeholder="Final position" value={posHired} onChange={e => setPosHired(e.target.value)} />
            <p className="text-xs text-white/35 mt-1">Applied for: {hiringModal.applicant?.position}</p>
          </div>
          <div className="flex gap-3 justify-end">
            <button className="btn-ghost" onClick={() => setHiringModal({ open: false, applicant: null })}>Cancel</button>
            <button className="btn-success" onClick={handleHire}><UserCheck size={14} />Confirm Hire</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
