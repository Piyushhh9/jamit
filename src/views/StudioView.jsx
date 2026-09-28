import React, { useState } from 'react';
import { Search, Users, MapPin, PlusCircle, Filter, Sparkles, CheckCircle2 } from 'lucide-react';
import JamCard from '../components/JamCard';
import { JAMS, LOCATIONS } from '../data/mockData';

export default function StudioView({ onSelectJam, onOpenCreateJam, selectedCity, setSelectedCity }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedInstrument, setSelectedInstrument] = useState('All');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [selectedSkill, setSelectedSkill] = useState('All');

  const instruments = ['All', 'Guitar', 'Vocals', 'Drums', 'Bass', 'Keyboard', 'Saxophone'];
  const genres = ['All', 'Indie / Alt-Rock', 'Neo-Soul / Jazz Fusion', 'Bollywood Acoustic / Folk', 'Prog Metal / Djent'];

  const filteredJams = JAMS.filter((jam) => {
    const matchesSearch = jam.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      jam.host.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      jam.location.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesInstrument = selectedInstrument === 'All' || 
      jam.lookingFor.some(l => l.instrument.toLowerCase().includes(selectedInstrument.toLowerCase()) && l.status === 'needed');

    const matchesGenre = selectedGenre === 'All' || jam.genre === selectedGenre;
    const matchesSkill = selectedSkill === 'All' || jam.skillLevel.toLowerCase().includes(selectedSkill.toLowerCase());

    return matchesSearch && matchesInstrument && matchesGenre && matchesSkill;
  });

  return (
    <div className="pt-28 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-left">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#dfa06e] bg-[#dfa06e]/10 px-3 py-1 rounded-full border border-[#dfa06e]/20">
            Musician Community
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#f6f2ec] tracking-tight mt-3">
            Find your next jam.
          </h1>
          <p className="text-sm sm:text-base text-[#b5aba0] mt-2 max-w-2xl font-normal">
            Discover passionate musicians looking for your instruments. Apply to open rehearsal slots or broadcast your own jam call.
          </p>
        </div>

        <button
          onClick={onOpenCreateJam}
          className="self-start md:self-auto flex items-center gap-2 px-6 py-3.5 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-xs shadow-xl shadow-[#dfa06e]/20 transition-all cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Broadcast Jam Call</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-card rounded-3xl p-5 mb-10 border border-white/10 shadow-xl space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          
          {/* Search */}
          <div className="md:col-span-6 flex items-center gap-3 bg-[#14110e] border border-white/10 rounded-2xl px-4 py-2.5">
            <Search className="w-4 h-4 text-[#787067] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by jam title, band name, or host..."
              className="w-full bg-transparent text-xs sm:text-sm text-[#f6f2ec] placeholder-[#787067] focus:outline-none"
            />
          </div>

          {/* Genre selector */}
          <div className="md:col-span-3 flex items-center gap-2 bg-[#14110e] border border-white/10 rounded-2xl px-3 py-2.5">
            <select
              value={selectedGenre}
              onChange={(e) => setSelectedGenre(e.target.value)}
              className="w-full bg-transparent text-xs text-[#f6f2ec] focus:outline-none cursor-pointer"
            >
              {genres.map(g => (
                <option key={g} value={g} className="bg-[#14110e] text-white">Genre: {g}</option>
              ))}
            </select>
          </div>

          {/* Skill level */}
          <div className="md:col-span-3 flex items-center gap-2 bg-[#14110e] border border-white/10 rounded-2xl px-3 py-2.5">
            <select
              value={selectedSkill}
              onChange={(e) => setSelectedSkill(e.target.value)}
              className="w-full bg-transparent text-xs text-[#f6f2ec] focus:outline-none cursor-pointer"
            >
              <option value="All" className="bg-[#14110e] text-white">Skill: All Levels</option>
              <option value="Intermediate" className="bg-[#14110e] text-white">Skill: Intermediate</option>
              <option value="Advanced" className="bg-[#14110e] text-white">Skill: Advanced / Pro</option>
            </select>
          </div>

        </div>

        {/* Instrument Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pt-2 no-scrollbar">
          <span className="text-xs text-[#787067] font-semibold uppercase tracking-wider shrink-0 mr-1">
            Looking For:
          </span>
          {instruments.map((inst) => (
            <button
              key={inst}
              onClick={() => setSelectedInstrument(inst)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                selectedInstrument === inst
                  ? 'bg-[#dfa06e] text-[#090807] font-bold shadow-md shadow-[#dfa06e]/20'
                  : 'bg-[#14110e] text-[#b5aba0] hover:text-white border border-white/5'
              }`}
            >
              {inst}
            </button>
          ))}
        </div>
      </div>

      {/* Jams Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredJams.map((jam) => (
          <JamCard
            key={jam.id}
            jam={jam}
            onSelect={onSelectJam}
          />
        ))}
      </div>

      {filteredJams.length === 0 && (
        <div className="text-center py-20 bg-[#14110e] rounded-3xl border border-white/5 p-8">
          <h3 className="text-lg font-bold text-[#f6f2ec]">No open jams match your criteria</h3>
          <p className="text-xs text-[#787067] mt-1">Be the first to host a jam session with your required lineup!</p>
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
