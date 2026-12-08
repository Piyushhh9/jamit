import React, { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { studiosApi, jamsApi, bandsApi, cafesApi, tutorsApi } from '../services/apiClient';

export default function GlobalSearchModal({
  isOpen,
  onClose,
  onSelectStudio,
  onSelectJam,
  onSelectBand,
  onSelectCafe,
  onSelectTutor,
}) {
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [results, setResults] = useState({ studios: [], jams: [], bands: [], cafes: [], tutors: [] });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const [st, jm, bd, cf, tt] = await Promise.all([
          studiosApi.list({ search: query, limit: 6 }),
          jamsApi.list({ search: query, limit: 6 }),
          bandsApi.list({ search: query, limit: 6 }),
          cafesApi.listGigs({ search: query, limit: 6 }),
          tutorsApi.list({ search: query, limit: 6 }),
        ]);
        if (active) {
          setResults({
            studios: st.data?.items || [],
            jams: jm.data?.items || [],
            bands: bd.data?.items || [],
            cafes: cf.data?.items || [],
            tutors: tt.data?.items || [],
          });
        }
      } catch {
        // ignore
      } finally {
        if (active) setLoading(false);
      }
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isOpen, query]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      className="fixed inset-0 z-50 flex items-start justify-center p-4 sm:p-6 overflow-y-auto bg-black/85 backdrop-blur-md"
    >
      <div
        className="relative w-full max-w-3xl glass-modal rounded-3xl overflow-hidden border border-white/10 shadow-2xl mt-12 sm:mt-20 text-left"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center gap-3">
          <Search className="w-5 h-5 text-[#dfa06e]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Pune studios, jams, bands, cafés, or tutors..."
            className="w-full bg-transparent text-base text-[#f6f2ec] placeholder-[#787067] focus:outline-none"
          />
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-[#b5aba0] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-2.5 bg-[#14110e]/60 border-b border-white/5 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: 'all', label: 'All Results' },
            { id: 'studios', label: `Studios (${results.studios.length})` },
            { id: 'jams', label: `Jams (${results.jams.length})` },
            { id: 'bands', label: `Bands (${results.bands.length})` },
            { id: 'cafes', label: `Cafés (${results.cafes.length})` },
            { id: 'tutors', label: `Tutors (${results.tutors.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer ${
                filterType === tab.id ? 'bg-[#dfa06e] text-[#090807] font-bold' : 'text-[#b5aba0] hover:text-white hover:bg-white/5'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-6 custom-scrollbar">
          {loading && <p className="text-xs text-[#787067] text-center py-4">Searching…</p>}

          {(filterType === 'all' || filterType === 'studios') && results.studios.length > 0 && (
            <div className="space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#787067] px-2 block">Studios</span>
              {results.studios.map((s) => (
                <div
                  key={s.id}
                  onClick={() => { onSelectStudio(s); onClose(); }}
                  className="flex items-center justify-between p-3 rounded-2xl bg-[#14110e] hover:bg-[#261f19] border border-white/5 cursor-pointer"
                >
                  <div>
                    <h4 className="text-sm font-bold text-[#f6f2ec]">{s.name}</h4>
                    <p className="text-xs text-[#787067]">{s.location} • {s.type}</p>
                  </div>
                  <span className="text-sm font-bold text-[#dfa06e]">₹{s.pricePerHour}/hr</span>
                </div>
              ))}
            </div>
          )}

          {(filterType === 'all' || filterType === 'jams') && results.jams.length > 0 && (
            <div className="space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#787067] px-2 block">Open Jams</span>
              {results.jams.map((j) => (
                <div
                  key={j.id}
                  onClick={() => { onSelectJam(j); onClose(); }}
                  className="flex items-center justify-between p-3 rounded-2xl bg-[#14110e] hover:bg-[#261f19] border border-white/5 cursor-pointer"
                >
                  <div>
                    <h4 className="text-sm font-bold text-[#f6f2ec]">{j.title}</h4>
                    <p className="text-xs text-[#787067]">Host: {j.host?.name} • {j.genre}</p>
                  </div>
                  <span className="text-xs text-[#dfa06e]">{j.scheduledDate}</span>
                </div>
              ))}
            </div>
          )}

          {(filterType === 'all' || filterType === 'bands') && results.bands.length > 0 && (
            <div className="space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#787067] px-2 block">Bands</span>
              {results.bands.map((b) => (
                <div
                  key={b.id}
                  onClick={() => { onSelectBand(b); onClose(); }}
                  className="flex items-center justify-between p-3 rounded-2xl bg-[#14110e] hover:bg-[#261f19] border border-white/5 cursor-pointer"
                >
                  <div>
                    <h4 className="text-sm font-bold text-[#f6f2ec]">{b.name}</h4>
                    <p className="text-xs text-[#787067]">{b.location} • {b.genre}</p>
                  </div>
                  <span className="text-xs text-[#dfa06e]">★ {b.rating}</span>
                </div>
              ))}
            </div>
          )}

          {(filterType === 'all' || filterType === 'cafes') && results.cafes.length > 0 && (
            <div className="space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#787067] px-2 block">Café Gigs</span>
              {results.cafes.map((c) => (
                <div
                  key={c.gigId}
                  onClick={() => { onSelectCafe(c); onClose(); }}
                  className="flex items-center justify-between p-3 rounded-2xl bg-[#14110e] hover:bg-[#261f19] border border-white/5 cursor-pointer"
                >
                  <div>
                    <h4 className="text-sm font-bold text-[#f6f2ec]">{c.eventTitle}</h4>
                    <p className="text-xs text-[#787067]">{c.name} • {c.performer}</p>
                  </div>
                  <span className="text-xs text-[#dfa06e]">{c.price}</span>
                </div>
              ))}
            </div>
          )}

          {(filterType === 'all' || filterType === 'tutors') && results.tutors.length > 0 && (
            <div className="space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#787067] px-2 block">Master Tutors</span>
              {results.tutors.map((t) => (
                <div
                  key={t.id}
                  onClick={() => { onSelectTutor(t); onClose(); }}
                  className="flex items-center justify-between p-3 rounded-2xl bg-[#14110e] hover:bg-[#261f19] border border-white/5 cursor-pointer"
                >
                  <div>
                    <h4 className="text-sm font-bold text-[#f6f2ec]">{t.name}</h4>
                    <p className="text-xs text-[#787067]">{t.instrument} • {t.location}</p>
                  </div>
                  <span className="text-sm font-bold text-[#dfa06e]">₹{t.pricePerSession}/session</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
