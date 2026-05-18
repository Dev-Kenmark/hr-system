'use client';
import { useEffect, useState, useRef, useCallback } from 'react';
import { supabase, uploadFile } from '@/lib/supabase';
import { HRUser } from '@/lib/types';
import Modal from '@/components/ui/Modal';
import { swalConfirm, swalSuccess, swalError, swalToast } from '@/lib/swal';
import { UserCheck, Plus, Pencil, Trash2, Camera, Upload, Loader2, X, Save, Calendar, User, Search, CheckCircle2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';

const POSITIONS = ['HR Assistant', 'HR Supervisor', 'HR Manager', 'Recruiter'] as const;
const GENDERS = ['Male', 'Female', 'Other'] as const;
interface HRForm { first_name:string; middle_name:string; last_name:string; birthday:string; gender:string; date_hired:string; position:string; is_active:boolean; }
const EMPTY: HRForm = { first_name:'', middle_name:'', last_name:'', birthday:'', gender:'', date_hired:'', position:'HR Assistant', is_active:true };
const POS_COLORS: Record<string,string> = { 'HR Supervisor':'bg-violet-500/20 text-violet-300 border-violet-500/30', 'HR Manager':'bg-indigo-500/20 text-indigo-300 border-indigo-500/30', 'HR Assistant':'bg-blue-500/20 text-blue-300 border-blue-500/30', 'Recruiter':'bg-teal-500/20 text-teal-300 border-teal-500/30' };

export default function HRRegistryPage() {
  const [hrUsers, setHrUsers] = useState<HRUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<{open:boolean;editing:HRUser|null}>({open:false,editing:null});
  const [form, setForm] = useState<HRForm>(EMPTY);
  const [photoFile, setPhotoFile] = useState<File|null>(null);
  const [photoPreview, setPhotoPreview] = useState<string|null>(null);
  const [useCam, setUseCam] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream|null>(null);

  const load = useCallback(async()=>{ const {data}=await supabase.from('hr_users').select('*').order('first_name'); setHrUsers((data||[]) as HRUser[]); setLoading(false); },[]);
  useEffect(()=>{load();},[load]);
  useEffect(()=>()=>{stopCam();},[]);

  const setF=(k:keyof HRForm,v:any)=>setForm(p=>({...p,[k]:v}));
  const openAdd=()=>{ setForm(EMPTY); setPhotoFile(null); setPhotoPreview(null); setUseCam(false); setModal({open:true,editing:null}); };
  const openEdit=(hr:HRUser)=>{ setForm({first_name:hr.first_name,middle_name:hr.middle_name||'',last_name:hr.last_name,birthday:hr.birthday||'',gender:hr.gender||'',date_hired:hr.date_hired||'',position:hr.position||'HR Assistant',is_active:hr.is_active}); setPhotoFile(null); setPhotoPreview(hr.photo_url||null); setUseCam(false); setModal({open:true,editing:hr}); };
  const closeModal=()=>{ stopCam(); setModal({open:false,editing:null}); };

  const startCam=async()=>{ try{ const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'}}); streamRef.current=s; if(videoRef.current)videoRef.current.srcObject=s; setUseCam(true); }catch{ swalError('Camera','Camera access denied.'); } };
  const stopCam=()=>{ streamRef.current?.getTracks().forEach(t=>t.stop()); streamRef.current=null; setUseCam(false); };
  const captureCam=()=>{
    if(!videoRef.current||!canvasRef.current)return;
    const ctx=canvasRef.current.getContext('2d'); if(!ctx)return;
    canvasRef.current.width=videoRef.current.videoWidth; canvasRef.current.height=videoRef.current.videoHeight;
    ctx.drawImage(videoRef.current,0,0);
    canvasRef.current.toBlob(blob=>{ if(!blob)return; const f=new File([blob],'hr-photo.jpg',{type:'image/jpeg'}); setPhotoFile(f); setPhotoPreview(URL.createObjectURL(f)); stopCam(); },'image/jpeg',0.9);
  };

  const save=async()=>{
    if(!form.first_name.trim()||!form.last_name.trim()){ swalError('Required','First and Last name are required.'); return; }
    const ok=await swalConfirm({title:modal.editing?'Update HR Staff?':'Add HR Staff?',text:`${modal.editing?'Save changes for':'Register'} <strong>${form.first_name} ${form.last_name}</strong>?`,confirmText:modal.editing?'Update':'Register'});
    if(!ok)return;
    setSaving(true);
    try {
      let photo_url=modal.editing?.photo_url;
      if(photoFile){
        const path=`hr-photos/${Date.now()}_hr_${form.first_name.replace(/\s+/g,'_')}_${form.last_name.replace(/\s+/g,'_')}.jpg`;
        const url=await uploadFile('hr-files',path,photoFile);
        if(url) photo_url=url;
        else swalError('Upload Failed','Photo could not be uploaded. Check your Supabase storage bucket "hr-files" is public.');
      }
      const payload={...form,photo_url};
      if(modal.editing){ await supabase.from('hr_users').update(payload).eq('id',modal.editing.id); }
      else { await supabase.from('hr_users').insert(payload); }
      await swalSuccess(modal.editing?'Updated!':'Registered!',`${form.first_name} ${form.last_name} saved successfully.`);
      closeModal(); await load();
    } catch(e:any){ swalError('Error',e.message); }
    finally{ setSaving(false); }
  };

  const deleteHR=async(hr:HRUser)=>{
    const ok=await swalConfirm({title:'Remove HR Staff?',text:`Remove <strong>${hr.first_name} ${hr.last_name}</strong> from the registry?`,danger:true,confirmText:'Remove'});
    if(!ok)return;
    await supabase.from('hr_users').delete().eq('id',hr.id);
    swalToast(`${hr.first_name} removed`,'info');
    await load();
  };

  const filtered=hrUsers.filter(h=>!search||`${h.first_name} ${h.last_name}`.toLowerCase().includes(search.toLowerCase())||h.position?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-white">HR Registry</h1><p className="text-sm text-white/45 mt-0.5">Manage HR staff and personnel</p></div>
        <button className="btn-primary" onClick={openAdd}><Plus size={16}/>Add HR Staff</button>
      </div>

      <div className="relative max-w-xs">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35"/>
        <input className="input-glass pl-9 text-sm" placeholder="Search HR staff…" value={search} onChange={e=>setSearch(e.target.value)}/>
      </div>

      {loading?<div className="flex justify-center py-20"><Loader2 size={22} className="animate-spin text-indigo-400"/></div>
      :filtered.length===0?<div className="glass rounded-2xl p-16 text-center"><UserCheck size={34} className="text-white/20 mx-auto mb-3"/><p className="text-white/40 text-sm">No HR staff registered yet.</p><button className="btn-primary mt-4" onClick={openAdd}><Plus size={14}/>Add First HR Staff</button></div>
      :<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map(hr=>(
          <div key={hr.id} className="glass rounded-2xl p-5 flex flex-col items-center text-center card-hover">
            <div className="relative mb-3">
              {hr.photo_url
                ?<img src={hr.photo_url} alt={hr.first_name} className="w-20 h-20 rounded-2xl object-cover" style={{border:'2px solid rgba(99,102,241,0.4)'}}/>
                :<div className="w-20 h-20 rounded-2xl flex items-center justify-center" style={{background:'linear-gradient(135deg,rgba(99,102,241,0.3),rgba(139,92,246,0.3))',border:'2px solid rgba(99,102,241,0.3)'}}><span className="text-2xl font-black text-indigo-300">{hr.first_name[0]}{hr.last_name[0]}</span></div>}
              {hr.is_active&&<div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-green-500 border-2 border-[#060818] flex items-center justify-center"><CheckCircle2 size={10} className="text-white"/></div>}
            </div>
            <div className="font-bold text-white">{hr.first_name} {hr.last_name}</div>
            {hr.middle_name&&<div className="text-xs text-white/35 mt-0.5">{hr.middle_name}</div>}
            <div className="mt-2"><span className={`badge ${POS_COLORS[hr.position||'']||'bg-gray-500/20 text-gray-300 border-gray-500/30'}`}>{hr.position||'N/A'}</span></div>
            <div className="mt-2 space-y-0.5 text-xs text-white/40">
              {hr.gender&&<div>{hr.gender}</div>}
              {hr.date_hired&&<div className="flex items-center justify-center gap-1"><Calendar size={11}/>Hired {format(parseISO(hr.date_hired),'MMM d, yyyy')}</div>}
            </div>
            <div className="flex gap-2 mt-4 w-full">
              <button className="btn-ghost flex-1 text-xs py-1.5" onClick={()=>openEdit(hr)}><Pencil size={12}/>Edit</button>
              <button className="btn-danger text-xs py-1.5 px-3" onClick={()=>deleteHR(hr)}><Trash2 size={12}/></button>
            </div>
          </div>
        ))}
      </div>}

      <Modal open={modal.open} onClose={closeModal} title={modal.editing?'Edit HR Staff':'Add HR Staff'} subtitle={modal.editing?`${modal.editing.first_name} ${modal.editing.last_name}`:'Register a new HR member'} maxWidth="600px">
        <div className="space-y-5">
          {/* Photo */}
          <div className="flex flex-col items-center gap-3">
            {useCam
              ?<div className="flex flex-col items-center gap-2 w-full">
                <video ref={videoRef} autoPlay muted playsInline className="w-44 h-44 rounded-2xl object-cover" style={{border:'2px solid rgba(99,102,241,0.4)'}}/>
                <canvas ref={canvasRef} className="hidden"/>
                <button className="btn-primary text-sm" onClick={captureCam}><Camera size={14}/>Capture Photo</button>
                <button className="btn-ghost text-xs" onClick={stopCam}>Cancel Camera</button>
              </div>
              :<div className="flex flex-col items-center gap-2">
                {photoPreview
                  ?<div className="relative"><img src={photoPreview} className="w-24 h-24 rounded-2xl object-cover" style={{border:'2px solid rgba(99,102,241,0.4)'}}/><button onClick={()=>{setPhotoPreview(null);setPhotoFile(null)}} className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 flex items-center justify-center"><X size={11} className="text-white"/></button></div>
                  :<div className="w-24 h-24 rounded-2xl flex items-center justify-center" style={{background:'rgba(99,102,241,0.1)',border:'2px dashed rgba(99,102,241,0.3)'}}><User size={28} className="text-white/25"/></div>}
                <div className="flex gap-2">
                  <button className="btn-ghost text-xs" onClick={()=>fileRef.current?.click()}><Upload size={12}/>Upload Photo</button>
                  <button className="btn-ghost text-xs" onClick={startCam}><Camera size={12}/>Use Camera</button>
                </div>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e=>{const f=e.target.files?.[0];if(f){setPhotoFile(f);setPhotoPreview(URL.createObjectURL(f));}}}/>
              </div>}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div><label className="form-label">First Name *</label><input className="input-glass" placeholder="Juan" value={form.first_name} onChange={e=>setF('first_name',e.target.value)}/></div>
            <div><label className="form-label">Middle Name</label><input className="input-glass" placeholder="Santos" value={form.middle_name} onChange={e=>setF('middle_name',e.target.value)}/></div>
            <div><label className="form-label">Last Name *</label><input className="input-glass" placeholder="dela Cruz" value={form.last_name} onChange={e=>setF('last_name',e.target.value)}/></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="form-label">Birthday</label><input className="input-glass" type="date" value={form.birthday} onChange={e=>setF('birthday',e.target.value)}/></div>
            <div><label className="form-label">Gender</label><select className="input-glass" value={form.gender} onChange={e=>setF('gender',e.target.value)}><option value="">Select</option>{GENDERS.map(g=><option key={g}>{g}</option>)}</select></div>
            <div><label className="form-label">Date Hired</label><input className="input-glass" type="date" value={form.date_hired} onChange={e=>setF('date_hired',e.target.value)}/></div>
            <div><label className="form-label">Position</label><select className="input-glass" value={form.position} onChange={e=>setF('position',e.target.value)}>{POSITIONS.map(p=><option key={p}>{p}</option>)}</select></div>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-xl" style={{background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.08)'}}>
            <input type="checkbox" className="checkbox-glass" id="hr_active" checked={form.is_active} onChange={e=>setF('is_active',e.target.checked)}/>
            <label htmlFor="hr_active" className="text-sm text-white/70 cursor-pointer">Active HR Staff Member</label>
          </div>
          <div className="flex gap-3 justify-end">
            <button className="btn-ghost" onClick={closeModal}>Cancel</button>
            <button className="btn-primary" onClick={save} disabled={saving}>{saving?<Loader2 size={14} className="animate-spin"/>:<Save size={14}/>}{modal.editing?'Update':'Register'}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
