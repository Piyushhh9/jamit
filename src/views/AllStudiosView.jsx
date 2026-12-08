import React, { useState, useEffect } from 'react';
import { Search, MapPin, ArrowLeft, SlidersHorizontal } from 'lucide-react';
import StudioCard from '../components/StudioCard';
import { studiosApi } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';

export default function AllStudiosView({ onBack, onSelectStudio, onPlaySample, selectedCity, setSelectedCity }) {
  const { referenceData } = useAuth();
  const [studios, setStudios] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('All');
  const [sortBy, setSortBy] = useState('featured');

  const cities = referenceData?.cities || [];
  const types = ['All', 'Recording Studio', 'Practice Room', 'Live Room & Jam Space', 'Mastering & Production'];

  useEffect(() => {
    studiosApi
      .list({
        search: searchQuery,
        type: selectedType,
        sortBy,
        city: selectedCity?.slug || 'pune',
        limit: 50,
      })
      .then((res) => setStudios(res.data?.items || []))
      .catch(() => setStudios([]));
  }, [searchQuery, selectedType, sortBy, selectedCity?.slug]);

  return (
    <div className="pt-28 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-left">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#b5aba0] hover:text-[#dfa06e] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Discovery</span>
      </button>

      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-widest text-[#dfa06e] bg-[#dfa06e]/10 px-3 py-1 rounded-full border border-[#dfa06e]/20">
          Complete Studio Catalog
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-[#f6f2ec] tracking-tight mt-3">
          All Pune Studios.
        </h1>
      </div>

      <div className="glass-card rounded-3xl p-5 mb-10 border border-white/10 shadow-xl space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 flex items-center gap-3 bg-[#14110e] border border-white/10 rounded-2xl px-4 py-2.5">
            <Search className="w-4 h-4 text-[#787067] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search gear, microphones, or area..."
              className="w-full bg-transparent text-xs sm:text-sm text-[#f6f2ec] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3 flex items-center gap-2 bg-[#14110e] border border-white/10 rounded-2xl px-3 py-2.5">
            <MapPin className="w-4 h-4 text-[#dfa06e] shrink-0" />
            <select
              aria-label="Filter studios by city"
              value={selectedCity?.slug || 'pune'}
              onChange={(e) => {
                const loc = cities.find((l) => l.slug === e.target.value);
                if (loc) setSelectedCity(loc);
              }}
              className="w-full bg-[#14110e] text-xs text-[#f6f2ec] focus:outline-none cursor-pointer"
            >
              {cities.map((l) => (
                <option key={l.slug} value={l.slug} className="bg-[#14110e]">
                  {l.name} {l.isActive ? '' : '(Coming Soon)'}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4 flex items-center gap-2 bg-[#14110e] border border-white/10 rounded-2xl px-3 py-2.5">
            <SlidersHorizontal className="w-4 h-4 text-[#dfa06e] shrink-0" />
            <select
              aria-label="Sort studios"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full bg-[#14110e] text-xs text-[#f6f2ec] focus:outline-none cursor-pointer"
            >
              <option value="featured" className="bg-[#14110e]">Sort: Featured First</option>
              <option value="rating" className="bg-[#14110e]">Sort: Highest Rated</option>
              <option value="price-low" className="bg-[#14110e]">Price: Low to High</option>
              <option value="price-high" className="bg-[#14110e]">Price: High to Low</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pt-1 no-scrollbar">
          {types.map((t) => (
            <button
              key={t}
              onClick={() => setSelectedType(t)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer ${
                selectedType === t ? 'bg-[#dfa06e] text-[#090807] font-bold' : 'bg-[#14110e] text-[#b5aba0] border border-white/5'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {studios.map((studio) => (
          <StudioCard
            key={studio.id}
            studio={{ ...studio, image: studio.primaryImage || 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?q=80&w=1200&auto=format&fit=crop' }}
            onSelect={onSelectStudio}
            onPlaySample={onPlaySample}
          />
        ))}
      </div>
    </div>
  );
}
