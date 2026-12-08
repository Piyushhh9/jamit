import React, { useState, useEffect } from 'react';
import { Search, PlusCircle } from 'lucide-react';
import JamCard from '../components/JamCard';
import Checkbox from '../components/ui/Checkbox';
import { jamsApi } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';

export default function StudioView({ onSelectJam, onOpenCreateJam, selectedCity }) {
  const { referenceData, refreshReferenceData } = useAuth();
  const [jams, setJams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedInstrumentId, setSelectedInstrumentId] = useState('');
  const [selectedGenreId, setSelectedGenreId] = useState('');
  const [selectedSkill, setSelectedSkill] = useState('All');
  const [contributionFilter, setContributionFilter] = useState('');
  const [selectedAreaId, setSelectedAreaId] = useState('');
  const [onlyOpen, setOnlyOpen] = useState(true);
  const [sortBy, setSortBy] = useState('date');
  const [cityComingSoon, setCityComingSoon] = useState(false);

  const instruments = referenceData?.instruments || [];
  const genres = referenceData?.genres || [];
  const areas = referenceData?.areas || [];

  useEffect(() => {
    if (!instruments.length || !genres.length || !areas.length) {
      refreshReferenceData?.();
    }
  }, [instruments.length, genres.length, areas.length, refreshReferenceData]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await jamsApi.list({
          search: searchQuery,
          instrumentId: selectedInstrumentId,
          genreId: selectedGenreId,
          experience: selectedSkill,
          contribution: contributionFilter,
          areaId: selectedAreaId,
          city: selectedCity?.slug || 'pune',
          onlyOpen: onlyOpen ? 'true' : '',
          sortBy,
        });
        if (active) {
          setJams(res.data?.items || []);
          setCityComingSoon(Boolean(res.data?.cityComingSoon));
        }
      } catch {
        if (active) setJams([]);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [searchQuery, selectedInstrumentId, selectedGenreId, selectedSkill, contributionFilter, selectedAreaId, onlyOpen, sortBy, selectedCity?.slug]);

  return (
    <div className="pt-28 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-left">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#dfa06e] bg-[#dfa06e]/10 px-3 py-1 rounded-full border border-[#dfa06e]/20">
            Pune Musician Community
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#f6f2ec] tracking-tight mt-3">
            Discover & Join Jams.
          </h1>
          <p className="text-sm sm:text-base text-[#b5aba0] mt-2 max-w-2xl">
            Filter by instrument vacancies, genre, experience, studio contribution, area, and distance.
          </p>
        </div>

        <button
          onClick={onOpenCreateJam}
          className="self-start md:self-auto flex items-center gap-2 px-6 py-3.5 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] text-[#090807] font-bold text-xs shadow-xl shadow-[#dfa06e]/20 cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Host a Jam Session</span>
        </button>
      </div>

      {/* Filters */}
      <div className="glass-card rounded-3xl p-5 mb-10 border border-white/10 shadow-xl space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 flex items-center gap-3 bg-[#14110e] border border-white/10 rounded-2xl px-4 py-2.5">
            <Search className="w-4 h-4 text-[#787067] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, host, or venue..."
              className="w-full bg-transparent text-xs text-[#f6f2ec] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by genre"
            value={selectedGenreId}
            onChange={(e) => setSelectedGenreId(e.target.value)}
            className="jammit-input rounded-2xl px-3 py-2.5 text-xs"
          >
            <option value="">All Genres</option>
            {genres.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>

          <select
            aria-label="Filter by experience level"
            value={selectedSkill}
            onChange={(e) => setSelectedSkill(e.target.value)}
            className="jammit-input rounded-2xl px-3 py-2.5 text-xs"
          >
            <option value="All">All Experience</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
            <option value="Professional">Professional</option>
          </select>

          <select
            aria-label="Filter by contribution"
            value={contributionFilter}
            onChange={(e) => setContributionFilter(e.target.value)}
            className="jammit-input rounded-2xl px-3 py-2.5 text-xs"
          >
            <option value="">Contribution: Any</option>
            <option value="free">Free Jams Only</option>
            <option value="paid">Shared Studio Cost</option>
          </select>

          <select
            aria-label="Sort jams"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="jammit-input rounded-2xl px-3 py-2.5 text-xs"
          >
            <option value="date">Sort: Date & Time</option>
            <option value="distance">Sort: Distance (Pune)</option>
            <option value="newest">Sort: Newly Posted</option>
            <option value="contribution-low">Sort: Lowest Contribution</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setSelectedInstrumentId('')}
              className={`px-3 py-1.5 rounded-full text-xs cursor-pointer ${
                !selectedInstrumentId ? 'bg-[#dfa06e] text-[#090807] font-bold' : 'bg-[#14110e] text-[#b5aba0] border border-white/5'
              }`}
            >
              All Instruments
            </button>
            {instruments.slice(0, 10).map((inst) => (
              <button
                key={inst.id}
                onClick={() => setSelectedInstrumentId(String(inst.id))}
                className={`px-3 py-1.5 rounded-full text-xs whitespace-nowrap cursor-pointer ${
                  selectedInstrumentId === String(inst.id)
                    ? 'bg-[#dfa06e] text-[#090807] font-bold'
                    : 'bg-[#14110e] text-[#b5aba0] border border-white/5'
                }`}
              >
                {inst.icon} {inst.name}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter by Pune area"
              value={selectedAreaId}
              onChange={(e) => setSelectedAreaId(e.target.value)}
              className="jammit-input rounded-xl px-3 py-1.5 text-xs"
            >
              <option value="">All Pune Areas</option>
              {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>

            <Checkbox
              id="studio-only-open"
              checked={onlyOpen}
              onChange={setOnlyOpen}
              label={<span className="text-xs text-[#b5aba0]">Open vacancies only</span>}
              className="items-center"
            />
          </div>
        </div>
      </div>

      {cityComingSoon ? (
        <div className="text-center py-16 bg-[#14110e] rounded-3xl border border-[#dfa06e]/25 p-8">
          <h3 className="text-lg font-bold text-[#f6f2ec]">{selectedCity?.name} is Coming Soon</h3>
          <p className="text-xs text-[#b5aba0] mt-1">Jam sessions are currently active exclusively in Pune.</p>
        </div>
      ) : loading ? (
        <div className="py-12 text-center text-xs text-[#787067]">Loading jams…</div>
      ) : jams.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {jams.map((jam) => (
            <JamCard
              key={jam.id}
              jam={{ ...jam, date: `${jam.scheduledDate} • ${jam.startTime}` }}
              onSelect={onSelectJam}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-[#14110e] rounded-3xl border border-white/5 p-8">
          <h3 className="text-lg font-bold text-[#f6f2ec]">No open jams match your criteria</h3>
          <p className="text-xs text-[#787067] mt-1">Be the first to host a jam session in Pune!</p>
          <button
            onClick={onOpenCreateJam}
            className="mt-4 px-6 py-2.5 rounded-full bg-[#dfa06e] text-[#090807] font-bold text-xs cursor-pointer"
          >
            Host a Jam Session
          </button>
        </div>
      )}
    </div>
  );
}
