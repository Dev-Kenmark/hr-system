'use client';
import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { BusinessUnit, ClientRequest } from '@/lib/types';
import Modal from '@/components/ui/Modal';
import { swalConfirm, swalSuccess, swalError, swalToast } from '@/lib/swal';
import { Building2, Plus, Pencil, Trash2, MapPin, Briefcase, ListPlus, ChevronDown, ChevronUp, Loader2, X, Save, PlusCircle } from 'lucide-react';

export default function BusinessUnitsPage() {
  const [businessUnits, setBusinessUnits] = useState<BusinessUnit[]>([]);
  const [clientRequests, setClientRequests] = useState<ClientRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedBU, setExpandedBU] = useState<string|null>(null);
  const [buModal, setBuModal] = useState<{open:boolean;editing:BusinessUnit|null}>({open:false,editing:null});
  const [reqModal, setReqModal] = useState<{open:boolean;bu:BusinessUnit|null}>({open:false,bu:null});
  const [buForm, setBuForm] = useState({name:'',location:''});
  const [newPositions, setNewPositions] = useState<string[]>(['']);
  const [reqForm, setReqForm] = useState({position_id:'',quantity_needed:1});
  const [saving, setSaving] = useState(false);
  const [addReqModal, setAddReqModal] = useState<{open:boolean;req:ClientRequest|null;addQty:number}>({open:false,req:null,addQty:1});

  const load=useCallback(async()=>{ const [buR,crR]=await Promise.all([supabase.from('business_units').select('*, positions(*)').order('name'),supabase.from('client_requests').select('*, positions(title), business_units(name)').order('created_at',{ascending:false})]); setBusinessUnits((buR.data||[]) as BusinessUnit[]); setClientRequests((crR.data||[]) as ClientRequest[]); setLoading(false); },[]);
  useEffect(()=>{load();},[load]);

  const openAdd=()=>{ setBuForm({name:'',location:''}); setNewPositions(['']); setBuModal({open:true,editing:null}); };
  const openEdit=(bu:BusinessUnit)=>{ setBuForm({name:bu.name,location:bu.location}); setNewPositions(['']); setBuModal({open:true,editing:bu}); };

  const saveBU=async()=>{
    if(!buForm.name.trim()||!buForm.location.trim()){ swalError('Required','Name and Location are required.'); return; }
    const ok=await swalConfirm({title:buModal.editing?'Update Business Unit?':'Add Business Unit?',text:`${buModal.editing?'Save changes for':'Create'} <strong>${buForm.name}</strong>?`,confirmText:buModal.editing?'Update':'Create'});
    if(!ok)return;
    setSaving(true);
    try {
      let buId=buModal.editing?.id;
      if(buModal.editing){ await supabase.from('business_units').update(buForm).eq('id',buModal.editing.id); }
      else { const {data}=await supabase.from('business_units').insert(buForm).select().single(); buId=data?.id; }
      if(buId){ const posToAdd=newPositions.filter(p=>p.trim()); if(posToAdd.length>0) await supabase.from('positions').insert(posToAdd.map(title=>({business_unit_id:buId,title}))); }
      await swalSuccess(buModal.editing?'Updated!':'Created!',`${buForm.name} saved.`);
      setBuModal({open:false,editing:null}); await load();
    } finally{ setSaving(false); }
  };

  const deleteBU=async(bu:BusinessUnit)=>{
    const ok=await swalConfirm({title:'Delete Business Unit?',text:`Delete <strong>${bu.name}</strong> and all its positions and requests? This cannot be undone.`,danger:true,confirmText:'Delete'});
    if(!ok)return;
    await supabase.from('business_units').delete().eq('id',bu.id);
    swalToast(`${bu.name} deleted`,'info');
    await load();
  };

  const deletePos=async(posId:string,title:string)=>{
    const ok=await swalConfirm({title:'Delete Position?',text:`Remove <strong>${title}</strong> from this business unit?`,danger:true,confirmText:'Delete'});
    if(!ok)return;
    await supabase.from('positions').delete().eq('id',posId);
    swalToast('Position deleted','info');
    await load();
  };

  const openReq=(bu:BusinessUnit)=>{ setReqModal({open:true,bu}); setReqForm({position_id:bu.positions?.[0]?.id||'',quantity_needed:1}); };
  const saveReq=async()=>{
    if(!reqModal.bu||!reqForm.position_id){ swalError('Required','Please select a position.'); return; }
    const pos=reqModal.bu.positions?.find(p=>p.id===reqForm.position_id);
    const ok=await swalConfirm({title:'Add Staffing Request?',text:`Request <strong>${reqForm.quantity_needed}</strong> slot(s) for <strong>${pos?.title}</strong> at <strong>${reqModal.bu.name}</strong>?`,confirmText:'Add Request'});
    if(!ok)return;
    setSaving(true);
    await supabase.from('client_requests').insert({business_unit_id:reqModal.bu.id,position_id:reqForm.position_id,quantity_needed:reqForm.quantity_needed,quantity_hired:0});
    await swalSuccess('Request Added!');
    setReqModal({open:false,bu:null}); setSaving(false); await load();
  };

  const deleteReq=async(id:string)=>{
    const ok=await swalConfirm({title:'Delete Request?',text:'Remove this staffing request?',danger:true,confirmText:'Delete'});
    if(!ok)return;
    await supabase.from('client_requests').delete().eq('id',id);
    swalToast('Request deleted','info'); await load();
  };

  const openAddReq=(r:ClientRequest)=>setAddReqModal({open:true,req:r,addQty:1});
  const saveAddReq=async()=>{
    if(!addReqModal.req||addReqModal.addQty<1)return;
    const r=addReqModal.req; const pos=(r.positions as any)?.title||'position';
    const newTotal=r.quantity_needed+addReqModal.addQty;
    const ok=await swalConfirm({title:'Add Slots?',text:`Add <strong>${addReqModal.addQty}</strong> more slot(s) to <strong>${pos}</strong>? New total: <strong>${newTotal}</strong>`,confirmText:'Add Slots'});
    if(!ok)return;
    setSaving(true);
    await supabase.from('client_requests').update({quantity_needed:newTotal}).eq('id',r.id);
    await swalSuccess('Slots Added!',`${pos} updated to ${newTotal} slots.`);
    setAddReqModal({open:false,req:null,addQty:1}); setSaving(false); await load();
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-white">Business Units</h1><p className="text-sm text-white/45 mt-0.5">Manage clients, positions, and staffing requests</p></div>
        <button className="btn-primary" onClick={openAdd}><Plus size={16}/>Add Business Unit</button>
      </div>

      {loading?<div className="flex justify-center py-20"><Loader2 size={22} className="animate-spin text-indigo-400"/></div>
      :businessUnits.length===0?<div className="glass rounded-2xl p-16 text-center"><Building2 size={34} className="text-white/20 mx-auto mb-3"/><p className="text-white/40 text-sm">No business units yet.</p><button className="btn-primary mt-4" onClick={openAdd}><Plus size={14}/>Create First</button></div>
      :<div className="space-y-4">
        {businessUnits.map(bu=>{
          const buReqs=clientRequests.filter(r=>r.business_unit_id===bu.id);
          const needed=buReqs.reduce((s,r)=>s+r.quantity_needed,0);
          const hired=buReqs.reduce((s,r)=>s+r.quantity_hired,0);
          const expanded=expandedBU===bu.id;
          return(
            <div key={bu.id} className="glass rounded-2xl overflow-hidden card-hover">
              <div className="p-5 flex items-center justify-between cursor-pointer" onClick={()=>setExpandedBU(expanded?null:bu.id)}>
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{background:'linear-gradient(135deg,rgba(99,102,241,0.3),rgba(139,92,246,0.3))',border:'1px solid rgba(99,102,241,0.3)'}}><Building2 size={20} className="text-indigo-400"/></div>
                  <div><div className="font-bold text-white">{bu.name}</div><div className="flex items-center gap-1 text-xs text-white/45 mt-0.5"><MapPin size={11}/>{bu.location}</div></div>
                </div>
                <div className="flex items-center gap-5">
                  <div className="hidden sm:flex gap-5 text-sm">
                    <div className="text-center"><div className="font-bold text-white">{bu.positions?.length||0}</div><div className="text-xs text-white/40">Positions</div></div>
                    <div className="text-center"><div className="font-bold text-teal-400">{hired}/{needed}</div><div className="text-xs text-white/40">Filled</div></div>
                  </div>
                  <div className="flex items-center gap-2" onClick={e=>e.stopPropagation()}>
                    <button className="btn-ghost text-xs py-1.5 px-3" onClick={()=>openReq(bu)}><ListPlus size={13}/>Request</button>
                    <button className="btn-ghost text-xs py-1.5 px-2" onClick={()=>openEdit(bu)}><Pencil size={13}/></button>
                    <button className="btn-danger text-xs py-1.5 px-2" onClick={()=>deleteBU(bu)}><Trash2 size={13}/></button>
                  </div>
                  {expanded?<ChevronUp size={16} className="text-white/40"/>:<ChevronDown size={16} className="text-white/40"/>}
                </div>
              </div>
              {expanded&&<div className="border-t border-white/8 grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-white/8">
                <div className="p-5">
                  <div className="flex items-center gap-2 mb-3"><Briefcase size={14} className="text-violet-400"/><h3 className="text-sm font-bold text-white">Positions</h3></div>
                  {!bu.positions?.length?<p className="text-xs text-white/30 italic">No positions defined</p>
                  :<div className="space-y-2">{bu.positions.map(p=><div key={p.id} className="flex items-center justify-between p-2.5 rounded-lg" style={{background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.08)'}}><span className="text-sm text-white/80">{p.title}</span><button onClick={()=>deletePos(p.id,p.title)} className="text-white/30 hover:text-red-400 transition-colors"><Trash2 size={12}/></button></div>)}</div>}
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-2 mb-3"><ListPlus size={14} className="text-teal-400"/><h3 className="text-sm font-bold text-white">Staffing Requests</h3></div>
                  {!buReqs.length?<p className="text-xs text-white/30 italic">No requests yet</p>
                  :<div className="space-y-2">{buReqs.map(r=>{const pct=r.quantity_needed>0?Math.min((r.quantity_hired/r.quantity_needed)*100,100):0; const rem=r.quantity_needed-r.quantity_hired;
                    return(<div key={r.id} className="p-3 rounded-lg" style={{background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.08)'}}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-white/80">{(r.positions as any)?.title||'?'}</span>
                        <div className="flex items-center gap-2"><span className="text-xs text-white/50"><span className="text-teal-400 font-bold">{r.quantity_hired}</span>/{r.quantity_needed}</span><button onClick={()=>openAddReq(r)} title="Add more slots" className="text-white/25 hover:text-indigo-400 transition-colors"><PlusCircle size={11}/></button><button onClick={()=>deleteReq(r.id)} className="text-white/25 hover:text-red-400 transition-colors"><Trash2 size={11}/></button></div>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/8"><div className="h-full rounded-full bg-gradient-to-r from-teal-500 to-green-500 transition-all" style={{width:`${pct}%`}}/></div>
                      {rem>0&&<div className="text-xs text-amber-400/70 mt-1">{rem} slot{rem>1?'s':''} remaining</div>}
                    </div>);
                  })}</div>}
                </div>
              </div>}
            </div>
          );
        })}
      </div>}

      {/* BU Modal */}
      <Modal open={buModal.open} onClose={()=>setBuModal({open:false,editing:null})} title={buModal.editing?'Edit Business Unit':'Add Business Unit'} subtitle={buModal.editing?buModal.editing.name:'Create a new client'}>
        <div className="space-y-4">
          <div><label className="form-label">Client / Business Unit Name *</label><input className="input-glass" placeholder="ABC Logistics" value={buForm.name} onChange={e=>setBuForm(p=>({...p,name:e.target.value}))}/></div>
          <div><label className="form-label">Location *</label><input className="input-glass" placeholder="Quezon City, Metro Manila" value={buForm.location} onChange={e=>setBuForm(p=>({...p,location:e.target.value}))}/></div>
          {buModal.editing&&buModal.editing.positions&&buModal.editing.positions.length>0&&<div><label className="form-label">Current Positions</label><div className="flex flex-wrap gap-2 mt-1">{buModal.editing.positions.map(p=><span key={p.id} className="badge bg-indigo-500/15 text-indigo-300 border-indigo-500/25">{p.title}</span>)}</div></div>}
          <div><label className="form-label">{buModal.editing?'Add More Positions':'Positions'}</label>
            <div className="space-y-2">
              {newPositions.map((pos,i)=><div key={i} className="flex gap-2"><input className="input-glass" placeholder={`Position ${i+1} (e.g. Picker)`} value={pos} onChange={e=>{const c=[...newPositions];c[i]=e.target.value;setNewPositions(c);}}/>{newPositions.length>1&&<button className="btn-danger py-2 px-3 flex-shrink-0" onClick={()=>setNewPositions(p=>p.filter((_,j)=>j!==i))}><X size={13}/></button>}</div>)}
              <button className="btn-ghost text-xs" onClick={()=>setNewPositions(p=>[...p,''])}><Plus size={13}/>Add Position</button>
            </div>
          </div>
          <div className="flex gap-3 justify-end"><button className="btn-ghost" onClick={()=>setBuModal({open:false,editing:null})}>Cancel</button><button className="btn-primary" onClick={saveBU} disabled={saving}>{saving?<Loader2 size={14} className="animate-spin"/>:<Save size={14}/>}{buModal.editing?'Update':'Create'}</button></div>
        </div>
      </Modal>

      {/* Add Slots Modal */}
      <Modal open={addReqModal.open} onClose={()=>setAddReqModal({open:false,req:null,addQty:1})} title="Add Slots to Request" subtitle={(addReqModal.req?.positions as any)?.title||''}>
        <div className="space-y-4">
          <div className="p-3 rounded-xl" style={{background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.08)'}}>
            <div className="text-xs text-white/45 mb-1">Current quantity needed</div>
            <div className="text-2xl font-black text-white">{addReqModal.req?.quantity_needed ?? 0}</div>
            <div className="text-xs text-teal-400 mt-0.5">{addReqModal.req?.quantity_hired ?? 0} already hired</div>
          </div>
          <div>
            <label className="form-label">How many more to add?</label>
            <input className="input-glass" type="number" min={1} value={addReqModal.addQty} onChange={e=>setAddReqModal(p=>({...p,addQty:Math.max(1,parseInt(e.target.value)||1)}))}/>
            {addReqModal.req&&<p className="text-xs text-indigo-300 mt-1.5">New total will be <strong>{addReqModal.req.quantity_needed+addReqModal.addQty}</strong> slots</p>}
          </div>
          <div className="flex gap-3 justify-end">
            <button className="btn-ghost" onClick={()=>setAddReqModal({open:false,req:null,addQty:1})}>Cancel</button>
            <button className="btn-primary" onClick={saveAddReq} disabled={saving}>{saving?<Loader2 size={14} className="animate-spin"/>:<PlusCircle size={14}/>}Add Slots</button>
          </div>
        </div>
      </Modal>

      {/* Request Modal */}
      <Modal open={reqModal.open} onClose={()=>setReqModal({open:false,bu:null})} title="Add Staffing Request" subtitle={reqModal.bu?.name}>
        <div className="space-y-4">
          <div><label className="form-label">Position *</label><select className="input-glass" value={reqForm.position_id} onChange={e=>setReqForm(p=>({...p,position_id:e.target.value}))}><option value="">Select position</option>{reqModal.bu?.positions?.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select>{!reqModal.bu?.positions?.length&&<p className="text-xs text-amber-400 mt-1">No positions yet — add positions to this unit first.</p>}</div>
          <div><label className="form-label">Quantity Needed</label><input className="input-glass" type="number" min={1} value={reqForm.quantity_needed} onChange={e=>setReqForm(p=>({...p,quantity_needed:parseInt(e.target.value)||1}))}/></div>
          <div className="flex gap-3 justify-end"><button className="btn-ghost" onClick={()=>setReqModal({open:false,bu:null})}>Cancel</button><button className="btn-primary" onClick={saveReq} disabled={saving||!reqModal.bu?.positions?.length}>{saving?<Loader2 size={14} className="animate-spin"/>:<ListPlus size={14}/>}Add Request</button></div>
        </div>
      </Modal>
    </div>
  );
}
