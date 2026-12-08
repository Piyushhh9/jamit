import React, { useState, useEffect } from 'react';
import HeroBanner from '../components/HeroBanner';
import SectionHeader from '../components/SectionHeader';
import HorizontalCarousel from '../components/HorizontalCarousel';
import StudioCard from '../components/StudioCard';
import JamCard from '../components/JamCard';
import BandCard from '../components/BandCard';
import CafeGigCard from '../components/CafeGigCard';
import { studiosApi, jamsApi, bandsApi, cafesApi } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { MapPin, Sparkles } from 'lucide-react';

export default function HomeView({
  onNavigate,
  onSelectStudio,
  onSelectJam,
  onSelectBand,
  onSelectCafe,
  onPlaySample,
  selectedCity,
  onOpenCreateJam,
}) {
  const { referenceData } = useAuth();
  const [jamFilter, setJamFilter] = useState('All');
  const [studios, setStudios] = useState([]);
  const [jams, setJams] = useState([]);
  const [bands, setBands] = useState([]);
  const [cafes, setCafes] = useState([]);
  const [loading, setLoading] = useState(true);

  const citySlug = selectedCity?.slug || 'pune';
  const isCityActive = selectedCity?.isActive !== false;

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [stRes, jamRes, bandRes, cafeRes] = await Promise.all([
          studiosApi.list({ city: citySlug, limit: 12 }),
          jamsApi.list({ city: citySlug, limit: 12 }),
          bandsApi.list({ city: citySlug, limit: 12 }),
          cafesApi.listGigs({ city: citySlug, limit: 12 }),
        ]);
        if (!active) return;
        setStudios(stRes.data?.items || []);
        setJams(jamRes.data?.items || []);
        setBands(bandRes.data?.items || []);
        setCafes(cafeRes.data?.items || []);
      } catch {
        // Keep empty arrays on error
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [citySlug]);

  const jamFilterChips = ['All', ...(referenceData?.genres?.slice(0, 7).map((g) => g.name) || [])];

  const filteredJams = jams.filter((jam) => {
    if (jamFilter === 'All') return true;
    return jam.genre === jamFilter;
  });

  const formatJamForCard = (jam) => ({
    ...jam,
    date: `${jam.scheduledDate} • ${jam.startTime}`,
  });

  return (
    <div className="space-y-16 sm:space-y-24">
      <HeroBanner
        selectedCity={selectedCity || { name: 'Pune', slug: 'pune', areas: referenceData?.areas?.map((a) => a.name) || [] }}
        onExploreStudios={() => onNavigate('jam')}
        onFindJam={() => onNavigate('studio')}
        onQuickSearch={(params) => {
          if (params.category === 'studios') onNavigate('jam');
          else if (params.category === 'jams') onNavigate('studio');
          else if (params.category === 'tutors') onNavigate('learn');
          else if (params.category === 'bands') onNavigate('bands');
          else if (params.category === 'cafes') onNavigate('cafes');
          else onNavigate('all-studios');
        }}
        onPlaySample={onPlaySample}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20 sm:space-y-28">
        {!isCityActive && (
          <div className="p-6 rounded-3xl glass-card border border-[#dfa06e]/30 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-left">
              <div className="w-10 h-10 rounded-2xl bg-[#dfa06e]/15 text-[#dfa06e] flex items-center justify-center">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#f6f2ec]">
                  {selectedCity?.name} is Coming Soon to Jammit
                </h3>
                <p className="text-xs text-[#b5aba0]">
                  Jammit is currently operational exclusively in <strong className="text-[#dfa06e]">Pune</strong>. Switch back to Pune to browse and book live services.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Studios */}
        <section id="book-studios" className="relative">
          <SectionHeader
            title="Book Studios in Pune"
            subtitle="Find an acoustic space that sounds like you."
            onSeeAll={() => onNavigate('all-studios')}
            seeAllText="See all studios →"
          />

          {loading ? (
            <div className="text-xs text-[#787067] py-8">Loading verified Pune studios…</div>
          ) : studios.length > 0 ? (
            <HorizontalCarousel>
              {studios.map((studio) => (
                <StudioCard
                  key={studio.id}
                  studio={{ ...studio, image: studio.primaryImage || 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?q=80&w=1200&auto=format&fit=crop' }}
                  onSelect={onSelectStudio}
                  onPlaySample={onPlaySample}
                />
              ))}
            </HorizontalCarousel>
          ) : (
            <div className="p-8 rounded-3xl glass-card border border-white/10 text-center space-y-3">
              <p className="text-sm font-semibold text-[#f6f2ec]">No studios listed in {selectedCity?.name || 'Pune'} yet.</p>
              <p className="text-xs text-[#787067]">Own a recording or rehearsal studio in Pune? Add your studio from the Studios directory.</p>
              <button
                onClick={() => onNavigate('jam')}
                className="px-5 py-2.5 rounded-full bg-[#dfa06e] text-[#090807] font-bold text-xs cursor-pointer"
              >
                Open Studio Directory
              </button>
            </div>
          )}
        </section>

        {/* Discover Jams */}
        <section id="discover-jams" className="relative">
          <SectionHeader
            title="Discover Jams"
            subtitle="Find Pune musicians looking for your instrument."
            onSeeAll={() => onNavigate('studio')}
            seeAllText="View all open jams →"
          />

          {filteredJams.length > 0 ? (
            <HorizontalCarousel
              filterChips={jamFilterChips}
              activeFilter={jamFilter}
              onFilterChange={setJamFilter}
            >
              {filteredJams.map((jam) => (
                <JamCard key={jam.id} jam={formatJamForCard(jam)} onSelect={onSelectJam} />
              ))}
            </HorizontalCarousel>
          ) : (
            <div className="p-8 rounded-3xl glass-card border border-white/10 text-center space-y-3">
              <p className="text-sm font-semibold text-[#f6f2ec]">No open jam sessions matching this filter right now.</p>
              <button
                onClick={onOpenCreateJam}
                className="px-5 py-2.5 rounded-full bg-[#dfa06e] text-[#090807] font-bold text-xs cursor-pointer"
              >
                Host the Next Jam in Pune
              </button>
            </div>
          )}
        </section>

        {/* Book Bands */}
        <section id="book-bands" className="relative">
          <SectionHeader
            title="Discover Pune Bands"
            subtitle="Explore live acts and request contact details privately."
            onSeeAll={() => onNavigate('bands')}
            seeAllText="Explore all bands →"
          />

          {bands.length > 0 ? (
            <HorizontalCarousel>
              {bands.map((band) => (
                <BandCard
                  key={band.id}
                  band={{ ...band, image: band.image || 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?q=80&w=1200&auto=format&fit=crop' }}
                  onSelect={onSelectBand}
                  onPlaySample={onPlaySample}
                />
              ))}
            </HorizontalCarousel>
          ) : (
            <div className="p-8 rounded-3xl glass-card border border-white/10 text-center space-y-3">
              <p className="text-sm font-semibold text-[#f6f2ec]">No bands registered yet in {selectedCity?.name || 'Pune'}.</p>
              <button
                onClick={() => onNavigate('bands')}
                className="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-[#f6f2ec] font-semibold text-xs cursor-pointer"
              >
                Register Your Band
              </button>
            </div>
          )}
        </section>

        {/* Cafés with Gigs */}
        <section id="cafes-gigs" className="relative">
          <SectionHeader
            title="Cafés & Live Gigs"
            subtitle="Good coffee. Great Pune live music."
            onSeeAll={() => onNavigate('cafes')}
            seeAllText="See all cafe gigs →"
          />

          {cafes.length > 0 ? (
            <HorizontalCarousel>
              {cafes.map((cafe) => (
                <CafeGigCard
                  key={cafe.gigId}
                  cafe={{ ...cafe, image: cafe.image || 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?q=80&w=1200&auto=format&fit=crop' }}
                  onSelect={onSelectCafe}
                />
              ))}
            </HorizontalCarousel>
          ) : (
            <div className="p-8 rounded-3xl glass-card border border-white/10 text-center space-y-3">
              <p className="text-sm font-semibold text-[#f6f2ec]">No upcoming café gigs scheduled yet.</p>
              <button
                onClick={() => onNavigate('cafes')}
                className="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-[#f6f2ec] font-semibold text-xs cursor-pointer"
              >
                Explore Cafés & Events
              </button>
            </div>
          )}
        </section>

        {/* Banner */}
        <section className="relative rounded-3xl overflow-hidden glass-card p-8 sm:p-12 border border-[#dfa06e]/20 text-center">
          <div className="max-w-2xl mx-auto space-y-4">
            <span className="text-xs uppercase font-bold tracking-widest text-[#dfa06e]">
              Built For Pune Musicians
            </span>
            <h3 className="text-2xl sm:text-4xl font-extrabold text-[#f6f2ec]">
              Turn your bedroom riffs into stage anthems.
            </h3>
            <p className="text-xs sm:text-sm text-[#b5aba0] leading-relaxed">
              JAMIT bridges solitary practice and real-world musical energy across Koregaon Park, Kothrud, Baner, Viman Nagar, and FC Road.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <button
                onClick={() => onNavigate('studio')}
                className="px-6 py-3 rounded-full bg-[#dfa06e] text-[#090807] font-bold text-xs hover:bg-[#e8b082] cursor-pointer"
              >
                Find Musicians Nearby
              </button>
              <button
                onClick={() => onNavigate('jam')}
                className="px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 text-[#f6f2ec] font-semibold text-xs cursor-pointer"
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
