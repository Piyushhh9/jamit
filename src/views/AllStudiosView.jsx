import React, { useState } from 'react';
import { Search, MapPin, ArrowLeft, SlidersHorizontal, Star, ShieldCheck } from 'lucide-react';
import StudioCard from '../components/StudioCard';
import { STUDIOS, LOCATIONS } from '../data/mockData';

export default function AllStudiosView({ 
  onBack, 
  onSelectStudio, 
  onPlaySample, 
  selectedCity, 
  setSelectedCity 
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('All');
  const [sortBy, setSortBy] = useState('featured');
  const [maxPrice, setMaxPrice] = useState(1500);

  const types = ['All', 'Recording Studio', 'Practice Room', 'Band Room', 'Acoustic & Band Room', 'Mastering & Production'];

  let filtered = STUDIOS.filter((s) => {
    const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.amenities.some(a => a.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesType = selectedType === 'All' || s.type === selectedType;
    const matchesPrice = s.pricePerHour <= maxPrice;

    return matchesSearch && matchesType && matchesPrice;
  });

  if (sortBy === 'price-low') {
    filtered.sort((a, b) => a.pricePerHour - b.pricePerHour);
  } else if (sortBy === 'price-high') {
    filtered.sort((a, b) => b.pricePerHour - a.pricePerHour);
  } else if (sortBy === 'rating') {
    filtered.sort((a, b) => b.rating - a.rating);
  }

  return (
    <div className="pt-28 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-left">
      
      {/* Back button */}
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#b5aba0] hover:text-[#dfa06e] transition-colors mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Discovery</span>
      </button>

      {/* Page Title */}
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-widest text-[#dfa06e] bg-[#dfa06e]/10 px-3 py-1 rounded-full border border-[#dfa06e]/20">
          Complete Catalog
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-[#f6f2ec] tracking-tight mt-3">
          Book a studio.
        </h1>
        <p className="text-sm sm:text-base text-[#b5aba0] mt-2 max-w-2xl font-normal">
          Explore all verified recording studios, rehearsal live rooms, and acoustically isolated production spaces across {selectedCity.name}.
        </p>
      </div>

      {/* Search and Advanced Filters */}
      <div className="glass-card rounded-3xl p-5 mb-10 border border-white/10 shadow-xl space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          
          {/* Search bar */}
          <div className="md:col-span-5 flex items-center gap-3 bg-[#14110e] border border-white/10 rounded-2xl px-4 py-2.5">
            <Search className="w-4 h-4 text-[#787067] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search gear, microhones, room size, or area..."
              className="w-full bg-transparent text-xs sm:text-sm text-[#f6f2ec] placeholder-[#787067] focus:outline-none"
            />
          </div>

          {/* City / Area */}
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

          {/* Sort By */}
          <div className="md:col-span-4 flex items-center gap-2 bg-[#14110e] border border-white/10 rounded-2xl px-3 py-2.5">
            <SlidersHorizontal className="w-4 h-4 text-[#dfa06e] shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full bg-transparent text-xs text-[#f6f2ec] focus:outline-none cursor-pointer"
            >
              <option value="featured" className="bg-[#14110e] text-white">Sort: Featured First</option>
              <option value="rating" className="bg-[#14110e] text-white">Sort: Highest Rated</option>
              <option value="price-low" className="bg-[#14110e] text-white">Price: Low to High</option>
              <option value="price-high" className="bg-[#14110e] text-white">Price: High to Low</option>
            </select>
          </div>

        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pt-2 no-scrollbar">
          {types.map((t) => (
            <button
              key={t}
              onClick={() => setSelectedType(t)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                selectedType === t
                  ? 'bg-[#dfa06e] text-[#090807] font-bold shadow-md shadow-[#dfa06e]/20'
                  : 'bg-[#14110e] text-[#b5aba0] hover:text-white border border-white/5'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Grid count indicator */}
      <div className="flex items-center justify-between mb-6 text-xs text-[#787067]">
        <span>Showing <strong className="text-[#f6f2ec]">{filtered.length}</strong> studio spaces in {selectedCity.name}</span>
        <span>All studios verified for sound isolation standards</span>
      </div>

      {/* Studios Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((studio) => (
          <StudioCard
            key={studio.id}
            studio={studio}
            onSelect={onSelectStudio}
            onPlaySample={onPlaySample}
          />
        ))}
      </div>

    </div>
  );
}
