import React, { useState } from 'react';
import { 
  Sparkles, 
  Search, 
  Calendar, 
  MapPin, 
  Mic2, 
  Music, 
  Users, 
  GraduationCap, 
  ArrowRight,
  Disc,
  Play
} from 'lucide-react';
import { LOCATIONS } from '../data/mockData';

export default function HeroBanner({ 
  onExploreStudios, 
  onFindJam, 
  onQuickSearch, 
  selectedCity, 
  onPlaySample 
}) {
  const [activeCategory, setActiveCategory] = useState('studios');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArea, setSelectedArea] = useState('all');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    onQuickSearch({
      category: activeCategory,
      query: searchQuery,
      area: selectedArea,
      city: selectedCity.name
    });
  };

  return (
    <section className="relative pt-32 pb-20 md:pt-40 md:pb-28 overflow-hidden">
      {/* Cinematic Dark Wooden Atmosphere Background */}
      <div className="absolute inset-0 z-0">
        <img
          src="https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?q=80&w=2000&auto=format&fit=crop"
          alt="Atmospheric Acoustic Studio"
          className="w-full h-full object-cover object-center brightness-[0.25] contrast-[1.1] filter scale-105 transition-transform duration-1000 ease-out"
        />
        {/* Warm wooden tone gradient overlays */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#090807] via-[#090807]/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#090807] via-transparent to-[#090807]/90" />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[400px] bg-[#dfa06e]/10 rounded-full blur-[120px] pointer-events-none" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        
        {/* Subtle Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1b1612]/90 border border-[#dfa06e]/30 shadow-lg shadow-black/60 mb-6 backdrop-blur-xl animate-in fade-in slide-in-from-bottom-3 duration-500">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#dfa06e] opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#dfa06e]"></span>
          </span>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#dfa06e]">
            Music Happens Together
          </span>
        </div>

        {/* Main Heading */}
        <h1 className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold text-[#f6f2ec] tracking-tight max-w-4xl mx-auto leading-[1.08] animate-in fade-in slide-in-from-bottom-4 duration-700">
          Find your <span className="bg-gradient-to-r from-[#f6f2ec] via-[#dfa06e] to-[#c5935f] bg-clip-text text-transparent">sound.</span>
        </h1>

        {/* Subtitle */}
        <p className="mt-6 text-base sm:text-xl text-[#b5aba0] max-w-2xl mx-auto font-normal leading-relaxed animate-in fade-in slide-in-from-bottom-5 duration-700">
          Book acoustic studios, find musicians to jam with, learn from masters, and discover live music gigs around you.
        </p>

        {/* Primary CTA Buttons */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4 animate-in fade-in slide-in-from-bottom-6 duration-700">
          <button
            onClick={onExploreStudios}
            className="group relative px-7 py-3.5 rounded-full bg-[#f6f2ec] text-[#090807] font-semibold text-sm hover:bg-[#dfa06e] transition-all duration-300 shadow-xl shadow-black/50 flex items-center gap-2 cursor-pointer hover:scale-105 active:scale-95"
          >
            <span>Explore Studios</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            onClick={onFindJam}
            className="px-7 py-3.5 rounded-full bg-[#1b1612]/80 hover:bg-[#261f19] text-[#f6f2ec] border border-white/15 hover:border-[#dfa06e]/50 font-semibold text-sm backdrop-blur-xl transition-all duration-300 flex items-center gap-2 cursor-pointer hover:scale-105 active:scale-95 shadow-lg"
          >
            <Users className="w-4 h-4 text-[#dfa06e]" />
            <span>Find a Jam</span>
          </button>

          {/* Quick Sound Sample Preview Button */}
          <button
            onClick={() => onPlaySample({
              title: 'Studio 101 Live Room Acoustic Test',
              artist: 'Acoustic Guitar & Warm Reverb',
              type: 'Studio Acoustic Profile'
            })}
            className="px-4 py-3.5 rounded-full bg-[#1b1612]/40 hover:bg-[#1b1612] text-[#b5aba0] hover:text-[#dfa06e] border border-white/10 text-xs font-medium backdrop-blur-md transition-all flex items-center gap-2 cursor-pointer"
            title="Listen to Studio Acoustic Sample"
          >
            <Play className="w-3.5 h-3.5 fill-current text-[#dfa06e]" />
            <span className="hidden sm:inline">Preview Acoustics</span>
          </button>
        </div>

        {/* Quick Search Dock / Floating Interactive Filter Bar */}
        <div className="mt-14 max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-8 duration-700">
          <div className="glass-modal rounded-3xl p-3 sm:p-4 border border-white/10 shadow-2xl backdrop-blur-2xl">
            
            {/* Category Tabs */}
            <div className="flex items-center justify-center gap-1 sm:gap-2 mb-4 overflow-x-auto pb-1 no-scrollbar">
              {[
                { id: 'studios', label: 'Studios', icon: Mic2 },
                { id: 'jams', label: 'Open Jams', icon: Users },
                { id: 'bands', label: 'Live Bands', icon: Music },
                { id: 'cafes', label: 'Café Gigs', icon: Disc },
                { id: 'tutors', label: 'Master Tutors', icon: GraduationCap },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveCategory(tab.id)}
                    className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-[#dfa06e] text-[#090807] font-semibold shadow-md shadow-[#dfa06e]/20'
                        : 'text-[#b5aba0] hover:text-[#f6f2ec] hover:bg-white/5'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Search Input Bar */}
            <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-2 text-left">
              
              {/* Query Input */}
              <div className="md:col-span-6 flex items-center gap-3 bg-[#14110e] border border-white/10 rounded-2xl px-4 py-2.5 focus-within:border-[#dfa06e]/50 transition-colors">
                <Search className="w-4 h-4 text-[#787067] shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    activeCategory === 'studios' ? 'Search by gear, e.g. "Neve", "Drum Kit", "Acoustic"...' :
                    activeCategory === 'jams' ? 'Search by genre or instrument, e.g. "Rock Vocalist"...' :
                    activeCategory === 'bands' ? 'Search band by genre or name, e.g. "Acoustic Duo"...' :
                    activeCategory === 'cafes' ? 'Search cafes, e.g. "Koregaon Park", "Acoustic night"...' :
                    'Search tutor by instrument, e.g. "Guitar", "Vocals"...'
                  }
                  className="w-full bg-transparent text-sm text-[#f6f2ec] placeholder-[#787067] focus:outline-none"
                />
              </div>

              {/* Area Selector */}
              <div className="md:col-span-3 flex items-center gap-2 bg-[#14110e] border border-white/10 rounded-2xl px-3 py-2.5">
                <MapPin className="w-4 h-4 text-[#dfa06e] shrink-0" />
                <select
                  value={selectedArea}
                  onChange={(e) => setSelectedArea(e.target.value)}
                  className="w-full bg-transparent text-xs text-[#f6f2ec] focus:outline-none cursor-pointer"
                >
                  <option value="all" className="bg-[#14110e] text-white">All {selectedCity.name} Areas</option>
                  {selectedCity.areas?.map((area) => (
                    <option key={area} value={area} className="bg-[#14110e] text-white">{area}</option>
                  ))}
                </select>
              </div>

              {/* Submit Search Button */}
              <div className="md:col-span-3">
                <button
                  type="submit"
                  className="w-full h-full min-h-[42px] bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-semibold text-xs rounded-2xl px-4 flex items-center justify-center gap-2 transition-all shadow-md shadow-[#dfa06e]/20 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Search {activeCategory}</span>
                </button>
              </div>

            </form>
          </div>
        </div>

        {/* Live Metrics Pills */}
        <div className="mt-12 flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-xs text-[#b5aba0]">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#dfa06e]" />
            <span><strong className="text-[#f6f2ec] font-semibold">45+</strong> Verified Studios in {selectedCity.name}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#dfa06e]" />
            <span><strong className="text-[#f6f2ec] font-semibold">120+</strong> Musicians Looking to Jam</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#dfa06e]" />
            <span><strong className="text-[#f6f2ec] font-semibold">100%</strong> Sound-Tested Acoustics</span>
          </div>
        </div>

      </div>
    </section>
  );
}
