'use client';
import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Search, User, Building2, Calendar, Phone, Mail, Loader2, X } from 'lucide-react';
import { Applicant, STATUS_LABELS, STATUS_COLORS } from '@/lib/types';
import { format, parseISO } from 'date-fns';

export default function SearchApplicantPage() {
  const [query, setQuery]     = useState('');
  const [results, setResults] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [lastQuery, setLastQuery] = useState('');

  const search = useCallback(async (q?: string) => {
    const term = (q ?? query).trim();
    if (!term) return;
    setLoading(true);
    setSearched(true);
    setLastQuery(term);
    const { data } = await supabase
      .from('applicants')
      .select('*, hr_users(first_name,last_name), business_units(name)')
      .ilike('name', `%${term}%`)
      .order('inquiry_date', { ascending: false })
      .limit(60);
    setResults((data || []) as Applicant[]);
    setLoading(false);
  }, [query]);

  const handleKey = (e: React.KeyboardEvent) => { if (e.key === 'Enter') search(); };

  const clear = () => { setQuery(''); setResults([]); setSearched(false); };

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">Search Applicant</h1>
        <p className="text-sm text-white/45 mt-0.5">Find any applicant by name across all stages</p>
      </div>

      {/* Search bar */}
      <div className="glass rounded-2xl p-4">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35" />
            <input
              className="input-glass pl-9 pr-9"
              placeholder="Type applicant name and press Enter…"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={handleKey}
              autoFocus
            />
            {query && (
              <button onClick={clear} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white transition-colors">
                <X size={13} />
              </button>
            )}
          </div>
          <button className="btn-primary" onClick={() => search()} disabled={loading || !query.trim()}>
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
            Search
          </button>
        </div>
      </div>

      {/* Results count */}
      {searched && !loading && (
        <div className="text-xs text-white/40 px-1">
          {results.length === 0
            ? `No results for "${lastQuery}"`
            : `${results.length} result${results.length !== 1 ? 's' : ''} for "${lastQuery}"`
          }
        </div>
      )}

      {/* Loading skeletons */}
      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="h-24 rounded-2xl shimmer" />)}
        </div>
      )}

      {/* Results */}
      {!loading && results.length > 0 && (
        <div className="space-y-3">
          {results.map(a => {
            const hr = a.hr_users as any;
            const bu = a.business_units as any;
            return (
              <div key={a.id} className="glass rounded-2xl p-4 card-hover">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.25)' }}>
                    <User size={18} className="text-indigo-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-white">{a.name}</span>
                      <span className={`badge ${STATUS_COLORS[a.status]}`}>{STATUS_LABELS[a.status]}</span>
                      <span className="badge bg-white/5 text-white/40 border-white/10 capitalize">{a.application_type}</span>
                    </div>
                    <div className="text-sm text-white/55 mt-0.5">{a.position}</div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
                      {hr && (
                        <span className="flex items-center gap-1 text-xs text-white/40">
                          <User size={11} />{hr.first_name} {hr.last_name}
                        </span>
                      )}
                      {bu && (
                        <span className="flex items-center gap-1 text-xs text-white/40">
                          <Building2 size={11} />{bu.name}
                        </span>
                      )}
                      <span className="flex items-center gap-1 text-xs text-white/40">
                        <Calendar size={11} />{format(parseISO(a.inquiry_date), 'MMM d, yyyy')}
                      </span>
                      {a.contact_no && (
                        <span className="flex items-center gap-1 text-xs text-white/40">
                          <Phone size={11} />{a.contact_no}
                        </span>
                      )}
                      {a.email && (
                        <span className="flex items-center gap-1 text-xs text-white/40">
                          <Mail size={11} />{a.email}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Empty state */}
      {searched && !loading && results.length === 0 && (
        <div className="glass rounded-2xl p-14 text-center">
          <Search size={40} className="text-white/15 mx-auto mb-3" />
          <p className="text-white/35 text-sm">No applicants found matching <strong className="text-white/50">"{lastQuery}"</strong></p>
          <p className="text-white/20 text-xs mt-1">Try a different name or partial name</p>
        </div>
      )}

      {/* Initial state */}
      {!searched && (
        <div className="glass rounded-2xl p-14 text-center">
          <Search size={40} className="text-white/10 mx-auto mb-3" />
          <p className="text-white/25 text-sm">Enter a name above to search applicants</p>
        </div>
      )}
    </div>
  );
}
