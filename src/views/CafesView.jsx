import React, { useState, useEffect } from 'react';
import { Search, PlusCircle, X, AlertCircle } from 'lucide-react';
import CafeGigCard from '../components/CafeGigCard';
import { cafesApi } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';

export default function CafesView({ onSelectCafe, selectedCity, onRequireAuth }) {
  const { isAuthenticated, referenceData, refreshReferenceData } = useAuth();
  const [gigs, setGigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [areaId, setAreaId] = useState('');
  const [genreId, setGenreId] = useState('');

  // Create Cafe + Gig modal
  const [showCreate, setShowCreate] = useState(false);
  const [cafeName, setCafeName] = useState('');
  const [cafeAddress, setCafeAddress] = useState('');
  const [newAreaId, setNewAreaId] = useState('');
  const [eventName, setEventName] = useState('');
  const [performerName, setPerformerName] = useState('');
  const [newGenreId, setNewGenreId] = useState('');
  const [eventDate, setEventDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('19:30');
  const [endTime, setEndTime] = useState('22:30');
  const [coverCharge, setCoverCharge] = useState('500');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const areas = referenceData?.areas || [];
  const genres = referenceData?.genres || [];

  useEffect(() => {
    if (!areas.length || !genres.length) {
      refreshReferenceData?.();
    }
  }, [areas.length, genres.length, refreshReferenceData]);

  useEffect(() => {
    if (areas.length && !newAreaId) setNewAreaId(String(areas[0].id));
    if (genres.length && !newGenreId) setNewGenreId(String(genres[0].id));
  }, [areas, genres, newAreaId, newGenreId]);

  useEffect(() => {
    if (!showCreate) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowCreate(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showCreate]);

  const loadGigs = async () => {
    setLoading(true);
    try {
      const res = await cafesApi.listGigs({
        search: searchQuery,
        areaId,
        genreId,
        city: selectedCity?.slug || 'pune',
      });
      setGigs(res.data?.items || []);
    } catch {
      setGigs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGigs();
  }, [searchQuery, areaId, genreId, selectedCity?.slug]);

  const handleCreateCafeAndGig = async (e) => {
    e.preventDefault();
    setError(null);
    const nextErrors = {};
    const resolvedAreaId = newAreaId || (areas[0]?.id ? String(areas[0].id) : '');
    const resolvedGenreId = newGenreId || (genres[0]?.id ? String(genres[0].id) : '');

    if (!cafeName.trim()) nextErrors.cafeName = 'Café name is required.';
    if (!cafeAddress.trim()) nextErrors.cafeAddress = 'Pune address is required.';
    if (!resolvedAreaId) nextErrors.newAreaId = 'Select a Pune area.';
    if (!eventName.trim()) nextErrors.eventName = 'Gig / event title is required.';
    if (!performerName.trim()) nextErrors.performerName = 'Performing band / artist is required.';
    if (!resolvedGenreId) nextErrors.newGenreId = 'Select a music genre.';
    if (!eventDate) nextErrors.eventDate = 'Select an event date.';
    if (!startTime) nextErrors.startTime = 'Select a start time.';
    if (!endTime || (startTime && endTime <= startTime)) {
      nextErrors.endTime = 'End time must be after start time.';
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setError('Please complete all highlighted fields.');
      return;
    }

    setSaving(true);
    try {
      const cafeRes = await cafesApi.createCafe({
        name: cafeName.trim(),
        address: cafeAddress.trim(),
        description: description.trim(),
        citySlug: 'pune',
        areaId: Number(resolvedAreaId),
        tables: [
          { tableName: 'Stage Front (2 Seats)', seatingCapacity: 2 },
          { tableName: 'Acoustic Lounge (4 Seats)', seatingCapacity: 4 },
          { tableName: 'Group Table (6 Seats)', seatingCapacity: 6 },
        ],
      });
      await cafesApi.createGig(cafeRes.data.cafeId, {
        eventName: eventName.trim(),
        performerName: performerName.trim(),
        description: description.trim(),
        genreId: Number(resolvedGenreId),
        eventDate,
        startTime,
        endTime,
        coverCharge: Number(coverCharge || 0),
      });
      setShowCreate(false);
      setCafeName('');
      setCafeAddress('');
      setEventName('');
      setPerformerName('');
      setDescription('');
      setFieldErrors({});
      await loadGigs();
    } catch (err) {
      setError(err.message || 'Could not publish café gig');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pt-28 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-left">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#dfa06e] bg-[#dfa06e]/10 px-3 py-1 rounded-full border border-[#dfa06e]/20">
            Cafés & Live Gigs • Pune
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#f6f2ec] tracking-tight mt-3">
            Live Music Cafés.
          </h1>
          <p className="text-sm sm:text-base text-[#b5aba0] mt-2 max-w-2xl">
            Discover acoustic nights, reserve tables with guaranteed seating capacity, and pay cover charges via Razorpay.
          </p>
        </div>

        <button
          onClick={() => (isAuthenticated ? setShowCreate(true) : onRequireAuth?.())}
          className="self-start md:self-auto flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] text-[#090807] font-bold text-xs cursor-pointer shadow-lg"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Publish Café & Live Gig</span>
        </button>
      </div>

      <div className="glass-card rounded-3xl p-5 mb-10 border border-white/10 shadow-xl grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6 flex items-center gap-3 bg-[#14110e] border border-white/10 rounded-2xl px-4 py-2.5">
          <Search className="w-4 h-4 text-[#787067] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search café, event name, or performing artist..."
            className="w-full bg-transparent text-xs sm:text-sm text-[#f6f2ec] focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter gigs by genre"
          value={genreId}
          onChange={(e) => setGenreId(e.target.value)}
          className="jammit-input md:col-span-3 rounded-2xl px-3 py-2.5 text-xs"
        >
          <option value="">All Genres</option>
          {genres.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        <select
          aria-label="Filter gigs by Pune area"
          value={areaId}
          onChange={(e) => setAreaId(e.target.value)}
          className="jammit-input md:col-span-3 rounded-2xl px-3 py-2.5 text-xs"
        >
          <option value="">All Pune Areas</option>
          {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-[#787067]">Loading live gigs…</div>
      ) : gigs.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {gigs.map((cafe) => (
            <CafeGigCard
              key={cafe.gigId}
              cafe={{ ...cafe, image: cafe.image || 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?q=80&w=1200&auto=format&fit=crop' }}
              onSelect={onSelectCafe}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-[#14110e] rounded-3xl border border-white/5 p-8">
          <p className="text-sm font-semibold text-[#f6f2ec]">No live café gigs scheduled in Pune yet.</p>
        </div>
      )}

      {showCreate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="publish-cafe-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCreate(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
        >
          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto glass-modal rounded-3xl p-6 border border-white/10 text-left">
            <button type="button" aria-label="Close modal" onClick={() => setShowCreate(false)} className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 text-white flex items-center justify-center cursor-pointer">
              <X className="w-4 h-4" />
            </button>
            <h3 id="publish-cafe-title" className="text-xl font-bold text-[#f6f2ec] mb-4">Publish Pune Café & Live Gig</h3>
            {error && (
              <div role="alert" className="mb-3 p-3 rounded-xl bg-red-950/30 border border-red-500/30 text-xs text-red-300 flex gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <form noValidate onSubmit={handleCreateCafeAndGig} className="space-y-3 text-xs">
              <div>
                <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Café Name *</label>
                <input
                  required
                  aria-invalid={Boolean(fieldErrors.cafeName)}
                  value={cafeName}
                  onChange={(e) => {
                    setCafeName(e.target.value);
                    setFieldErrors((p) => ({ ...p, cafeName: '' }));
                  }}
                  placeholder="e.g. Pagdandi Acoustic Lounge"
                  className="jammit-input w-full rounded-xl px-3.5 py-2.5"
                />
                {fieldErrors.cafeName && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.cafeName}</p>}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Pune Address *</label>
                  <input
                    required
                    aria-invalid={Boolean(fieldErrors.cafeAddress)}
                    value={cafeAddress}
                    onChange={(e) => {
                      setCafeAddress(e.target.value);
                      setFieldErrors((p) => ({ ...p, cafeAddress: '' }));
                    }}
                    placeholder="Street / Lane in Pune"
                    className="jammit-input w-full rounded-xl px-3.5 py-2.5"
                  />
                  {fieldErrors.cafeAddress && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.cafeAddress}</p>}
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
                <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Gig / Event Title *</label>
                <input
                  required
                  aria-invalid={Boolean(fieldErrors.eventName)}
                  value={eventName}
                  onChange={(e) => {
                    setEventName(e.target.value);
                    setFieldErrors((p) => ({ ...p, eventName: '' }));
                  }}
                  placeholder="Saturday Acoustic Sessions"
                  className="jammit-input w-full rounded-xl px-3.5 py-2.5"
                />
                {fieldErrors.eventName && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.eventName}</p>}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Performing Band / Artist *</label>
                  <input
                    required
                    aria-invalid={Boolean(fieldErrors.performerName)}
                    value={performerName}
                    onChange={(e) => {
                      setPerformerName(e.target.value);
                      setFieldErrors((p) => ({ ...p, performerName: '' }));
                    }}
                    placeholder="Artist or Band name"
                    className="jammit-input w-full rounded-xl px-3.5 py-2.5"
                  />
                  {fieldErrors.performerName && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.performerName}</p>}
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Genre *</label>
                  <select
                    aria-invalid={Boolean(fieldErrors.newGenreId)}
                    value={newGenreId || genres[0]?.id || ''}
                    onChange={(e) => {
                      setNewGenreId(e.target.value);
                      setFieldErrors((p) => ({ ...p, newGenreId: '' }));
                    }}
                    className="jammit-input w-full rounded-xl px-3 py-2.5"
                  >
                    {genres.length === 0 ? <option value="">Loading genres...</option> : genres.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                  {fieldErrors.newGenreId && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.newGenreId}</p>}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                <div>
                  <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Event Date *</label>
                  <input
                    required
                    type="date"
                    aria-invalid={Boolean(fieldErrors.eventDate)}
                    value={eventDate}
                    onChange={(e) => {
                      setEventDate(e.target.value);
                      setFieldErrors((p) => ({ ...p, eventDate: '' }));
                    }}
                    className="jammit-input w-full rounded-xl px-2.5 py-2"
                  />
                  {fieldErrors.eventDate && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.eventDate}</p>}
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Start *</label>
                  <input
                    required
                    type="time"
                    aria-invalid={Boolean(fieldErrors.startTime)}
                    value={startTime}
                    onChange={(e) => {
                      setStartTime(e.target.value);
                      setFieldErrors((p) => ({ ...p, startTime: '' }));
                    }}
                    className="jammit-input w-full rounded-xl px-2.5 py-2"
                  />
                  {fieldErrors.startTime && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.startTime}</p>}
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">End *</label>
                  <input
                    required
                    type="time"
                    aria-invalid={Boolean(fieldErrors.endTime)}
                    value={endTime}
                    onChange={(e) => {
                      setEndTime(e.target.value);
                      setFieldErrors((p) => ({ ...p, endTime: '' }));
                    }}
                    className="jammit-input w-full rounded-xl px-2.5 py-2"
                  />
                  {fieldErrors.endTime && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.endTime}</p>}
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Cover (₹)</label>
                  <input required type="number" min="0" value={coverCharge} onChange={(e) => setCoverCharge(e.target.value)} placeholder="500" className="jammit-input w-full rounded-xl px-2.5 py-2" />
                </div>
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Event & Café Description (optional)</label>
                <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Acoustic vibe, seating notes, open mic info..." className="jammit-input w-full rounded-xl px-3.5 py-2" />
              </div>
              <button type="submit" disabled={saving} className="w-full py-3 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] text-[#090807] font-bold cursor-pointer disabled:opacity-60">
                {saving ? 'Publishing…' : 'Publish Café & Live Gig'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
