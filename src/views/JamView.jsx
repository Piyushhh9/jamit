import React, { useState, useEffect } from 'react';
import { Search, MapPin, PlusCircle, X, AlertCircle } from 'lucide-react';
import StudioCard from '../components/StudioCard';
import { studiosApi } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';

export default function JamView({ onSelectStudio, onPlaySample, selectedCity, setSelectedCity, onRequireAuth }) {
  const { isAuthenticated, referenceData, refreshReferenceData } = useAuth();
  const [studios, setStudios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('All');
  const [selectedAreaId, setSelectedAreaId] = useState('');
  const [maxPrice, setMaxPrice] = useState(2500);
  const [cityComingSoon, setCityComingSoon] = useState(false);

  // Create Studio Modal
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('Recording Studio');
  const [newAddress, setNewAddress] = useState('');
  const [newAreaId, setNewAreaId] = useState('');
  const [newPrice, setNewPrice] = useState('650');
  const [newContact, setNewContact] = useState('');
  const [newFacilities, setNewFacilities] = useState('Neve Preamps, Drum Kit, Soundproof Vocal Booth');
  const [newDate, setNewDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const cities = referenceData?.cities || [];
  const areas = referenceData?.areas || [];
  const studioTypes = ['All', 'Recording Studio', 'Practice Room', 'Live Room & Jam Space', 'Mastering & Production'];

  useEffect(() => {
    if (!areas.length || !cities.length) {
      refreshReferenceData?.();
    }
  }, [areas.length, cities.length, refreshReferenceData]);

  useEffect(() => {
    if (areas.length && !newAreaId) {
      setNewAreaId(String(areas[0].id));
    }
  }, [areas, newAreaId]);

  useEffect(() => {
    if (!showCreate) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowCreate(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showCreate]);

  const loadStudios = async () => {
    setLoading(true);
    try {
      const res = await studiosApi.list({
        search: searchQuery,
        type: selectedType,
        areaId: selectedAreaId,
        city: selectedCity?.slug || 'pune',
        maxPrice,
      });
      setStudios(res.data?.items || []);
      setCityComingSoon(Boolean(res.data?.cityComingSoon));
    } catch {
      setStudios([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudios();
  }, [searchQuery, selectedType, selectedAreaId, maxPrice, selectedCity?.slug]);

  const handleCreateStudio = async (e) => {
    e.preventDefault();
    setFormError(null);
    const nextErrors = {};
    const resolvedAreaId = newAreaId || (areas[0]?.id ? String(areas[0].id) : '');

    if (!newName.trim()) nextErrors.newName = 'Studio name is required.';
    if (!newAddress.trim()) nextErrors.newAddress = 'Full street address in Pune is required.';
    if (!resolvedAreaId) nextErrors.newAreaId = 'Please select a Pune area.';
    if (!newPrice || Number(newPrice) < 100) nextErrors.newPrice = 'Hourly rate must be at least ₹100.';
    if (!newDate) nextErrors.newDate = 'Please select an initial open date.';

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setFormError('Please fix the highlighted fields before publishing.');
      return;
    }

    setCreating(true);
    try {
      await studiosApi.create({
        name: newName.trim(),
        studioType: newType,
        address: newAddress.trim(),
        citySlug: 'pune',
        areaId: Number(resolvedAreaId),
        pricePerHour: Number(newPrice),
        contactDetails: newContact.trim(),
        facilities: newFacilities
          .split(',')
          .map((s) => ({ name: s.trim(), type: 'equipment' }))
          .filter((f) => f.name),
        availability: [
          { availableDate: newDate, startTime: '14:00', endTime: '16:00' },
          { availableDate: newDate, startTime: '17:00', endTime: '19:00' },
          { availableDate: newDate, startTime: '20:00', endTime: '22:00' },
        ],
      });
      setShowCreate(false);
      setNewName('');
      setNewAddress('');
      setFieldErrors({});
      await loadStudios();
    } catch (err) {
      setFormError(err.message || 'Could not create studio');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="pt-28 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-left">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#dfa06e] bg-[#dfa06e]/10 px-3 py-1 rounded-full border border-[#dfa06e]/20">
            Studio Discovery • Pune
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#f6f2ec] tracking-tight mt-3">
            Book a Studio.
          </h1>
          <p className="text-sm sm:text-base text-[#b5aba0] mt-2 max-w-2xl">
            Soundproof rehearsal rooms, recording suites, and live gear in Pune.
          </p>
        </div>

        <button
          onClick={() => (isAuthenticated ? setShowCreate(true) : onRequireAuth?.())}
          className="self-start md:self-auto flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] text-[#090807] font-bold text-xs cursor-pointer shadow-lg"
        >
          <PlusCircle className="w-4 h-4" />
          <span>List Your Pune Studio</span>
        </button>
      </div>

      {/* Filters */}
      <div className="glass-card rounded-3xl p-5 mb-10 border border-white/10 shadow-xl space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 flex items-center gap-3 bg-[#14110e] border border-white/10 rounded-2xl px-4 py-2.5">
            <Search className="w-4 h-4 text-[#787067] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search studio, gear, or area..."
              className="w-full bg-transparent text-xs sm:text-sm text-[#f6f2ec] placeholder-[#787067] focus:outline-none"
            />
          </div>

          <div className="md:col-span-2 flex items-center gap-2 bg-[#14110e] border border-white/10 rounded-2xl px-3 py-2.5">
            <MapPin className="w-4 h-4 text-[#dfa06e] shrink-0" />
            <select
              value={selectedCity?.slug || 'pune'}
              onChange={(e) => {
                const loc = cities.find((l) => l.slug === e.target.value);
                if (loc) setSelectedCity(loc);
              }}
              className="w-full bg-transparent text-xs text-[#f6f2ec] focus:outline-none cursor-pointer"
            >
              {cities.map((l) => (
                <option key={l.slug} value={l.slug} className="bg-[#14110e]">
                  {l.name} {l.isActive ? '' : '(Soon)'}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 flex items-center bg-[#14110e] border border-white/10 rounded-2xl px-3 py-2.5">
            <select
              aria-label="Filter studios by Pune area"
              value={selectedAreaId}
              onChange={(e) => setSelectedAreaId(e.target.value)}
              className="w-full bg-[#14110e] text-xs text-[#f6f2ec] focus:outline-none cursor-pointer"
            >
              <option value="" className="bg-[#14110e]">All Pune Areas</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id} className="bg-[#14110e]">{a.name}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 flex flex-col justify-center px-4 py-2 bg-[#14110e] border border-white/10 rounded-2xl">
            <div className="flex justify-between text-xs text-[#b5aba0] mb-1">
              <span>Max / hr</span>
              <span className="font-bold text-[#dfa06e]">₹{maxPrice}/hr</span>
            </div>
            <input
              type="range"
              min="300"
              max="3000"
              step="50"
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#dfa06e] cursor-pointer h-1 bg-white/10 rounded-lg"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pt-1 no-scrollbar">
          {studioTypes.map((type) => (
            <button
              key={type}
              onClick={() => setSelectedType(type)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer ${
                selectedType === type
                  ? 'bg-[#dfa06e] text-[#090807] font-bold'
                  : 'bg-[#14110e] text-[#b5aba0] border border-white/5'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {cityComingSoon ? (
        <div className="text-center py-16 bg-[#14110e] rounded-3xl border border-[#dfa06e]/25 p-8">
          <h3 className="text-lg font-bold text-[#f6f2ec]">{selectedCity?.name} is Coming Soon</h3>
          <p className="text-xs text-[#b5aba0] mt-1">Jammit studio bookings are live exclusively in Pune right now.</p>
        </div>
      ) : loading ? (
        <div className="py-12 text-center text-xs text-[#787067]">Loading studios…</div>
      ) : studios.length > 0 ? (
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
      ) : (
        <div className="text-center py-20 bg-[#14110e] rounded-3xl border border-white/5 p-8 space-y-3">
          <h3 className="text-lg font-bold text-[#f6f2ec]">No studios match your filters yet</h3>
          <p className="text-xs text-[#787067]">Own or manage a rehearsal studio in Pune? List it above to start taking bookings.</p>
        </div>
      )}

      {showCreate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="list-studio-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCreate(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
        >
          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto glass-modal rounded-3xl p-6 border border-white/10 text-left">
            <button
              type="button"
              aria-label="Close modal"
              onClick={() => setShowCreate(false)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 id="list-studio-title" className="text-xl font-bold text-[#f6f2ec] mb-4">List a Pune Studio</h3>
            {formError && (
              <div role="alert" className="mb-3 p-3 rounded-xl bg-red-950/30 border border-red-500/30 text-xs text-red-300 flex gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            <form noValidate onSubmit={handleCreateStudio} className="space-y-3 text-xs">
              <div>
                <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Studio Name *</label>
                <input
                  required
                  aria-invalid={Boolean(fieldErrors.newName)}
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value);
                    setFieldErrors((p) => ({ ...p, newName: '' }));
                  }}
                  placeholder="e.g. Resonance Sound Lab"
                  className="jammit-input w-full rounded-xl px-3.5 py-2.5"
                />
                {fieldErrors.newName && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.newName}</p>}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Studio Type *</label>
                  <select value={newType} onChange={(e) => setNewType(e.target.value)} className="jammit-input w-full rounded-xl px-3 py-2.5">
                    {studioTypes.filter((t) => t !== 'All').map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Pune Area *</label>
                  <select
                    aria-invalid={Boolean(fieldErrors.newAreaId)}
                    value={newAreaId || areas[0]?.id || ''}
                    onChange={(e) => {
                      setNewAreaId(e.target.value);
                      setFieldErrors((p) => ({ ...p, newAreaId: '' }));
                    }}
                    className="jammit-input w-full rounded-xl px-3 py-2.5"
                  >
                    {areas.length === 0 ? <option value="">Loading Pune areas...</option> : areas.map((a) => <option key={a.id} value={a.id}>{a.name}, Pune</option>)}
                  </select>
                  {fieldErrors.newAreaId && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.newAreaId}</p>}
                </div>
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Full Street Address in Pune *</label>
                <input
                  required
                  aria-invalid={Boolean(fieldErrors.newAddress)}
                  value={newAddress}
                  onChange={(e) => {
                    setNewAddress(e.target.value);
                    setFieldErrors((p) => ({ ...p, newAddress: '' }));
                  }}
                  placeholder="Lane, building, landmark in Pune"
                  className="jammit-input w-full rounded-xl px-3.5 py-2.5"
                />
                {fieldErrors.newAddress && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.newAddress}</p>}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Hourly Rate (₹) *</label>
                  <input
                    required
                    type="number"
                    min="100"
                    aria-invalid={Boolean(fieldErrors.newPrice)}
                    value={newPrice}
                    onChange={(e) => {
                      setNewPrice(e.target.value);
                      setFieldErrors((p) => ({ ...p, newPrice: '' }));
                    }}
                    placeholder="Hourly Rate (₹)"
                    className="jammit-input w-full rounded-xl px-3.5 py-2.5"
                  />
                  {fieldErrors.newPrice && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.newPrice}</p>}
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Studio Contact Phone/Email</label>
                  <input value={newContact} onChange={(e) => setNewContact(e.target.value)} placeholder="+91... or studio@..." className="jammit-input w-full rounded-xl px-3.5 py-2.5" />
                </div>
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Equipment & Facilities</label>
                <input value={newFacilities} onChange={(e) => setNewFacilities(e.target.value)} placeholder="Equipment & Facilities (comma-separated)" className="jammit-input w-full rounded-xl px-3.5 py-2.5" />
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Initial Open Date * (creates 3 default slots)</label>
                <input
                  required
                  type="date"
                  aria-invalid={Boolean(fieldErrors.newDate)}
                  value={newDate}
                  onChange={(e) => {
                    setNewDate(e.target.value);
                    setFieldErrors((p) => ({ ...p, newDate: '' }));
                  }}
                  className="jammit-input w-full rounded-xl px-3.5 py-2"
                />
                {fieldErrors.newDate && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.newDate}</p>}
              </div>
              <button type="submit" disabled={creating} className="w-full py-3 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] text-[#090807] font-bold cursor-pointer disabled:opacity-60">
                {creating ? 'Publishing Studio…' : 'Publish Studio'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
