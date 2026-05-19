'use client';
import { useEffect, useState, useRef, useCallback } from 'react';
import { supabase, uploadFile } from '@/lib/supabase';
import Modal from '@/components/ui/Modal';
import { swalConfirm, swalSuccess, swalError } from '@/lib/swal';
import {
  ShieldCheck, Plus, Pencil, Trash2, Camera, Upload, Loader2, X,
  Save, Eye, EyeOff, User, CheckCircle2, Search,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';

interface SystemUser {
  id: string; username: string; display_name: string; photo_url?: string;
  role: string; is_active: boolean; last_login?: string; created_at: string;
  hr_position?: string; hr_user_id?: string; assigned_business_unit_ids?: string[];
  perm_dashboard: boolean; perm_applicants_view: boolean; perm_applicants_manage: boolean;
  perm_business_units_view: boolean; perm_business_units_manage: boolean;
  perm_hr_registry_view: boolean; perm_hr_registry_manage: boolean;
  perm_hr_management: boolean; perm_user_management: boolean;
  perm_revert_status: boolean;
}
interface UserForm {
  username: string; display_name: string; password: string; confirm_pw: string;
  role: string; is_active: boolean; hr_position: string;
  perm_dashboard: boolean; perm_applicants_view: boolean; perm_applicants_manage: boolean;
  perm_business_units_view: boolean; perm_business_units_manage: boolean;
  perm_hr_registry_view: boolean; perm_hr_registry_manage: boolean;
  perm_hr_management: boolean; perm_user_management: boolean;
  perm_revert_status: boolean;
}

const EMPTY: UserForm = {
  username: '', display_name: '', password: '', confirm_pw: '', role: 'hr', is_active: true,
  hr_position: 'HR Assistant',
  perm_dashboard: true, perm_applicants_view: true, perm_applicants_manage: false,
  perm_business_units_view: true, perm_business_units_manage: false,
  perm_hr_registry_view: true, perm_hr_registry_manage: false, perm_hr_management: true, perm_user_management: false,
  perm_revert_status: false,
};

const ROLE_COLORS: Record<string, string> = {
  admin: 'bg-violet-500/20 text-violet-300 border-violet-500/30',
  hr: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
  viewer: 'bg-gray-500/20 text-gray-300 border-gray-500/30',
};

const HR_POSITIONS = ['HR Assistant', 'HR Supervisor', 'HR Manager', 'Recruiter'];

const PERMS = [
  { key: 'perm_dashboard',             label: 'Dashboard',                             group: 'Modules' },
  { key: 'perm_applicants_view',        label: 'View Applicants',                       group: 'Applicants' },
  { key: 'perm_applicants_manage',      label: 'Manage Applicants (add/edit/move/delete)', group: 'Applicants' },
  { key: 'perm_revert_status',          label: 'Revert Applicant Status (go backward)', group: 'Applicants' },
  { key: 'perm_business_units_view',    label: 'View Business Units',                   group: 'Business Units' },
  { key: 'perm_business_units_manage',  label: 'Manage Business Units',                 group: 'Business Units' },
  { key: 'perm_hr_registry_view',       label: 'View HR Registry',                      group: 'HR' },
  { key: 'perm_hr_registry_manage',     label: 'Manage HR Registry',                    group: 'HR' },
  { key: 'perm_hr_management',          label: 'View HR Management',                    group: 'HR' },
  { key: 'perm_user_management',        label: 'User Management',                       group: 'Admin' },
];

function splitName(display: string) {
  const parts = display.trim().split(/\s+/);
  if (parts.length === 1) return { first: parts[0], middle: '', last: '' };
  if (parts.length === 2) return { first: parts[0], middle: '', last: parts[1] };
  return { first: parts[0], middle: parts.slice(1, -1).join(' '), last: parts[parts.length - 1] };
}

export default function UserManagementPage() {
  const [users, setUsers]     = useState<SystemUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');
  const [modal, setModal]     = useState<{ open: boolean; editing: SystemUser | null }>({ open: false, editing: null });
  const [form, setForm]       = useState<UserForm>(EMPTY);
  const [showPw, setShowPw]   = useState(false);
  const [photoFile, setPhotoFile]       = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [useCam, setUseCam]   = useState(false);
  const [saving, setSaving]   = useState(false);
  const fileRef   = useRef<HTMLInputElement>(null);
  const videoRef  = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase.from('system_users').select('*').order('display_name');
    setUsers((data || []) as SystemUser[]);
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => () => { stopCam(); }, []);

  const setF = (k: keyof UserForm, v: any) => setForm(p => ({ ...p, [k]: v }));

  const openAdd = () => {
    setForm(EMPTY); setPhotoFile(null); setPhotoPreview(null); setUseCam(false);
    setModal({ open: true, editing: null });
  };
  const openEdit = (u: SystemUser) => {
    setForm({
      username: u.username, display_name: u.display_name, password: '', confirm_pw: '',
      role: u.role, is_active: u.is_active, hr_position: u.hr_position || 'HR Assistant',
      perm_dashboard: u.perm_dashboard, perm_applicants_view: u.perm_applicants_view,
      perm_applicants_manage: u.perm_applicants_manage, perm_business_units_view: u.perm_business_units_view,
      perm_business_units_manage: u.perm_business_units_manage, perm_hr_registry_view: u.perm_hr_registry_view,
      perm_hr_registry_manage: u.perm_hr_registry_manage, perm_hr_management: u.perm_hr_management,
      perm_user_management: u.perm_user_management, perm_revert_status: u.perm_revert_status,
    });
    setPhotoFile(null); setPhotoPreview(u.photo_url || null); setUseCam(false);
    setModal({ open: true, editing: u });
  };
  const closeModal = () => { stopCam(); setModal({ open: false, editing: null }); };

  const startCam = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      streamRef.current = s;
      if (videoRef.current) videoRef.current.srcObject = s;
      setUseCam(true);
    } catch { swalError('Camera', 'Camera access denied.'); }
  };
  const stopCam = () => { streamRef.current?.getTracks().forEach(t => t.stop()); streamRef.current = null; setUseCam(false); };
  const captureCam = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    canvasRef.current.width  = videoRef.current.videoWidth;
    canvasRef.current.height = videoRef.current.videoHeight;
    ctx.drawImage(videoRef.current, 0, 0);
    canvasRef.current.toBlob(blob => {
      if (!blob) return;
      const f = new File([blob], 'photo.jpg', { type: 'image/jpeg' });
      setPhotoFile(f); setPhotoPreview(URL.createObjectURL(f)); stopCam();
    }, 'image/jpeg', 0.9);
  };

  const applyRolePreset = (role: string) => {
    if (role === 'admin') setForm(p => ({ ...p, role, hr_position: '', perm_dashboard: true, perm_applicants_view: true, perm_applicants_manage: true, perm_business_units_view: true, perm_business_units_manage: true, perm_hr_registry_view: true, perm_hr_registry_manage: true, perm_hr_management: true, perm_user_management: true, perm_revert_status: true }));
    else if (role === 'hr') setForm(p => ({ ...p, role, hr_position: p.hr_position || 'HR Assistant', perm_dashboard: true, perm_applicants_view: true, perm_applicants_manage: true, perm_business_units_view: true, perm_business_units_manage: false, perm_hr_registry_view: true, perm_hr_registry_manage: false, perm_hr_management: true, perm_user_management: false, perm_revert_status: false }));
    else setForm(p => ({ ...p, role, hr_position: '', perm_dashboard: true, perm_applicants_view: true, perm_applicants_manage: false, perm_business_units_view: true, perm_business_units_manage: false, perm_hr_registry_view: true, perm_hr_registry_manage: false, perm_hr_management: true, perm_user_management: false, perm_revert_status: false }));
  };

  const save = async () => {
    if (!form.username.trim() || !form.display_name.trim()) { swalError('Required', 'Username and Display Name required.'); return; }
    if (!modal.editing && !form.password) { swalError('Required', 'Password required for new user.'); return; }
    if (form.password && form.password !== form.confirm_pw) { swalError('Password Mismatch', 'Passwords do not match.'); return; }
    if (form.password && form.password.length < 6) { swalError('Weak Password', 'Password must be at least 6 characters.'); return; }
    if (form.role === 'hr' && !form.hr_position) { swalError('Required', 'Please select an HR position.'); return; }
    setSaving(true);
    try {
      let photo_url = modal.editing?.photo_url;
      if (photoFile) {
        const path = `user-photos/${Date.now()}_${photoFile.name.replace(/\s+/g, '_')}`;
        const url  = await uploadFile('hr-files', path, photoFile);
        if (url) photo_url = url;
      }

      const payload: Record<string, any> = {
        username: form.username.toLowerCase().trim(), display_name: form.display_name,
        photo_url, role: form.role, is_active: form.is_active,
        hr_position: form.role === 'hr' ? form.hr_position : null,
        perm_dashboard: form.perm_dashboard, perm_applicants_view: form.perm_applicants_view,
        perm_applicants_manage: form.perm_applicants_manage, perm_business_units_view: form.perm_business_units_view,
        perm_business_units_manage: form.perm_business_units_manage, perm_hr_registry_view: form.perm_hr_registry_view,
        perm_hr_registry_manage: form.perm_hr_registry_manage, perm_hr_management: form.perm_hr_management,
        perm_user_management: form.perm_user_management, perm_revert_status: form.perm_revert_status,
      };

      if (form.password) {
        const res  = await fetch('/api/auth/hash', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: form.password }) });
        const { hash } = await res.json();
        payload.password_hash = hash;
      }

      // Auto-sync hr_users when role is 'hr'
      if (form.role === 'hr') {
        const { first, middle, last } = splitName(form.display_name);
        const hrPayload = {
          first_name: first, middle_name: middle || null, last_name: last || first,
          position: form.hr_position as any,
          photo_url, is_active: form.is_active,
        };
        const existingHrId = modal.editing?.hr_user_id;
        if (existingHrId) {
          await supabase.from('hr_users').update(hrPayload).eq('id', existingHrId);
          payload.hr_user_id = existingHrId;
        } else {
          const { data: hrData } = await supabase.from('hr_users').insert({ ...hrPayload, date_hired: new Date().toISOString().split('T')[0] }).select('id').single();
          if (hrData) payload.hr_user_id = hrData.id;
        }
      } else if (modal.editing?.hr_user_id) {
        // Role changed away from HR — deactivate linked hr_user
        await supabase.from('hr_users').update({ is_active: false }).eq('id', modal.editing.hr_user_id);
        payload.hr_user_id = null;
      }

      if (modal.editing) {
        await supabase.from('system_users').update(payload).eq('id', modal.editing.id);
      } else {
        await supabase.from('system_users').insert(payload);
      }

      await swalSuccess(modal.editing ? 'User Updated!' : 'User Created!', `${form.display_name} account saved.`);
      closeModal(); await load();
    } catch (e: any) { swalError('Error', e.message); }
    finally { setSaving(false); }
  };

  const deleteUser = async (u: SystemUser) => {
    const ok = await swalConfirm({ title: 'Delete User?', text: `Remove <strong>${u.display_name}</strong>? This cannot be undone.`, danger: true, confirmText: 'Delete' });
    if (!ok) return;
    if (u.hr_user_id) await supabase.from('hr_users').update({ is_active: false }).eq('id', u.hr_user_id);
    await supabase.from('system_users').delete().eq('id', u.id);
    toast(`${u.display_name} removed`);
    await load();
  };

  const toast = (t: string) => { import('sweetalert2').then(S => { S.default.mixin({ toast: true, position: 'top-end', showConfirmButton: false, timer: 2000, customClass: { popup: 'swal-toast-popup' } }).fire({ icon: 'success', title: t }); }); };

  const groups = PERMS.reduce((a, p) => ({ ...a, [p.group]: [...(a[p.group] || []), p] }), {} as Record<string, typeof PERMS>);

  const filtered = users.filter(u => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return u.display_name.toLowerCase().includes(q) || u.username.toLowerCase().includes(q) || u.role.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-white">User Management</h1>
          <p className="text-sm text-white/45 mt-0.5">System users, roles, and access permissions</p>
        </div>
        <button className="btn-primary" onClick={openAdd}><Plus size={16} />Add User</button>
      </div>

      {/* Search bar */}
      <div className="relative max-w-sm">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35" />
        <input
          className="input-glass pl-9"
          placeholder="Search by name, username, or role…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        {search && (
          <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white">
            <X size={13} />
          </button>
        )}
      </div>

      {loading
        ? <div className="flex justify-center py-20"><Loader2 size={22} className="animate-spin text-indigo-400" /></div>
        : filtered.length === 0
          ? <div className="glass rounded-2xl p-14 text-center">
              <ShieldCheck size={36} className="text-white/20 mx-auto mb-3" />
              <p className="text-white/40 text-sm">{search ? `No users match "${search}"` : 'No users yet.'}</p>
              {!search && <button className="btn-primary mt-4" onClick={openAdd}><Plus size={14} />Create First User</button>}
            </div>
          : <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filtered.map(u => (
                <div key={u.id} className="glass rounded-2xl p-5 flex flex-col items-center text-center card-hover">
                  <div className="relative mb-3">
                    {u.photo_url
                      ? <img src={u.photo_url} alt={u.display_name} className="w-20 h-20 rounded-2xl object-cover" style={{ border: '2px solid rgba(99,102,241,0.4)' }} />
                      : <div className="w-20 h-20 rounded-2xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,rgba(99,102,241,0.3),rgba(139,92,246,0.3))', border: '2px solid rgba(99,102,241,0.3)' }}>
                          <span className="text-2xl font-black text-indigo-300">{u.display_name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}</span>
                        </div>
                    }
                    {u.is_active && <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-green-500 border-2 border-[#060818] flex items-center justify-center"><CheckCircle2 size={10} className="text-white" /></div>}
                  </div>
                  <div className="font-bold text-white">{u.display_name}</div>
                  <div className="text-xs text-white/40 mt-0.5 font-mono">@{u.username}</div>
                  <div className="mt-2 flex flex-wrap gap-1 justify-center">
                    <span className={`badge ${ROLE_COLORS[u.role] || 'bg-gray-500/20 text-gray-300 border-gray-500/30'}`}>{u.role.toUpperCase()}</span>
                    {u.hr_position && <span className="badge bg-blue-500/15 text-blue-300 border-blue-500/25">{u.hr_position}</span>}
                  </div>
                  {u.last_login && <div className="text-xs text-white/30 mt-2">Last: {format(parseISO(u.last_login), 'MMM d, HH:mm')}</div>}
                  {!u.is_active && <div className="text-xs text-red-400/70 mt-1">Inactive</div>}
                  <div className="flex gap-2 mt-4 w-full">
                    <button className="btn-ghost flex-1 text-xs py-1.5" onClick={() => openEdit(u)}><Pencil size={12} />Edit</button>
                    <button className="btn-danger text-xs py-1.5 px-3" onClick={() => deleteUser(u)}><Trash2 size={12} /></button>
                  </div>
                </div>
              ))}
            </div>
      }

      <Modal open={modal.open} onClose={closeModal} title={modal.editing ? 'Edit User' : 'Add User'} subtitle={modal.editing ? `@${modal.editing.username}` : 'Create new system user'} maxWidth="640px">
        <div className="space-y-5">
          {/* Photo */}
          <div className="flex flex-col items-center gap-3">
            {useCam
              ? <div>
                  <video ref={videoRef} autoPlay muted playsInline className="w-40 h-40 rounded-2xl object-cover" style={{ border: '2px solid rgba(99,102,241,0.4)' }} />
                  <canvas ref={canvasRef} className="hidden" />
                  <button className="btn-primary mt-2 w-full text-sm" onClick={captureCam}><Camera size={14} />Capture</button>
                  <button className="btn-ghost mt-1 w-full text-xs" onClick={stopCam}>Cancel</button>
                </div>
              : <div className="flex flex-col items-center gap-2">
                  {photoPreview
                    ? <div className="relative">
                        <img src={photoPreview} className="w-20 h-20 rounded-2xl object-cover" style={{ border: '2px solid rgba(99,102,241,0.4)' }} />
                        <button onClick={() => { setPhotoPreview(null); setPhotoFile(null); }} className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 flex items-center justify-center"><X size={11} className="text-white" /></button>
                      </div>
                    : <div className="w-20 h-20 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(99,102,241,0.1)', border: '2px dashed rgba(99,102,241,0.3)' }}><User size={26} className="text-white/25" /></div>
                  }
                  <div className="flex gap-2">
                    <button className="btn-ghost text-xs" onClick={() => fileRef.current?.click()}><Upload size={12} />Upload</button>
                    <button className="btn-ghost text-xs" onClick={startCam}><Camera size={12} />Camera</button>
                  </div>
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) { setPhotoFile(f); setPhotoPreview(URL.createObjectURL(f)); } }} />
                </div>
            }
          </div>

          {/* Basic info */}
          <div className="grid grid-cols-2 gap-3">
            <div><label className="form-label">Username *</label><input className="input-glass font-mono" placeholder="john.doe" value={form.username} onChange={e => setF('username', e.target.value)} /></div>
            <div><label className="form-label">Display Name *</label><input className="input-glass" placeholder="John Doe" value={form.display_name} onChange={e => setF('display_name', e.target.value)} /></div>
          </div>

          {/* Password */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">{modal.editing ? 'New Password (leave blank to keep)' : 'Password *'}</label>
              <div className="relative">
                <input className="input-glass pr-10" type={showPw ? 'text' : 'password'} placeholder="Min. 6 characters" value={form.password} onChange={e => setF('password', e.target.value)} />
                <button type="button" onClick={() => setShowPw(p => !p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white">{showPw ? <EyeOff size={15} /> : <Eye size={15} />}</button>
              </div>
            </div>
            <div><label className="form-label">Confirm Password</label><input className="input-glass" type="password" placeholder="Repeat password" value={form.confirm_pw} onChange={e => setF('confirm_pw', e.target.value)} /></div>
          </div>

          {/* Role */}
          <div>
            <label className="form-label">Role Preset</label>
            <div className="grid grid-cols-3 gap-2">
              {['admin', 'hr', 'viewer'].map(r => (
                <button key={r} type="button"
                  className={`py-2 rounded-xl text-sm font-semibold border transition-all ${form.role === r ? ROLE_COLORS[r] + ' border-opacity-60' : 'bg-white/5 text-white/50 border-white/10 hover:bg-white/10'}`}
                  onClick={() => applyRolePreset(r)}>{r.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* HR Position — only when role is 'hr' */}
          {form.role === 'hr' && (
            <div>
              <label className="form-label">HR Position *</label>
              <div className="grid grid-cols-2 gap-2">
                {HR_POSITIONS.map(pos => (
                  <button key={pos} type="button"
                    className={`py-2 px-3 rounded-xl text-sm font-medium border transition-all text-left ${form.hr_position === pos ? 'bg-indigo-500/25 text-indigo-200 border-indigo-500/40' : 'bg-white/5 text-white/50 border-white/10 hover:bg-white/10'}`}
                    onClick={() => setF('hr_position', pos)}>
                    {pos}
                  </button>
                ))}
              </div>
              <p className="text-xs text-white/30 mt-1.5">This user will automatically appear in HR Management as an HR staff member.</p>
            </div>
          )}

          {/* Permissions */}
          <div>
            <label className="form-label">Module Permissions</label>
            <div className="space-y-3">
              {Object.entries(groups).map(([group, perms]) => (
                <div key={group} className="p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <div className="text-xs font-bold text-white/40 uppercase tracking-wider mb-2">{group}</div>
                  {perms.map(p => (
                    <label key={p.key} className="flex items-center gap-3 py-1.5 cursor-pointer hover:bg-white/5 px-1 rounded-lg transition-colors">
                      <input type="checkbox" className="checkbox-glass" checked={form[p.key as keyof UserForm] as boolean} onChange={e => setF(p.key as keyof UserForm, e.target.checked)} />
                      <span className={`text-sm ${form[p.key as keyof UserForm] ? 'text-white' : 'text-white/45'}`}>{p.label}</span>
                    </label>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <input type="checkbox" className="checkbox-glass" id="is_active_u" checked={form.is_active} onChange={e => setF('is_active', e.target.checked)} />
            <label htmlFor="is_active_u" className="text-sm text-white/70 cursor-pointer">Active User Account</label>
          </div>

          <div className="flex gap-3 justify-end">
            <button className="btn-ghost" onClick={closeModal}>Cancel</button>
            <button className="btn-primary" onClick={save} disabled={saving}>
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              {modal.editing ? 'Update' : 'Create User'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
