import React, { useState } from 'react';
import { Search, X, Mic2, Users, Music, Disc, GraduationCap, ArrowRight, Star, MapPin } from 'lucide-react';
import { STUDIOS, JAMS, BANDS, CAFES, TUTORS } from '../data/mockData';

export default function GlobalSearchModal({ 
  isOpen, 
  onClose, 
  onSelectStudio, 
  onSelectJam, 
  onSelectBand, 
  onSelectCafe, 
  onSelectTutor 
}) {
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState('all');

  if (!isOpen) return null;

  const q = query.toLowerCase().trim();

  const filteredStudios = STUDIOS.filter(s => 
    s.name.toLowerCase().includes(q) || 
    s.location.toLowerCase().includes(q) || 
    s.amenities.some(a => a.toLowerCase().includes(q)) ||
    s.type.toLowerCase().includes(q)
  );

  const filteredJams = JAMS.filter(j =>
    j.title.toLowerCase().includes(q) ||
    j.genre.toLowerCase().includes(q) ||
    j.location.toLowerCase().includes(q) ||
    j.lookingFor.some(l => l.instrument.toLowerCase().includes(q))
  );

  const filteredBands = BANDS.filter(b =>
    b.name.toLowerCase().includes(q) ||
    b.genres.some(g => g.toLowerCase().includes(q)) ||
    b.location.toLowerCase().includes(q)
  );

  const filteredCafes = CAFES.filter(c =>
    c.name.toLowerCase().includes(q) ||
    c.location.toLowerCase().includes(q) ||
    c.eventTitle.toLowerCase().includes(q)
  );

  const filteredTutors = TUTORS.filter(t =>
    t.name.toLowerCase().includes(q) ||
    t.category.toLowerCase().includes(q) ||
    t.instrument.toLowerCase().includes(q)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 sm:p-6 overflow-y-auto bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-3xl glass-modal rounded-3xl overflow-hidden border border-white/10 shadow-2xl mt-12 sm:mt-20 text-left animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Header */}
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center gap-3">
          <Search className="w-5 h-5 text-[#dfa06e]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search studios, jams, bands, cafes, or master tutors..."
            className="w-full bg-transparent text-base text-[#f6f2ec] placeholder-[#787067] focus:outline-none"
          />
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-[#b5aba0] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Pills */}
        <div className="px-4 py-2.5 bg-[#14110e]/60 border-b border-white/5 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: 'all', label: 'All Results' },
            { id: 'studios', label: `Studios (${filteredStudios.length})` },
            { id: 'jams', label: `Jams (${filteredJams.length})` },
            { id: 'bands', label: `Bands (${filteredBands.length})` },
            { id: 'cafes', label: `Cafés (${filteredCafes.length})` },
            { id: 'tutors', label: `Tutors (${filteredTutors.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer transition-all ${
                filterType === tab.id
                  ? 'bg-[#dfa06e] text-[#090807] font-bold'
                  : 'text-[#b5aba0] hover:text-white hover:bg-white/5'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Results Body */}
        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-6 custom-scrollbar">
          
          {/* Studios */}
          {(filterType === 'all' || filterType === 'studios') && filteredStudios.length > 0 && (
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#787067] px-2 block mb-2">
                Studios & Acoustic Spaces
              </span>
              <div className="space-y-2">
                {filteredStudios.map(studio => (
                  <div
                    key={studio.id}
                    onClick={() => {
                      onSelectStudio(studio);
                      onClose();
                    }}
                    className="flex items-center justify-between p-3 rounded-2xl bg-[#14110e] hover:bg-[#261f19] border border-white/5 hover:border-[#dfa06e]/40 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={studio.image} alt={studio.name} className="w-12 h-12 rounded-xl object-cover" />
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-[#f6f2ec] group-hover:text-white truncate">{studio.name}</h4>
                        <p className="text-xs text-[#787067] truncate">{studio.location} • {studio.type}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-sm font-bold text-[#dfa06e]">₹{studio.pricePerHour}/hr</span>
                      <span className="text-[10px] text-[#b5aba0] block">★ {studio.rating}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Jams */}
          {(filterType === 'all' || filterType === 'jams') && filteredJams.length > 0 && (
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#787067] px-2 block mb-2">
                Active Community Jams
              </span>
              <div className="space-y-2">
                {filteredJams.map(jam => (
                  <div
                    key={jam.id}
                    onClick={() => {
                      onSelectJam(jam);
                      onClose();
                    }}
                    className="flex items-center justify-between p-3 rounded-2xl bg-[#14110e] hover:bg-[#261f19] border border-white/5 hover:border-[#dfa06e]/40 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={jam.host.avatar} alt={jam.host.name} className="w-10 h-10 rounded-full object-cover" />
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-[#f6f2ec] group-hover:text-white truncate">{jam.title}</h4>
                        <p className="text-xs text-[#787067] truncate">Host: {jam.host.name} • {jam.genre}</p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#dfa06e] bg-[#dfa06e]/10 px-2.5 py-1 rounded-full border border-[#dfa06e]/20 shrink-0">
                      {jam.date}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bands */}
          {(filterType === 'all' || filterType === 'bands') && filteredBands.length > 0 && (
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#787067] px-2 block mb-2">
                Live Bands for Events
              </span>
              <div className="space-y-2">
                {filteredBands.map(band => (
                  <div
                    key={band.id}
                    onClick={() => {
                      onSelectBand(band);
                      onClose();
                    }}
                    className="flex items-center justify-between p-3 rounded-2xl bg-[#14110e] hover:bg-[#261f19] border border-white/5 hover:border-[#dfa06e]/40 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={band.image} alt={band.name} className="w-12 h-12 rounded-xl object-cover" />
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-[#f6f2ec] group-hover:text-white truncate">{band.name}</h4>
                        <p className="text-xs text-[#787067] truncate">{band.location} • {band.members}-piece</p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-[#dfa06e]">₹{band.pricePerEvent.toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tutors */}
          {(filterType === 'all' || filterType === 'tutors') && filteredTutors.length > 0 && (
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#787067] px-2 block mb-2">
                Master Music Tutors
              </span>
              <div className="space-y-2">
                {filteredTutors.map(tutor => (
                  <div
                    key={tutor.id}
                    onClick={() => {
                      onSelectTutor(tutor);
                      onClose();
                    }}
                    className="flex items-center justify-between p-3 rounded-2xl bg-[#14110e] hover:bg-[#261f19] border border-white/5 hover:border-[#dfa06e]/40 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={tutor.avatar} alt={tutor.name} className="w-10 h-10 rounded-full object-cover" />
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-[#f6f2ec] group-hover:text-white truncate">{tutor.name}</h4>
                        <p className="text-xs text-[#787067] truncate">{tutor.instrument} • {tutor.experience}</p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-[#dfa06e]">₹{tutor.pricePerSession}/session</span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
