import React, { useState, useEffect } from 'react';
import { Search, X, AlertCircle } from 'lucide-react';
import TutorCard from '../components/TutorCard';
import { tutorsApi } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';

export default function LearnView({ onSelectTutor, selectedCity, onRequireAuth }) {
  const { isAuthenticated, referenceData, refreshReferenceData } = useAuth();
  const [tutors, setTutors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedInstrumentId, setSelectedInstrumentId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [maxPrice, setMaxPrice] = useState(2500);
  const [selectedAreaId, setSelectedAreaId] = useState('');

  // Apply as Tutor modal
  const [showApply, setShowApply] = useState(false);
  const [bio, setBio] = useState('');
  const [experienceYears, setExperienceYears] = useState('5');
  const [hourlyRate, setHourlyRate] = useState('800');
  const [teachingFormat, setTeachingFormat] = useState('hybrid');
  const [instId, setInstId] = useState('');
  const [areaId, setAreaId] = useState('');
  const [curriculum, setCurriculum] = useState('Technique & Posture, Scales & Ear Training, Song Arrangement');
  const [qualName, setQualName] = useState('');
  const [slotDate, setSlotDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const instruments = referenceData?.instruments || [];
  const areas = referenceData?.areas || [];

  useEffect(() => {
    if (!instruments.length || !areas.length) {
      refreshReferenceData?.();
    }
  }, [instruments.length, areas.length, refreshReferenceData]);

  useEffect(() => {
    if (instruments.length && !instId) setInstId(String(instruments[0].id));
    if (areas.length && !areaId) setAreaId(String(areas[0].id));
  }, [instruments, areas, instId, areaId]);

  useEffect(() => {
    if (!showApply) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowApply(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showApply]);

  const loadTutors = async () => {
    setLoading(true);
    try {
      const res = await tutorsApi.list({
        search: searchQuery,
        instrumentId: selectedInstrumentId,
        maxPrice,
        areaId: selectedAreaId,
        city: selectedCity?.slug || 'pune',
      });
      setTutors(res.data?.items || []);
    } catch {
      setTutors([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTutors();
  }, [searchQuery, selectedInstrumentId, maxPrice, selectedAreaId, selectedCity?.slug]);

  const handleApplyTutor = async (e) => {
    e.preventDefault();
    setError(null);
    const nextErrors = {};
    const resolvedInstId = instId || (instruments[0]?.id ? String(instruments[0].id) : '');
    const resolvedAreaId = areaId || (areas[0]?.id ? String(areas[0].id) : '');

    if (!resolvedInstId) nextErrors.instId = 'Please select a primary instrument.';
    if (!resolvedAreaId) nextErrors.areaId = 'Please select a Pune area.';
    if (!bio.trim()) nextErrors.bio = 'Please write a short teaching bio & style.';
    if (experienceYears === '' || Number(experienceYears) < 1) nextErrors.experienceYears = 'Minimum 1 year required.';
    if (hourlyRate === '' || Number(hourlyRate) < 100) nextErrors.hourlyRate = 'Minimum ₹100/hr required.';
    if (!slotDate) nextErrors.slotDate = 'Select an availability date.';

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setError('Please complete all required tutor profile fields.');
      return;
    }

    setSaving(true);
    try {
      await tutorsApi.upsert({
        bio: bio.trim(),
        experienceYears: Number(experienceYears),
        hourlyRate: Number(hourlyRate),
        teachingFormat,
        citySlug: 'pune',
        areaId: Number(resolvedAreaId),
        specializations: [{ instrumentId: Number(resolvedInstId), skillLevelTaught: 'All Levels' }],
        qualifications: qualName.trim() ? [{ qualificationName: qualName.trim() }] : [],
        curriculum: curriculum.split(',').map((s) => s.trim()).filter(Boolean),
        availability: [
          { availableDate: slotDate, startTime: '16:00', endTime: '17:00' },
          { availableDate: slotDate, startTime: '18:00', endTime: '19:00' },
        ],
      });
      setShowApply(false);
      setFieldErrors({});
      await loadTutors();
    } catch (err) {
      setError(err.message || 'Could not publish tutor profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pt-28 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-left">
      <div className="mb-10">
        <span className="text-xs font-bold uppercase tracking-widest text-[#dfa06e] bg-[#dfa06e]/10 px-3 py-1 rounded-full border border-[#dfa06e]/20">
          Master Tutors & Mentorship • Pune
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-[#f6f2ec] tracking-tight mt-3">
          Learn from the Masters.
        </h1>
        <p className="text-sm sm:text-base text-[#b5aba0] mt-2 max-w-2xl">
          Book 1-on-1 music lessons in Pune or online with verified schedules and conflict-free booking.
        </p>
      </div>

      <div className="glass-card rounded-3xl p-5 mb-10 border border-white/10 shadow-xl space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 flex items-center gap-3 bg-[#14110e] border border-white/10 rounded-2xl px-4 py-2.5">
            <Search className="w-4 h-4 text-[#787067] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tutor, instrument, or bio..."
              className="w-full bg-transparent text-xs sm:text-sm text-[#f6f2ec] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter tutors by Pune area"
              value={selectedAreaId}
              onChange={(e) => setSelectedAreaId(e.target.value)}
              className="jammit-input w-full h-full rounded-2xl px-3 py-2.5 text-xs"
            >
              <option value="">All Pune Areas</option>
              {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>

          <div className="md:col-span-4 flex flex-col justify-center px-4 py-2 bg-[#14110e] border border-white/10 rounded-2xl">
            <div className="flex justify-between text-xs text-[#b5aba0] mb-1">
              <span>Max Hourly Rate</span>
              <span className="font-bold text-[#dfa06e]">₹{maxPrice}</span>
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
          <button
            onClick={() => setSelectedInstrumentId('')}
            className={`px-4 py-1.5 rounded-full text-xs cursor-pointer ${
              !selectedInstrumentId ? 'bg-[#dfa06e] text-[#090807] font-bold' : 'bg-[#14110e] text-[#b5aba0] border border-white/5'
            }`}
          >
            All Instruments
          </button>
          {instruments.slice(0, 10).map((inst) => (
            <button
              key={inst.id}
              onClick={() => setSelectedInstrumentId(String(inst.id))}
              className={`px-4 py-1.5 rounded-full text-xs whitespace-nowrap cursor-pointer ${
                selectedInstrumentId === String(inst.id)
                  ? 'bg-[#dfa06e] text-[#090807] font-bold'
                  : 'bg-[#14110e] text-[#b5aba0] border border-white/5'
              }`}
            >
              {inst.icon} {inst.name}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-[#787067]">Loading tutors…</div>
      ) : tutors.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tutors.map((tutor) => (
            <TutorCard
              key={tutor.id}
              tutor={{
                ...tutor,
                experience: `${tutor.experienceYears}+ years`,
                avatar: tutor.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=400&auto=format&fit=crop',
              }}
              onSelect={onSelectTutor}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-[#14110e] rounded-3xl border border-white/5 p-8">
          <p className="text-sm font-semibold text-[#f6f2ec]">No tutors match your criteria yet.</p>
        </div>
      )}

      <div className="mt-16 rounded-3xl glass-card p-6 sm:p-8 border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-[#f6f2ec]">Teach on JAMIT Pune</h3>
          <p className="text-xs text-[#b5aba0]">Create your verified tutor profile, publish available time slots, and accept student bookings.</p>
        </div>
        <button
          onClick={() => (isAuthenticated ? setShowApply(true) : onRequireAuth?.())}
          className="px-6 py-3 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] text-[#090807] font-bold text-xs cursor-pointer shrink-0"
        >
          Create / Update Tutor Profile
        </button>
      </div>

      {showApply && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tutor-setup-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowApply(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
        >
          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto glass-modal rounded-3xl p-6 border border-white/10 text-left">
            <button type="button" aria-label="Close modal" onClick={() => setShowApply(false)} className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 text-white flex items-center justify-center cursor-pointer">
              <X className="w-4 h-4" />
            </button>
            <h3 id="tutor-setup-title" className="text-xl font-bold text-[#f6f2ec] mb-4">Tutor Profile Setup (Pune)</h3>
            {error && (
              <div role="alert" className="mb-3 p-3 rounded-xl bg-red-950/30 border border-red-500/30 text-xs text-red-300 flex gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <form noValidate onSubmit={handleApplyTutor} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Primary Instrument *</label>
                  <select
                    aria-invalid={Boolean(fieldErrors.instId)}
                    value={instId || instruments[0]?.id || ''}
                    onChange={(e) => {
                      setInstId(e.target.value);
                      setFieldErrors((p) => ({ ...p, instId: '' }));
                    }}
                    className="jammit-input w-full rounded-xl px-3 py-2.5"
                  >
                    {instruments.length === 0 ? <option value="">Loading instruments...</option> : instruments.map((i) => <option key={i.id} value={i.id}>{i.icon} {i.name}</option>)}
                  </select>
                  {fieldErrors.instId && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.instId}</p>}
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Pune Area *</label>
                  <select
                    aria-invalid={Boolean(fieldErrors.areaId)}
                    value={areaId || areas[0]?.id || ''}
                    onChange={(e) => {
                      setAreaId(e.target.value);
                      setFieldErrors((p) => ({ ...p, areaId: '' }));
                    }}
                    className="jammit-input w-full rounded-xl px-3 py-2.5"
                  >
                    {areas.length === 0 ? <option value="">Loading Pune areas...</option> : areas.map((a) => <option key={a.id} value={a.id}>{a.name}, Pune</option>)}
                  </select>
                  {fieldErrors.areaId && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.areaId}</p>}
                </div>
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Teaching Bio & Style *</label>
                <textarea
                  required
                  rows={3}
                  aria-invalid={Boolean(fieldErrors.bio)}
                  value={bio}
                  onChange={(e) => {
                    setBio(e.target.value);
                    setFieldErrors((p) => ({ ...p, bio: '' }));
                  }}
                  placeholder="Describe your teaching philosophy, genres, and student experience..."
                  className="jammit-input w-full rounded-xl px-3.5 py-2.5"
                />
                {fieldErrors.bio && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.bio}</p>}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Years Exp *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    aria-invalid={Boolean(fieldErrors.experienceYears)}
                    value={experienceYears}
                    onChange={(e) => {
                      setExperienceYears(e.target.value);
                      setFieldErrors((p) => ({ ...p, experienceYears: '' }));
                    }}
                    placeholder="Years Exp"
                    className="jammit-input w-full rounded-xl px-3 py-2"
                  />
                  {fieldErrors.experienceYears && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.experienceYears}</p>}
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Rate (₹/hr) *</label>
                  <input
                    required
                    type="number"
                    min="100"
                    aria-invalid={Boolean(fieldErrors.hourlyRate)}
                    value={hourlyRate}
                    onChange={(e) => {
                      setHourlyRate(e.target.value);
                      setFieldErrors((p) => ({ ...p, hourlyRate: '' }));
                    }}
                    placeholder="Rate (₹/hr)"
                    className="jammit-input w-full rounded-xl px-3 py-2"
                  />
                  {fieldErrors.hourlyRate && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.hourlyRate}</p>}
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Format *</label>
                  <select value={teachingFormat} onChange={(e) => setTeachingFormat(e.target.value)} className="jammit-input w-full rounded-xl px-2 py-2">
                    <option value="hybrid">Hybrid</option>
                    <option value="in_person">In-Person</option>
                    <option value="online">Online</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Qualification / Certification (optional)</label>
                <input value={qualName} onChange={(e) => setQualName(e.target.value)} placeholder="Trinity Grade 8, Berklee Online, etc." className="jammit-input w-full rounded-xl px-3.5 py-2" />
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">Curriculum Topics (comma-separated)</label>
                <input value={curriculum} onChange={(e) => setCurriculum(e.target.value)} placeholder="Curriculum topics (comma-separated)" className="jammit-input w-full rounded-xl px-3.5 py-2" />
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#b5aba0] block mb-1">First Available Date *</label>
                <input
                  required
                  type="date"
                  aria-invalid={Boolean(fieldErrors.slotDate)}
                  value={slotDate}
                  onChange={(e) => {
                    setSlotDate(e.target.value);
                    setFieldErrors((p) => ({ ...p, slotDate: '' }));
                  }}
                  className="jammit-input w-full rounded-xl px-3.5 py-2"
                />
                {fieldErrors.slotDate && <p className="text-[11px] text-red-300 mt-1">{fieldErrors.slotDate}</p>}
              </div>
              <button type="submit" disabled={saving} className="w-full py-3 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] text-[#090807] font-bold cursor-pointer disabled:opacity-60">
                {saving ? 'Saving…' : 'Publish Tutor Profile'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
