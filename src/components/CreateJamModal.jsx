import React, { useState, useEffect } from 'react';
import { X, Sparkles, Plus, Trash2, AlertCircle, MapPin } from 'lucide-react';
import { jamsApi, studiosApi } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import Checkbox from './ui/Checkbox';

export default function CreateJamModal({ isOpen, onClose, onCreateSuccess }) {
  const { referenceData, refreshReferenceData } = useAuth();
  const genres = referenceData?.genres || [];
  const instruments = referenceData?.instruments || [];
  const areas = referenceData?.areas || [];

  const [studios, setStudios] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [genreId, setGenreId] = useState('');
  const [jamType, setJamType] = useState('Open Jam');
  const [studioId, setStudioId] = useState('');
  const [customLocation, setCustomLocation] = useState('');
  const [areaId, setAreaId] = useState('');
  const [scheduledDate, setScheduledDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('19:00');
  const [durationMinutes, setDurationMinutes] = useState('120');
  const [contributionEnabled, setContributionEnabled] = useState(false);
  const [expectedContribution, setExpectedContribution] = useState('0');
  const [experiencePreference, setExperiencePreference] = useState('Intermediate');
  const [atmosphere, setAtmosphere] = useState('Creative • Collaborative');
  const [referenceTracksText, setReferenceTracksText] = useState('');
  const [additionalRequirements, setAdditionalRequirements] = useState('');
  const [requiredInstruments, setRequiredInstruments] = useState([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  // Load studios & reference data when modal opens
  useEffect(() => {
    if (!isOpen) return;
    if (!areas.length || !genres.length || !instruments.length) {
      refreshReferenceData?.();
    }
    studiosApi
      .list({ city: 'pune', limit: 30 })
      .then((res) => setStudios(res.data?.items || []))
      .catch(() => {});
  }, [isOpen, areas.length, genres.length, instruments.length, refreshReferenceData]);

  // Initialize default genreId, areaId, and instrument rows cleanly once reference data exists
  useEffect(() => {
    if (!isOpen) return;
    if (genres.length && !genreId) setGenreId(String(genres[0].id));
    if (areas.length && !areaId) setAreaId(String(areas[0].id));
    if (instruments.length && requiredInstruments.length === 0) {
      const vocals = instruments.find((i) => i.name.toLowerCase().includes('vocal')) || instruments[0];
      const drums = instruments.find((i) => i.name.toLowerCase().includes('drum')) || instruments[1] || instruments[0];
      setRequiredInstruments([
        { instrumentId: String(vocals.id), customInstrumentName: '', requiredCount: 1 },
        ...(drums.id !== vocals.id ? [{ instrumentId: String(drums.id), customInstrumentName: '', requiredCount: 1 }] : []),
      ]);
    }
  }, [isOpen, genres, areas, instruments, genreId, areaId, requiredInstruments.length]);

  // Escape key close
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const clearFieldError = (key) => {
    if (error) setError(null);
    if (fieldErrors[key]) setFieldErrors((prev) => ({ ...prev, [key]: null }));
  };

  const handleStudioChange = (newStudioId) => {
    setStudioId(newStudioId);
    clearFieldError('location');
    if (newStudioId) {
      const matched = studios.find((s) => String(s.id) === String(newStudioId));
      if (matched?.areaId) {
        setAreaId(String(matched.areaId));
        clearFieldError('areaId');
      }
    }
  };

  const addInstrumentRow = () => {
    const unused = instruments.find((inst) => !requiredInstruments.some((r) => String(r.instrumentId) === String(inst.id)));
    setRequiredInstruments((prev) => [
      ...prev,
      {
        instrumentId: unused ? String(unused.id) : '',
        customInstrumentName: '',
        requiredCount: 1,
      },
    ]);
    clearFieldError('instruments');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    const errs = {};

    if (!title.trim() || title.trim().length < 3) {
      errs.title = 'Jam title must be at least 3 characters.';
    }
    if (!description.trim() || description.trim().length < 10) {
      errs.description = 'Description must be at least 10 characters.';
    }
    if (!genreId) {
      errs.genreId = 'Please select a genre.';
    }
    if (!areaId) {
      errs.areaId = 'Please select a Pune area.';
    }
    if (!studioId && !customLocation.trim()) {
      errs.location = 'Select a Pune studio or enter a custom venue location in Pune.';
    }
    if (!scheduledDate || !startTime) {
      errs.schedule = 'Please select a valid date and start time.';
    }
    if (requiredInstruments.length === 0) {
      errs.instruments = 'Specify at least one required instrument.';
    } else {
      const seenInstIds = new Set();
      for (const row of requiredInstruments) {
        if (!row.instrumentId && !row.customInstrumentName.trim()) {
          errs.instruments = 'Select an instrument or enter a custom instrument name for every row.';
          break;
        }
        if (row.instrumentId) {
          if (seenInstIds.has(String(row.instrumentId))) {
            errs.instruments = 'Duplicate instrument selected. Increase the needed count instead of adding twice.';
            break;
          }
          seenInstIds.add(String(row.instrumentId));
        }
        if (Number(row.requiredCount) < 1) {
          errs.instruments = 'Needed count must be at least 1.';
          break;
        }
      }
    }
    if (contributionEnabled && Number(expectedContribution) < 0) {
      errs.contribution = 'Expected contribution cannot be negative.';
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setError(Object.values(errs)[0]);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await jamsApi.create({
        title: title.trim(),
        description: description.trim(),
        genreId: Number(genreId),
        jamType,
        studioId: studioId ? Number(studioId) : null,
        customLocation: !studioId ? customLocation.trim() : null,
        citySlug: 'pune',
        areaId: Number(areaId),
        scheduledDate,
        startTime,
        durationMinutes: Number(durationMinutes),
        contributionEnabled,
        expectedContribution: contributionEnabled ? Number(expectedContribution || 0) : 0,
        experiencePreference,
        atmosphere: atmosphere.trim() || 'Creative • Collaborative',
        referenceTracks: referenceTracksText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        additionalRequirements: additionalRequirements.trim() || null,
        requiredInstruments: requiredInstruments.map((r) => ({
          instrumentId: r.instrumentId ? Number(r.instrumentId) : null,
          customInstrumentName: r.instrumentId ? null : r.customInstrumentName.trim(),
          requiredCount: Math.max(1, Number(r.requiredCount || 1)),
        })),
      });
      onCreateSuccess?.(res.data?.jam);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to publish jam session');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="host-jam-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-black/80 backdrop-blur-md"
    >
      <div
        className="relative w-full max-w-2xl glass-modal rounded-3xl overflow-hidden border border-white/10 shadow-2xl p-6 sm:p-8 text-left my-8 max-h-[90vh] overflow-y-auto custom-scrollbar"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Close modal"
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-[#261f19] border border-white/15 text-white flex items-center justify-center cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#dfa06e] block">
              Host a Jam Session (Pune)
            </span>
            <h2 id="host-jam-title" className="text-2xl font-bold text-[#f6f2ec] mt-1">
              Create &amp; Publish Jam
            </h2>
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-2xl bg-red-950/30 border border-red-500/40 flex items-start gap-2 text-xs text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="jam-title" className="text-xs font-medium text-[#b5aba0] block mb-1">
              Jam Title <span className="text-[#dfa06e]">*</span>
            </label>
            <input
              id="jam-title"
              type="text"
              required
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                clearFieldError('title');
              }}
              aria-invalid={Boolean(fieldErrors.title)}
              placeholder="e.g., Koregaon Park Indie Rock & Originals Jam"
              className="jammit-input"
            />
            {fieldErrors.title && <p className="text-[11px] text-red-400 mt-1">{fieldErrors.title}</p>}
          </div>

          <div>
            <label htmlFor="jam-desc" className="text-xs font-medium text-[#b5aba0] block mb-1">
              Description <span className="text-[#dfa06e]">*</span>
            </label>
            <textarea
              id="jam-desc"
              rows={2}
              required
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                clearFieldError('description');
              }}
              aria-invalid={Boolean(fieldErrors.description)}
              placeholder="Describe the setlist, vibe, and expectations..."
              className="jammit-input !text-xs"
            />
            {fieldErrors.description && <p className="text-[11px] text-red-400 mt-1">{fieldErrors.description}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="jam-genre" className="text-xs text-[#b5aba0] block mb-1">
                Genre <span className="text-[#dfa06e]">*</span>
              </label>
              <select
                id="jam-genre"
                value={genreId}
                onChange={(e) => {
                  setGenreId(e.target.value);
                  clearFieldError('genreId');
                }}
                aria-invalid={Boolean(fieldErrors.genreId)}
                className="jammit-input !py-2.5 !text-xs cursor-pointer"
              >
                <option value="">Select genre…</option>
                {genres.map((g) => (
                  <option key={g.id} value={String(g.id)}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="jam-type" className="text-xs text-[#b5aba0] block mb-1">Jam Type</label>
              <select
                id="jam-type"
                value={jamType}
                onChange={(e) => setJamType(e.target.value)}
                className="jammit-input !py-2.5 !text-xs cursor-pointer"
              >
                <option value="Open Jam">Open Jam</option>
                <option value="Band Rehearsal">Band Rehearsal</option>
                <option value="Songwriting Circle">Songwriting Circle</option>
                <option value="Acoustic Unplugged">Acoustic Unplugged</option>
              </select>
            </div>
            <div>
              <label htmlFor="jam-exp" className="text-xs text-[#b5aba0] block mb-1">Experience Preference</label>
              <select
                id="jam-exp"
                value={experiencePreference}
                onChange={(e) => setExperiencePreference(e.target.value)}
                className="jammit-input !py-2.5 !text-xs cursor-pointer"
              >
                <option value="All Skill Levels">All Skill Levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
                <option value="Professional">Professional</option>
              </select>
            </div>
          </div>

          {/* Studio & Pune Area */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-[#14110e] border border-[#dfa06e]/20">
            <div>
              <label htmlFor="jam-studio" className="text-xs text-[#b5aba0] block mb-1">
                Studio Selection (Pune)
              </label>
              <select
                id="jam-studio"
                value={studioId}
                onChange={(e) => handleStudioChange(e.target.value)}
                className="jammit-input !py-2.5 !text-xs cursor-pointer"
              >
                <option value="">Custom Location in Pune</option>
                {studios.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.name} ({s.areaName || 'Pune'}) — ₹{s.pricePerHour}/hr
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="jam-area" className="text-xs text-[#b5aba0] flex items-center gap-1 mb-1">
                <MapPin className="w-3.5 h-3.5 text-[#dfa06e]" />
                <span>Pune Area <span className="text-[#dfa06e]">*</span></span>
              </label>
              <select
                id="jam-area"
                value={areaId}
                onChange={(e) => {
                  setAreaId(e.target.value);
                  clearFieldError('areaId');
                }}
                aria-invalid={Boolean(fieldErrors.areaId)}
                className="jammit-input !py-2.5 !text-xs cursor-pointer"
              >
                <option value="">Select Pune Area ({areas.length})…</option>
                {areas.map((a) => (
                  <option key={a.id} value={String(a.id)}>
                    {a.name}, Pune
                  </option>
                ))}
              </select>
              {fieldErrors.areaId && <p className="text-[11px] text-red-400 mt-1">{fieldErrors.areaId}</p>}
            </div>

            {!studioId && (
              <div className="sm:col-span-2">
                <label htmlFor="jam-custom-loc" className="text-xs text-[#b5aba0] block mb-1">
                  Venue / Location Details in Pune <span className="text-[#dfa06e]">*</span>
                </label>
                <input
                  id="jam-custom-loc"
                  type="text"
                  value={customLocation}
                  onChange={(e) => {
                    setCustomLocation(e.target.value);
                    clearFieldError('location');
                  }}
                  aria-invalid={Boolean(fieldErrors.location)}
                  placeholder="e.g., Private Jam Room, Lane 6 Koregaon Park"
                  className="jammit-input !py-2 !text-xs"
                />
                {fieldErrors.location && <p className="text-[11px] text-red-400 mt-1">{fieldErrors.location}</p>}
              </div>
            )}
          </div>

          {/* Date, Time, Duration */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="jam-date" className="text-xs text-[#b5aba0] block mb-1">
                Date <span className="text-[#dfa06e]">*</span>
              </label>
              <input
                id="jam-date"
                type="date"
                required
                value={scheduledDate}
                onChange={(e) => {
                  setScheduledDate(e.target.value);
                  clearFieldError('schedule');
                }}
                className="jammit-input !py-2 !text-xs"
              />
            </div>
            <div>
              <label htmlFor="jam-time" className="text-xs text-[#b5aba0] block mb-1">
                Start Time <span className="text-[#dfa06e]">*</span>
              </label>
              <input
                id="jam-time"
                type="time"
                required
                value={startTime}
                onChange={(e) => {
                  setStartTime(e.target.value);
                  clearFieldError('schedule');
                }}
                className="jammit-input !py-2 !text-xs"
              />
            </div>
            <div>
              <label htmlFor="jam-duration" className="text-xs text-[#b5aba0] block mb-1">Duration</label>
              <select
                id="jam-duration"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="jammit-input !py-2 !text-xs cursor-pointer"
              >
                <option value="60">60 mins</option>
                <option value="90">90 mins</option>
                <option value="120">120 mins</option>
                <option value="180">180 mins</option>
              </select>
            </div>
          </div>

          {/* Per-Instrument Counts */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#b5aba0]">
                Musicians Needed Per Instrument <span className="text-[#dfa06e]">*</span>
              </label>
              <button
                type="button"
                onClick={addInstrumentRow}
                className="text-xs text-[#dfa06e] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Instrument</span>
              </button>
            </div>

            <div className="space-y-2">
              {requiredInstruments.map((row, idx) => {
                const isCustom = row.instrumentId === '';
                return (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-2xl bg-[#14110e] border border-white/8"
                  >
                    <div className={isCustom ? 'sm:col-span-5' : 'sm:col-span-7'}>
                      <select
                        aria-label={`Required instrument ${idx + 1}`}
                        value={row.instrumentId}
                        onChange={(e) => {
                          const val = e.target.value;
                          clearFieldError('instruments');
                          setRequiredInstruments((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, instrumentId: val } : x))
                          );
                        }}
                        className="w-full bg-[#1b1612] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-[#f6f2ec] cursor-pointer"
                      >
                        {instruments.map((inst) => (
                          <option key={inst.id} value={String(inst.id)}>
                            {inst.icon} {inst.name}
                          </option>
                        ))}
                        <option value="">Custom Instrument…</option>
                      </select>
                    </div>

                    {isCustom && (
                      <div className="sm:col-span-3">
                        <input
                          type="text"
                          placeholder="Custom name *"
                          value={row.customInstrumentName}
                          onChange={(e) => {
                            clearFieldError('instruments');
                            setRequiredInstruments((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, customInstrumentName: e.target.value } : x))
                            );
                          }}
                          className="w-full bg-[#1b1612] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-[#f6f2ec]"
                        />
                      </div>
                    )}

                    <div className={`${isCustom ? 'sm:col-span-3' : 'sm:col-span-4'} flex items-center gap-1.5`}>
                      <input
                        aria-label={`Needed count for instrument ${idx + 1}`}
                        type="number"
                        min="1"
                        max="10"
                        value={row.requiredCount}
                        onChange={(e) => {
                          clearFieldError('instruments');
                          setRequiredInstruments((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, requiredCount: e.target.value } : x))
                          );
                        }}
                        className="w-full bg-[#1b1612] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-[#f6f2ec]"
                      />
                      <span className="text-[11px] text-[#787067] shrink-0">needed</span>
                    </div>

                    <div className="sm:col-span-1 flex justify-end">
                      {requiredInstruments.length > 1 && (
                        <button
                          type="button"
                          aria-label="Remove instrument row"
                          onClick={() => setRequiredInstruments((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 text-red-400 hover:bg-red-950/30 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            {fieldErrors.instruments && <p className="text-[11px] text-red-400">{fieldErrors.instruments}</p>}
          </div>

          {/* Contribution */}
          <div className="p-3.5 rounded-2xl bg-[#14110e] border border-white/8 space-y-3">
            <Checkbox
              id="jamContributionEnabled"
              checked={contributionEnabled}
              onChange={(checked) => {
                setContributionEnabled(checked);
                clearFieldError('contribution');
              }}
              label="Require participant studio split contribution"
            />
            {contributionEnabled && (
              <div>
                <label htmlFor="jam-contrib" className="text-[11px] text-[#b5aba0] block mb-1">
                  Expected Contribution per Participant (₹)
                </label>
                <input
                  id="jam-contrib"
                  type="number"
                  min="0"
                  value={expectedContribution}
                  onChange={(e) => {
                    setExpectedContribution(e.target.value);
                    clearFieldError('contribution');
                  }}
                  className="jammit-input !py-2 !text-xs"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="jam-refs" className="text-xs text-[#b5aba0] block mb-1">Reference Songs (Optional)</label>
              <input
                id="jam-refs"
                type="text"
                value={referenceTracksText}
                onChange={(e) => setReferenceTracksText(e.target.value)}
                placeholder="e.g., 505 - Arctic Monkeys, Kun Faya Kun"
                className="jammit-input !py-2 !text-xs"
              />
            </div>
            <div>
              <label htmlFor="jam-reqs" className="text-xs text-[#b5aba0] block mb-1">Additional Requirements (Optional)</label>
              <input
                id="jam-reqs"
                type="text"
                value={additionalRequirements}
                onChange={(e) => setAdditionalRequirements(e.target.value)}
                placeholder="e.g., Bring own drumsticks / guitar cables"
                className="jammit-input !py-2 !text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm shadow-xl shadow-[#dfa06e]/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>{submitting ? 'Publishing Jam…' : 'Publish Jam Listing'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
