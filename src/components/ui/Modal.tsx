'use client';
import { ReactNode, useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  maxWidth?: string;
}

export default function Modal({ open, onClose, title, subtitle, children, maxWidth='540px' }: ModalProps) {
  useEffect(()=>{
    const fn=(e:KeyboardEvent)=>{ if(e.key==='Escape') onClose(); };
    if(open){ document.addEventListener('keydown',fn); document.body.style.overflow='hidden'; }
    return ()=>{ document.removeEventListener('keydown',fn); document.body.style.overflow=''; };
  },[open,onClose]);

  if(!open) return null;
  return (
    <div className="modal-overlay" onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
      <div className="modal-box" style={{maxWidth}}>
        <div className="flex items-start justify-between p-5 border-b border-white/10">
          <div><h2 className="text-base font-bold text-white">{title}</h2>{subtitle&&<p className="text-xs text-white/40 mt-0.5">{subtitle}</p>}</div>
          <button onClick={onClose} className="ml-4 w-8 h-8 rounded-lg flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-all flex-shrink-0"><X size={15}/></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
