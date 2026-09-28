import React, { useState } from 'react';
import { Search, MapPin, SlidersHorizontal, Star, Volume2, ShieldCheck, Sparkles } from 'lucide-react';
import StudioCard from '../components/StudioCard';
import { STUDIOS, LOCATIONS } from '../data/mockData';

export default function JamView({ onSelectStudio, onPlaySample, selectedCity, setSelectedCity }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('All');
  const [maxPrice, setMaxPrice] = useState(1500);
  const [minRating, setMinRating] = useState(0);

  const studioTypes = ['All', 'Recording Studio', 'Practice Room', 'Band Room', 'Acoustic & Band Room', 'Mastering & Production'];

  const filteredStudios = STUDIOS.filter((studio) => {
    const matchesSearch = studio.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      studio.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      studio.amenities.some(a => a.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesType = selectedType === 'All' || studio.type === selectedType;
    const matchesPrice = studio.pricePerHour <= maxPrice;
    const matchesRating = studio.rating >= minRating;

    return matchesSearch && matchesType && matchesPrice && matchesRating;
  });

  return (
    <div className="pt-28 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-10 text-left">
        <span className="text-xs font-bold uppercase tracking-widest text-[#dfa06e] bg-[#dfa06e]/10 px-3 py-1 rounded-full border border-[#dfa06e]/20">
          Studio Discovery
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-[#f6f2ec] tracking-tight mt-3">
          Book a Studio.
        </h1>
        <p className="text-sm sm:text-base text-[#b5aba0] mt-2 max-w-2xl font-normal">
          Acoustically soundproofed live rooms, vintage Neve analog consoles, and rehearsal suites ready for your next session.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-card rounded-3xl p-5 mb-10 border border-white/10 shadow-xl space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          
          {/* Search Input */}
          <div className="md:col-span-5 flex items-center gap-3 bg-[#14110e] border border-white/10 rounded-2xl px-4 py-2.5">
            <Search className="w-4 h-4 text-[#787067] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, gear, or area..."
              className="w-full bg-transparent text-xs sm:text-sm text-[#f6f2ec] placeholder-[#787067] focus:outline-none"
            />
          </div>

          {/* City / Area Selector */}
          <div className="md:col-span-3 flex items-center gap-2 bg-[#14110e] border border-white/10 rounded-2xl px-3 py-2.5">
            <MapPin className="w-4 h-4 text-[#dfa06e] shrink-0" />
            <select
              value={selectedCity.id}
              onChange={(e) => {
                const loc = LOCATIONS.find(l => l.id === e.target.value);
                if (loc) setSelectedCity(loc);
              }}
              className="w-full bg-transparent text-xs text-[#f6f2ec] focus:outline-none cursor-pointer"
            >
              {LOCATIONS.map(l => (
                <option key={l.id} value={l.id} className="bg-[#14110e] text-white">{l.name} ({l.state})</option>
              ))}
            </select>
          </div>

          {/* Price Filter */}
          <div className="md:col-span-4 flex flex-col justify-center px-4 py-2 bg-[#14110e] border border-white/10 rounded-2xl">
            <div className="flex justify-between text-xs text-[#b5aba0] mb-1">
              <span>Max Price / hr</span>
              <span className="font-bold text-[#dfa06e]">₹{maxPrice}/hr</span>
            </div>
            <input
              type="range"
              min="400"
              max="1500"
              step="50"
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#dfa06e] cursor-pointer h-1 bg-white/10 rounded-lg"
            />
          </div>

        </div>

        {/* Studio Type Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pt-2 no-scrollbar">
          <span className="text-xs text-[#787067] font-semibold uppercase tracking-wider shrink-0 mr-1">
            Type:
          </span>
          {studioTypes.map((type) => (
            <button
              key={type}
              onClick={() => setSelectedType(type)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                selectedType === type
                  ? 'bg-[#dfa06e] text-[#090807] font-bold shadow-md shadow-[#dfa06e]/20'
                  : 'bg-[#14110e] text-[#b5aba0] hover:text-white border border-white/5'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Studios Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredStudios.map((studio) => (
          <StudioCard
            key={studio.id}
            studio={studio}
            onSelect={onSelectStudio}
            onPlaySample={onPlaySample}
          />
        ))}
      </div>

      {filteredStudios.length === 0 && (
        <div className="text-center py-20 bg-[#14110e] rounded-3xl border border-white/5 p-8">
          <h3 className="text-lg font-bold text-[#f6f2ec]">No studios matching your filters</h3>
          <p className="text-xs text-[#787067] mt-1">Try expanding your price range or resetting the type filter.</p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedType('All');
              setMaxPrice(1500);
            }}
            className="mt-4 px-6 py-2 rounded-full bg-[#dfa06e] text-[#090807] font-semibold text-xs cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      )}

    </div>
  );
}
