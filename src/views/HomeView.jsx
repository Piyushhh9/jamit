import React, { useState } from 'react';
import HeroBanner from '../components/HeroBanner';
import SectionHeader from '../components/SectionHeader';
import HorizontalCarousel from '../components/HorizontalCarousel';
import StudioCard from '../components/StudioCard';
import JamCard from '../components/JamCard';
import BandCard from '../components/BandCard';
import CafeGigCard from '../components/CafeGigCard';
import { STUDIOS, JAMS, BANDS, CAFES } from '../data/mockData';
import { Sparkles, Mic2, Users, Music, Coffee, ArrowRight } from 'lucide-react';

export default function HomeView({ 
  onNavigate, 
  onSelectStudio, 
  onSelectJam, 
  onSelectBand, 
  onSelectCafe, 
  onPlaySample, 
  selectedCity 
}) {
  const [jamFilter, setJamFilter] = useState('All');

  const jamFilterChips = [
    'All',
    'Guitar',
    'Vocals',
    'Drums',
    'Bass',
    'Keyboard',
    'Indie',
    'Rock',
    'Jazz',
    'Acoustic'
  ];

  const filteredJams = JAMS.filter((jam) => {
    if (jamFilter === 'All') return true;
    return jam.tags?.includes(jamFilter);
  });

  return (
    <div className="space-y-16 sm:space-y-24">
      {/* 1. HERO / BANNER */}
      <HeroBanner
        selectedCity={selectedCity}
        onExploreStudios={() => onNavigate('jam')}
        onFindJam={() => onNavigate('studio')}
        onQuickSearch={(params) => {
          if (params.category === 'studios') onNavigate('jam');
          else if (params.category === 'jams') onNavigate('studio');
          else if (params.category === 'tutors') onNavigate('learn');
          else onNavigate('all-studios');
        }}
        onPlaySample={onPlaySample}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20 sm:space-y-28">
        
        {/* 2. BOOK STUDIOS SECTION (Horizontal Sliding Netflix-Style Carousel) */}
        <section id="book-studios" className="relative">
          <SectionHeader
            title="Book Studios"
            subtitle="Find a space that sounds like you."
            onSeeAll={() => onNavigate('all-studios')}
            seeAllText="See all studios →"
          />

          <HorizontalCarousel>
            {STUDIOS.map((studio) => (
              <StudioCard
                key={studio.id}
                studio={studio}
                onSelect={onSelectStudio}
                onPlaySample={onPlaySample}
              />
            ))}
          </HorizontalCarousel>
        </section>

        {/* 3. DISCOVER JAMS SECTION (Horizontal Sliding Carousel with Filter Chips) */}
        <section id="discover-jams" className="relative">
          <SectionHeader
            title="Discover Jams"
            subtitle="Find musicians who are looking for you."
            onSeeAll={() => onNavigate('studio')}
            seeAllText="View all open jams →"
          />

          <HorizontalCarousel
            filterChips={jamFilterChips}
            activeFilter={jamFilter}
            onFilterChange={setJamFilter}
          >
            {filteredJams.map((jam) => (
              <JamCard
                key={jam.id}
                jam={jam}
                onSelect={onSelectJam}
              />
            ))}
          </HorizontalCarousel>
        </section>

        {/* 4. BOOK BANDS SECTION (Horizontal Sliding Carousel) */}
        <section id="book-bands" className="relative">
          <SectionHeader
            title="Book Bands"
            subtitle="Bring live music to your next event."
            onSeeAll={() => onNavigate('home')}
            seeAllText="Explore all bands →"
          />

          <HorizontalCarousel>
            {BANDS.map((band) => (
              <BandCard
                key={band.id}
                band={band}
                onSelect={onSelectBand}
                onPlaySample={onPlaySample}
              />
            ))}
          </HorizontalCarousel>
        </section>

        {/* 5. CAFÉS WITH GIGS SECTION (Horizontal Sliding Carousel) */}
        <section id="cafes-gigs" className="relative">
          <SectionHeader
            title="Cafés with Gigs"
            subtitle="Good coffee. Great music."
            onSeeAll={() => onNavigate('home')}
            seeAllText="See all cafe gigs →"
          />

          <HorizontalCarousel>
            {CAFES.map((cafe) => (
              <CafeGigCard
                key={cafe.id}
                cafe={cafe}
                onSelect={onSelectCafe}
              />
            ))}
          </HorizontalCarousel>
        </section>

        {/* Luxury Platform Banner: "Music Happens Together" */}
        <section className="relative rounded-3xl overflow-hidden glass-card p-8 sm:p-12 border border-[#dfa06e]/20 text-center">
          <div className="max-w-2xl mx-auto space-y-4">
            <span className="text-xs uppercase font-bold tracking-widest text-[#dfa06e]">
              Built For Musicians
            </span>
            <h3 className="text-2xl sm:text-4xl font-extrabold text-[#f6f2ec]">
              Turn your bedroom riffs into stage anthems.
            </h3>
            <p className="text-xs sm:text-sm text-[#b5aba0] leading-relaxed">
              JAMIT bridges the gap between solitary practice and real-world musical energy. Find your drummer, rehearse in acoustically treated rooms, and perform live.
            </p>
            <div className="pt-2 flex justify-center gap-3">
              <button
                onClick={() => onNavigate('studio')}
                className="px-6 py-3 rounded-full bg-[#dfa06e] text-[#090807] font-bold text-xs hover:bg-[#e8b082] transition-colors cursor-pointer"
              >
                Find Musicians Nearby
              </button>
              <button
                onClick={() => onNavigate('jam')}
                className="px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 text-[#f6f2ec] font-semibold text-xs transition-colors cursor-pointer"
              >
                Reserve a Studio
              </button>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}
