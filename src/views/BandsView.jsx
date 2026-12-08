import React, { useState, useEffect } from 'react';
import { Search, PlusCircle, X, AlertCircle } from 'lucide-react';
import BandCard from '../components/BandCard';
import { bandsApi } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';

export default function BandsView({ onSelectBand, onPlaySample, selectedCity, onRequireAuth }) {
  const { isAuthenticated, referenceData, refreshReferenceData } = useAuth();
  const [bands, setBands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [genreId, setGenreId] = useState('');
  const [areaId, setAreaId] = useState('');

  // Create Band modal
  const [showCreate, setShowCreate] = useState(false);
  const [bandName, setBandName] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [newGenreId, setNewGenreId] = useState('');
  const [newAreaId, setNewAreaId] = useState('');
  const [pricePerEvent, setPricePerEvent] = useState('12000');
  const [contactEmailPrivate, setContactEmailPrivate] = useState('');
  const [contactPhonePrivate, setContactPhonePrivate] = useState('');
  const [membersText, setMembersText] = useState('Lead Vocals, Guitarist, Bassist, Drummer');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const genres = referenceData?.genres || [];
  const areas = referenceData?.areas || [];

  useEffect(() => {
    if (!genres.length || !areas.length) {
      refreshReferenceData?.();
    }
  }, [genres.length, areas.length, refreshReferenceData]);

  useEffect(() => {
    if (genres.length && !newGenreId) setNewGenreId(String(genres[0].id));
    if (areas.length && !newAreaId) setNewAreaId(String(areas[0].id));
  }, [genres, areas, newGenreId, newAreaId]);

  useEffect(() => {
    if (!showCreate) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowCreate(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showCreate]);

  const loadBands = async () => {
    setLoading(true);
    try {
      const res = await bandsApi.list({
        search: searchQuery,
        genreId,
        areaId,
        city: selectedCity?.slug || 'pune',
      });
      setBands(res.data?.items || []);
    } catch {
      setBands([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBands();
  }, [searchQuery, genreId, areaId, selectedCity?.slug]);

  const handleCreateBand = async (e) => {
    e.preventDefault();
    setError(null);
    const nextErrors = {};
    const resolvedGenreId = newGenreId || (genres[0]?.id ? String(genres[0].id) : '');
    const resolvedAreaId = newAreaId || (areas[0]?.id ? String(areas[0].id) : '');

    if (!bandName.trim()) nextErrors.bandName = 'Band name is required.';
    if (!description.trim()) nextErrors.description = 'Band description is required.';
    if (!resolvedGenreId) nextErrors.newGenreId = 'Select a primary genre.';
    if (!resolvedAreaId) nextErrors.newAreaId = 'Select a Pune area.';
    if (!contactEmailPrivate.trim() || !contactEmailPrivate.includes('@')) {
      nextErrors.contactEmailPrivate = 'Valid private contact email is required.';
    }
    if (!contactPhonePrivate.trim() || contactPhonePrivate.replace(/\D/g, '').length < 10) {
      nextErrors.contactPhonePrivate = 'Enter a valid 10-digit private contact phone.';
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setError('Please complete all highlighted fields.');
      return;
    }

    setSaving(true);
    try {
      await bandsApi.create({
        bandName: bandName.trim(),
        tagline: tagline.trim(),
        description: description.trim(),
        genreId: Number(resolvedGenreId),
        citySlug: 'pune',
        areaId: Number(resolvedAreaId),
        pricePerEvent: Number(pricePerEvent || 0),
        contactEmailPrivate: contactEmailPrivate.trim(),
        contactPhonePrivate: contactPhonePrivate.trim(),
        members: membersText
          .split(',')
          .map((m) => m.trim())
          .filter(Boolean)
          .map((name) => ({ memberName: name, memberRole: 'Band Member' })),
      });
      setShowCreate(false);
      setBandName('');
      setTagline('');
      setDescription('');
      setFieldErrors({});
      await loadBands();
    } catch (err) {
      setError(err.message || 'Could not create band');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pt-28 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-left">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#dfa06e] bg-[#dfa06e]/10 px-3 py-1 rounded-full border border-[#dfa06e]/20">
            Live Bands • Pune
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#f6f2ec] tracking-tight mt-3">
            Discover & Contact Bands.
          </h1>
          <p className="text-sm sm:text-base text-[#b5aba0] mt-2 max-w-2xl">
            Band contact details remain private until the band approves your request.
          </p>
        </div>

        <button
          onClick={() => (isAuthenticated ? setShowCreate(true) : onRequireAuth?.())}
          className="self-start md:self-auto flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] text-[#090807] font-bold text-xs cursor-pointer shadow-lg"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Register Your Band</span>
        </button>
      </div>

      <div className="glass-card rounded-3xl p-5 mb-10 border border-white/10 shadow-xl grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6 flex items-center gap-3 bg-[#14110e] border border-white/10 rounded-2xl px-4 py-2.5">
          <Search className="w-4 h-4 text-[#787067] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search band name, style, or bio..."
            className="w-full bg-transparent text-xs sm:text-sm text-[#f6f2ec] focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter bands by genre"
          value={genreId}
          onChange={(e) => setGenreId(e.target.value)}
          className="jammit-input md:col-span-3 rounded-2xl px-3 py-2.5 text-xs"
        >
          <option value="">All Genres</option>
          {genres.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        <select
          aria-label="Filter bands by Pune area"
          value={areaId}
          onChange={(e) => setAreaId(e.target.value)}
          className="jammit-input md:col-span-3 rounded-2xl px-3 py-2.5 text-xs"
        >
          <option value="">All Pune Areas</option>
          {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-[#787067]">Loading bands…</div>
      ) : bands.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {bands.map((band) => (
            <BandCard
              key={band.id}
              band={{ ...band, image: band.image || 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?q=80&w=1200&auto=format&fit=crop' }}
              onSelect={onSelectBand}
              onPlaySample={onPlaySample}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-[#14110e] rounded-3xl border border-white/5 p-8">
          <p className="text-sm font-semibold text-[#f6f2ec]">No bands registered in Pune yet.</p>
        </div>
      )}

      {showCreate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="register-band-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCreate(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
        >
          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto glass-modal rounded-3xl p-6 border border-white/10 text-left">
            <button type="button" aria-label="Close modal" onClick={() => setShowCreate(false)} className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 text-white flex items-center justify-center cursor-pointer">
              <X className="w-4 h-4" />
            </button>
            <h3 id="register-band-title" className="text-xl font-bold text-[#f6f2ec] mb-4">Register Band (Pune)</h3>
            {error && (
              <div role="alert" className="mb-3 p-3 rounded-xl bg-red-950/30 border border-red-500/30 text-xs text-red-300 flex gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <form noValidate onSubmit={handleCreateBand} className="space-y-3 text-xs">
              <div>
                <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Band Name *</label>
                <input
                  required
                  aria-invalid={Boolean(fieldErrors.bandName)}
                  value={bandName}
                  onChange={(e) => {
                    setBandName(e.target.value);
                    setFieldErrors((p) => ({ ...p, bandName: '' }));
                  }}
                  placeholder="e.g. Deccan Funk Collective"
                  className="jammit-input w-full rounded-xl px-3.5 py-2.5"
                />
                {fieldErrors.bandName && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.bandName}</p>}
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Short Tagline</label>
                <input value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="High-energy Pune funk & fusion outfit" className="jammit-input w-full rounded-xl px-3.5 py-2.5" />
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Band Description & Performance Experience *</label>
                <textarea
                  required
                  rows={3}
                  aria-invalid={Boolean(fieldErrors.description)}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setFieldErrors((p) => ({ ...p, description: '' }));
                  }}
                  placeholder="Share live experience, notable gigs, and sound..."
                  className="jammit-input w-full rounded-xl px-3.5 py-2.5"
                />
                {fieldErrors.description && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.description}</p>}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Primary Genre *</label>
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
                <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Indicative Fee per Event (₹)</label>
                <input type="number" min="0" value={pricePerEvent} onChange={(e) => setPricePerEvent(e.target.value)} placeholder="12000" className="jammit-input w-full rounded-xl px-3.5 py-2.5" />
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Band Members (comma-separated)</label>
                <input value={membersText} onChange={(e) => setMembersText(e.target.value)} placeholder="Lead Vocals, Guitarist, Bassist, Drummer" className="jammit-input w-full rounded-xl px-3.5 py-2.5" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Private Contact Email *</label>
                  <input
                    required
                    type="email"
                    aria-invalid={Boolean(fieldErrors.contactEmailPrivate)}
                    value={contactEmailPrivate}
                    onChange={(e) => {
                      setContactEmailPrivate(e.target.value);
                      setFieldErrors((p) => ({ ...p, contactEmailPrivate: '' }));
                    }}
                    placeholder="manager@band.com"
                    className="jammit-input w-full rounded-xl px-3 py-2.5"
                  />
                  {fieldErrors.contactEmailPrivate && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.contactEmailPrivate}</p>}
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Private Contact Phone *</label>
                  <input
                    required
                    aria-invalid={Boolean(fieldErrors.contactPhonePrivate)}
                    value={contactPhonePrivate}
                    onChange={(e) => {
                      setContactPhonePrivate(e.target.value);
                      setFieldErrors((p) => ({ ...p, contactPhonePrivate: '' }));
                    }}
                    placeholder="+91 98..."
                    className="jammit-input w-full rounded-xl px-3 py-2.5"
                  />
                  {fieldErrors.contactPhonePrivate && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.contactPhonePrivate}</p>}
                </div>
              </div>
              <button type="submit" disabled={saving} className="w-full py-3 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] text-[#090807] font-bold cursor-pointer disabled:opacity-60">
                {saving ? 'Publishing Band…' : 'Publish Band Profile'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
