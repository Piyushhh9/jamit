import React, { useState, useEffect, useRef } from 'react';
import {
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Upload,
  Sparkles,
  ArrowRight,
  MapPin,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { profileApi, uploadsApi } from '../services/apiClient';
import AvatarDisplay from '../components/AvatarDisplay';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function ProfileCompletionView({ onComplete, onNavigate, isSettingsMode = false }) {
  const { user, profile, referenceData, refreshReferenceData, refreshProfile, setUser } = useAuth();
  const instruments = referenceData?.instruments || [];
  const genres = referenceData?.genres || [];
  const cities = referenceData?.cities || [];
  const areas = referenceData?.areas || [];

  const hydratedProfileIdRef = useRef(null);

  // Personal Fields
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');
  const [citySlug, setCitySlug] = useState('pune');
  const [preferredAreaId, setPreferredAreaId] = useState('');

  // Musician Fields
  const [bio, setBio] = useState('');
  const [skillLevel, setSkillLevel] = useState('Intermediate');
  const [overallExperienceYears, setOverallExperienceYears] = useState('2');
  const [preferredLanguages, setPreferredLanguages] = useState('English, Hindi, Marathi');
  const [preferredCollaborationType, setPreferredCollaborationType] = useState('Weekend Jam Sessions & Band Collabs');
  const [preferredJamTimings, setPreferredJamTimings] = useState('Evenings (6 PM - 10 PM) & Weekends');
  const [expectedContributionMin, setExpectedContributionMin] = useState('0');
  const [expectedContributionMax, setExpectedContributionMax] = useState('500');
  const [profileVisibility, setProfileVisibility] = useState('public');
  const [avatarStyle, setAvatarStyle] = useState('masculine');
  const [profilePhotoUrl, setProfilePhotoUrl] = useState('');

  const [specializations, setSpecializations] = useState([]);
  const [selectedGenreIds, setSelectedGenreIds] = useState([]);
  const [availability, setAvailability] = useState([
    { weekday: 6, startTime: '17:00', endTime: '21:00', status: 'available' },
  ]);
  const [socialLinks, setSocialLinks] = useState([{ platform: 'YouTube', profileUrl: '' }]);
  const [portfolio, setPortfolio] = useState([]);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [savedNotice, setSavedNotice] = useState(null);

  // Ensure reference data (Pune areas, instruments, genres) is loaded
  useEffect(() => {
    if (!areas.length || !instruments.length || !genres.length) {
      refreshReferenceData?.();
    }
  }, [areas.length, instruments.length, genres.length, refreshReferenceData]);

  // Seed a default specialization once instruments load if none exist yet
  useEffect(() => {
    if (instruments.length > 0 && specializations.length === 0) {
      setSpecializations([
        { instrumentId: Number(instruments[0].id), experienceYears: 2, skillLevel: 'Intermediate', isPrimary: true },
      ]);
    }
  }, [instruments, specializations.length]);

  // Hydrate form from profile once loaded (without clobbering active edits unless profile user changes)
  useEffect(() => {
    if (!profile) return;
    if (hydratedProfileIdRef.current === profile.id && preferredAreaId) return;
    hydratedProfileIdRef.current = profile.id;

    setFullName(profile.fullName || user?.fullName || '');
    setDateOfBirth(profile.dateOfBirth ? String(profile.dateOfBirth).slice(0, 10) : '');
    setGender(profile.gender || '');
    setBio(profile.bio || '');
    setSkillLevel(profile.skillLevel || 'Intermediate');
    setOverallExperienceYears(String(profile.overallExperienceYears ?? 0));

    if (profile.preferredAreaId) {
      setPreferredAreaId(String(profile.preferredAreaId));
    } else if (profile.preferredArea && areas.length > 0) {
      const matched = areas.find((a) => a.name.toLowerCase() === String(profile.preferredArea).toLowerCase());
      if (matched) setPreferredAreaId(String(matched.id));
    }

    if (profile.preferredLanguages?.length) {
      setPreferredLanguages(profile.preferredLanguages.join(', '));
    }
    if (profile.preferredCollaborationType) setPreferredCollaborationType(profile.preferredCollaborationType);
    if (profile.preferredJamTimings) setPreferredJamTimings(profile.preferredJamTimings);
    if (profile.expectedContributionMin !== null && profile.expectedContributionMin !== undefined) {
      setExpectedContributionMin(String(profile.expectedContributionMin));
    }
    if (profile.expectedContributionMax !== null && profile.expectedContributionMax !== undefined) {
      setExpectedContributionMax(String(profile.expectedContributionMax));
    }
    setProfileVisibility(profile.profileVisibility || 'public');
    setAvatarStyle(profile.avatarStyle || 'masculine');
    setProfilePhotoUrl(profile.profilePhotoUrl || '');

    if (profile.specializations?.length) {
      setSpecializations(
        profile.specializations.map((s) => ({
          instrumentId: Number(s.instrumentId),
          experienceYears: s.experienceYears,
          skillLevel: s.skillLevel,
          isPrimary: s.isPrimary,
        }))
      );
    }
    if (profile.genres?.length) {
      setSelectedGenreIds(profile.genres.map((g) => Number(g.id)));
    }
    if (profile.availability?.length) {
      setAvailability(profile.availability);
    }
    if (profile.socialLinks?.length) {
      setSocialLinks(profile.socialLinks);
    }
    if (profile.portfolio?.length) {
      setPortfolio(profile.portfolio);
    }
  }, [profile, user?.fullName, areas, preferredAreaId]);

  const clearFieldError = (key) => {
    if (error) setError(null);
    if (fieldErrors[key]) setFieldErrors((prev) => ({ ...prev, [key]: null }));
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const res = await uploadsApi.uploadFile(file);
      if (res.data?.fileUrl) setProfilePhotoUrl(res.data.fileUrl);
    } catch (err) {
      setError(err.message || 'Photo upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handlePortfolioUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const res = await uploadsApi.uploadFile(file);
      if (res.data?.fileUrl) {
        const type = file.type.startsWith('video') ? 'video' : file.type.startsWith('audio') ? 'audio' : 'image';
        setPortfolio((prev) => [
          ...prev,
          { mediaType: type, mediaUrl: res.data.fileUrl, title: file.name, description: 'Uploaded performance sample' },
        ]);
      }
    } catch (err) {
      setError(err.message || 'Sample upload failed');
    } finally {
      setUploading(false);
    }
  };

  const toggleGenre = (gid) => {
    clearFieldError('genres');
    setSelectedGenreIds((prev) => (prev.includes(gid) ? prev.filter((id) => id !== gid) : [...prev, gid]));
  };

  const addSpecialization = () => {
    const unused = instruments.find((i) => !specializations.some((s) => Number(s.instrumentId) === Number(i.id)));
    if (!unused) {
      setError('All available instruments are already added.');
      return;
    }
    setSpecializations((prev) => [
      ...prev,
      { instrumentId: Number(unused.id), experienceYears: 1, skillLevel: 'Beginner', isPrimary: false },
    ]);
  };

  const handleSave = async (e, skipOptional = false) => {
    if (e) e.preventDefault();
    setError(null);
    setSavedNotice(null);
    const errs = {};

    if (!fullName.trim() || fullName.trim().length < 2) {
      errs.fullName = 'Full name must be at least 2 characters.';
    }
    if (!preferredAreaId) {
      errs.preferredAreaId = 'Please select your preferred area in Pune.';
    }
    if (specializations.length === 0) {
      errs.specializations = 'Please add at least one instrument specialization.';
    } else {
      const seenInst = new Set();
      for (const s of specializations) {
        if (!s.instrumentId) {
          errs.specializations = 'Select an instrument for every row.';
          break;
        }
        if (seenInst.has(Number(s.instrumentId))) {
          errs.specializations = 'Each instrument can only be listed once.';
          break;
        }
        seenInst.add(Number(s.instrumentId));
        if (Number(s.experienceYears) < 0 || Number(s.experienceYears) > 70) {
          errs.specializations = 'Experience years must be between 0 and 70.';
          break;
        }
      }
    }
    if (selectedGenreIds.length === 0) {
      errs.genres = 'Please select at least one music genre.';
    }
    if (!bio.trim() || bio.trim().length < 10) {
      errs.bio = 'Please write a short musician bio (at least 10 characters).';
    }
    if (
      expectedContributionMin !== '' &&
      expectedContributionMax !== '' &&
      Number(expectedContributionMin) > Number(expectedContributionMax)
    ) {
      errs.contribution = 'Minimum contribution cannot exceed maximum contribution.';
    }
    for (const slot of availability) {
      if (slot.startTime && slot.endTime && slot.endTime <= slot.startTime) {
        errs.availability = 'Availability end time must be after start time.';
        break;
      }
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setError(Object.values(errs)[0]);
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      const payload = {
        fullName: fullName.trim(),
        dateOfBirth: dateOfBirth || null,
        gender: gender || null,
        citySlug,
        preferredAreaId: Number(preferredAreaId),
        bio: bio.trim(),
        skillLevel,
        overallExperienceYears: Number(overallExperienceYears || 0),
        avatarStyle,
        profilePhotoUrl: profilePhotoUrl || null,
        profileVisibility,
        preferredLanguages: preferredLanguages
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        preferredCollaborationType,
        preferredJamTimings,
        expectedContributionMin: expectedContributionMin !== '' ? Number(expectedContributionMin) : null,
        expectedContributionMax: expectedContributionMax !== '' ? Number(expectedContributionMax) : null,
        specializations: specializations.map((s, idx) => ({
          instrumentId: Number(s.instrumentId),
          experienceYears: Number(s.experienceYears || 0),
          skillLevel: s.skillLevel || 'Intermediate',
          isPrimary: idx === 0 ? true : Boolean(s.isPrimary),
        })),
        genreIds: selectedGenreIds,
        availability,
        socialLinks: socialLinks.filter((l) => l.profileUrl && l.profileUrl.trim()),
        portfolio,
      };

      const res = await profileApi.updateMe(payload);
      if (res.data?.user) setUser(res.data.user);
      hydratedProfileIdRef.current = null;
      await refreshProfile();
      setSavedNotice(res.message || 'Musician profile saved!');

      if (!isSettingsMode && !skipOptional) {
        onComplete?.();
      }
    } catch (err) {
      setError(err.message || 'Failed to save musician profile');
    } finally {
      setSaving(false);
    }
  };

  const completionPct = profile?.completion?.percentage ?? 35;

  return (
    <div className={isSettingsMode ? 'space-y-6 text-left' : 'pt-28 pb-20 max-w-4xl mx-auto px-4 text-left'}>
      {!isSettingsMode && (
        <div className="mb-8 space-y-3">
          <span className="text-xs font-bold uppercase tracking-widest text-[#dfa06e] bg-[#dfa06e]/10 px-3 py-1 rounded-full border border-[#dfa06e]/20">
            Step 2 of 2 • Musician Identity
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-[#f6f2ec]">
            Complete Your Musician Profile
          </h1>
          <p className="text-xs sm:text-sm text-[#b5aba0]">
            Tell Pune musicians what you play, your experience per instrument, and your area in Pune. Optional fields can be completed later.
          </p>
        </div>
      )}

      {/* Completion Meter */}
      <div className="p-5 rounded-3xl glass-card border border-[#dfa06e]/25 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-[#f6f2ec]">Profile Completion</span>
          <span className="font-extrabold text-[#dfa06e]">{completionPct}%</span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-[#14110e] overflow-hidden border border-white/10">
          <div
            className="h-full bg-gradient-to-r from-[#c5935f] to-[#dfa06e] transition-all duration-500"
            style={{ width: `${completionPct}%` }}
          />
        </div>
        {profile?.completion?.missingRequired?.length > 0 && (
          <p className="text-[11px] text-[#b5aba0]">
            Required remaining:{' '}
            <strong className="text-[#dfa06e]">
              {profile.completion.missingRequired.map((m) => m.label).join(', ')}
            </strong>
          </p>
        )}
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-2xl bg-red-950/30 border border-red-500/40 flex items-start gap-2.5 text-xs text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {savedNotice && (
        <div className="p-3.5 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 flex items-center gap-2 text-xs text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      <form onSubmit={(e) => handleSave(e, false)} noValidate className="space-y-6">
        {/* Personal Identity, Photo & Avatar */}
        <div className="p-6 rounded-3xl glass-card border border-white/10 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#f6f2ec]">Personal Information &amp; Avatar</h2>
            <span className="text-[10px] uppercase font-bold text-[#dfa06e] bg-[#dfa06e]/10 px-2.5 py-1 rounded-full border border-[#dfa06e]/20">
              Personal Details
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-5">
            <AvatarDisplay
              photoUrl={profilePhotoUrl}
              avatarStyle={avatarStyle}
              name={fullName || user?.fullName || 'Musician'}
              size="xl"
            />
            <div className="flex-1 space-y-3 w-full">
              <div className="flex flex-wrap gap-2">
                {['masculine', 'feminine'].map((st) => (
                  <button
                    type="button"
                    key={st}
                    onClick={() => setAvatarStyle(st)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize border cursor-pointer ${
                      avatarStyle === st
                        ? 'bg-[#dfa06e] text-[#090807] border-[#dfa06e]'
                        : 'bg-[#14110e] text-[#b5aba0] border-white/10'
                    }`}
                  >
                    {st} Animated Avatar
                  </button>
                ))}
                <label className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/15 cursor-pointer flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-[#dfa06e]" />
                  <span>{uploading ? 'Uploading…' : 'Upload Photo'}</span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
                {profilePhotoUrl && (
                  <button
                    type="button"
                    onClick={() => setProfilePhotoUrl('')}
                    className="px-3 py-2 rounded-xl text-xs text-red-300 bg-red-950/20 border border-red-500/20 cursor-pointer"
                  >
                    Remove Photo
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="prof-fullname" className="text-[11px] text-[#b5aba0] block mb-1">
                    Full Name <span className="text-[#dfa06e]">*</span>
                  </label>
                  <input
                    id="prof-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      clearFieldError('fullName');
                    }}
                    aria-invalid={Boolean(fieldErrors.fullName)}
                    className="jammit-input !py-2 !text-xs"
                    required
                  />
                  {fieldErrors.fullName && <p className="text-[11px] text-red-400 mt-1">{fieldErrors.fullName}</p>}
                </div>

                <div>
                  <label htmlFor="prof-dob" className="text-[11px] text-[#b5aba0] block mb-1">
                    Date of Birth (Optional)
                  </label>
                  <input
                    id="prof-dob"
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="jammit-input !py-2 !text-xs"
                  />
                </div>

                <div>
                  <label htmlFor="prof-gender" className="text-[11px] text-[#b5aba0] block mb-1">
                    Gender (Voluntary)
                  </label>
                  <select
                    id="prof-gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="jammit-input !py-2 !text-xs cursor-pointer"
                  >
                    <option value="">Prefer not to specify</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="non_binary">Non-binary</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="prof-visibility" className="text-[11px] text-[#b5aba0] block mb-1">
                    Profile Visibility
                  </label>
                  <select
                    id="prof-visibility"
                    value={profileVisibility}
                    onChange={(e) => setProfileVisibility(e.target.value)}
                    className="jammit-input !py-2 !text-xs cursor-pointer"
                  >
                    <option value="public">Public (Visible to everyone)</option>
                    <option value="musicians_only">Verified Musicians Only</option>
                    <option value="private">Private</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* City & Pune Area Highlight Box */}
          <div className="p-4 rounded-2xl bg-[#14110e] border border-[#dfa06e]/25 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-city" className="text-xs font-medium text-[#b5aba0] block mb-1.5">
                Operational City <span className="text-[#dfa06e]">*</span>
              </label>
              <select
                id="prof-city"
                value={citySlug}
                onChange={(e) => setCitySlug(e.target.value)}
                className="jammit-input !py-2.5 !text-xs cursor-pointer"
              >
                {cities.map((c) => (
                  <option key={c.slug} value={c.slug} disabled={!c.isActive}>
                    {c.name} {c.isActive ? '(Live Now)' : '(Coming Soon)'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="prof-area" className="text-xs font-medium text-[#b5aba0] flex items-center gap-1.5 mb-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#dfa06e]" />
                <span>Preferred Area in Pune <span className="text-[#dfa06e]">*</span></span>
              </label>
              <select
                id="prof-area"
                value={preferredAreaId}
                onChange={(e) => {
                  setPreferredAreaId(e.target.value);
                  clearFieldError('preferredAreaId');
                }}
                aria-invalid={Boolean(fieldErrors.preferredAreaId)}
                className="jammit-input !py-2.5 !text-xs cursor-pointer"
                required
              >
                <option value="">Select Pune Area ({areas.length} areas available)…</option>
                {areas.map((a) => (
                  <option key={a.id} value={String(a.id)}>
                    {a.name}, Pune
                  </option>
                ))}
              </select>
              {fieldErrors.preferredAreaId && (
                <p className="text-[11px] text-red-400 mt-1">{fieldErrors.preferredAreaId}</p>
              )}
            </div>
          </div>
        </div>

        {/* Required Musician Details */}
        <div className="p-6 rounded-3xl glass-card border border-white/10 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#f6f2ec]">Musician Core Profile</h2>
            <span className="text-[10px] uppercase font-bold text-[#dfa06e] bg-[#dfa06e]/10 px-2.5 py-1 rounded-full border border-[#dfa06e]/20">
              Required Section
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-skill" className="text-xs font-medium text-[#b5aba0] block mb-1.5">
                Overall Skill Level <span className="text-[#dfa06e]">*</span>
              </label>
              <select
                id="prof-skill"
                value={skillLevel}
                onChange={(e) => setSkillLevel(e.target.value)}
                className="jammit-input !py-2.5 !text-xs cursor-pointer"
              >
                {['Beginner', 'Intermediate', 'Advanced', 'Professional'].map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="prof-exp" className="text-xs font-medium text-[#b5aba0] block mb-1.5">
                Overall Musical Experience (Years)
              </label>
              <input
                id="prof-exp"
                type="number"
                min="0"
                max="70"
                step="0.5"
                value={overallExperienceYears}
                onChange={(e) => setOverallExperienceYears(e.target.value)}
                className="jammit-input !py-2.5 !text-xs"
              />
            </div>
          </div>

          {/* Per-Instrument Experience */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-[#b5aba0]">
                Instrument Specializations &amp; Experience (Per Instrument) <span className="text-[#dfa06e]">*</span>
              </label>
              <button
                type="button"
                onClick={addSpecialization}
                className="text-xs font-semibold text-[#dfa06e] hover:text-[#e8b082] flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Instrument</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {specializations.map((spec, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-3 rounded-2xl bg-[#14110e] border border-white/8"
                >
                  <div className="sm:col-span-5">
                    <select
                      aria-label={`Instrument ${idx + 1}`}
                      value={String(spec.instrumentId)}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        clearFieldError('specializations');
                        setSpecializations((prev) => prev.map((x, i) => (i === idx ? { ...x, instrumentId: val } : x)));
                      }}
                      className="w-full bg-[#1b1612] border border-white/10 rounded-xl px-3 py-2 text-xs text-[#f6f2ec] cursor-pointer"
                    >
                      {instruments.map((inst) => (
                        <option key={inst.id} value={String(inst.id)}>
                          {inst.icon} {inst.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-3 flex items-center gap-1.5">
                    <input
                      aria-label={`Years of experience for instrument ${idx + 1}`}
                      type="number"
                      min="0"
                      max="70"
                      step="0.5"
                      value={spec.experienceYears}
                      onChange={(e) => {
                        const val = e.target.value;
                        clearFieldError('specializations');
                        setSpecializations((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, experienceYears: val } : x))
                        );
                      }}
                      className="w-full bg-[#1b1612] border border-white/10 rounded-xl px-3 py-2 text-xs text-[#f6f2ec]"
                    />
                    <span className="text-[11px] text-[#787067] shrink-0">yrs</span>
                  </div>

                  <div className="sm:col-span-3">
                    <select
                      aria-label={`Skill level for instrument ${idx + 1}`}
                      value={spec.skillLevel}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSpecializations((prev) => prev.map((x, i) => (i === idx ? { ...x, skillLevel: val } : x)));
                      }}
                      className="w-full bg-[#1b1612] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-[#f6f2ec] cursor-pointer"
                    >
                      {['Beginner', 'Intermediate', 'Advanced', 'Professional'].map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-1 flex justify-end">
                    {specializations.length > 1 && (
                      <button
                        type="button"
                        aria-label="Remove instrument"
                        onClick={() => setSpecializations((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-2 text-red-400 hover:bg-red-950/30 rounded-xl cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {fieldErrors.specializations && <p className="text-[11px] text-red-400">{fieldErrors.specializations}</p>}
          </div>

          {/* Genres */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-[#b5aba0] block">
              Music Genres <span className="text-[#dfa06e]">*</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {genres.map((g) => {
                const active = selectedGenreIds.includes(Number(g.id));
                return (
                  <button
                    type="button"
                    key={g.id}
                    onClick={() => toggleGenre(Number(g.id))}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer transition-all ${
                      active
                        ? 'bg-[#dfa06e] text-[#090807] border-[#dfa06e] font-bold'
                        : 'bg-[#14110e] text-[#b5aba0] border-white/10 hover:text-white'
                    }`}
                  >
                    {g.name}
                  </button>
                );
              })}
            </div>
            {fieldErrors.genres && <p className="text-[11px] text-red-400">{fieldErrors.genres}</p>}
          </div>

          {/* Short Bio */}
          <div>
            <label htmlFor="prof-bio" className="text-xs font-medium text-[#b5aba0] block mb-1.5">
              Short Musician Bio <span className="text-[#dfa06e]">*</span>
            </label>
            <textarea
              id="prof-bio"
              rows={3}
              value={bio}
              onChange={(e) => {
                setBio(e.target.value);
                clearFieldError('bio');
              }}
              aria-invalid={Boolean(fieldErrors.bio)}
              placeholder="Share your musical influences, gear, and what kind of sessions you enjoy..."
              className="jammit-input !text-xs"
              required
            />
            {fieldErrors.bio && <p className="text-[11px] text-red-400 mt-1">{fieldErrors.bio}</p>}
          </div>
        </div>

        {/* Optional Preferences, Availability & Portfolio */}
        <div className="p-6 rounded-3xl glass-card border border-white/10 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#f6f2ec]">Collaboration, Availability &amp; Samples</h2>
            <span className="text-[10px] uppercase font-bold text-[#787067] bg-white/5 px-2.5 py-1 rounded-full">
              Optional (Can Finish Later)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-[#b5aba0] block mb-1">Preferred Languages</label>
              <input
                type="text"
                value={preferredLanguages}
                onChange={(e) => setPreferredLanguages(e.target.value)}
                className="jammit-input !py-2.5 !text-xs"
              />
            </div>
            <div>
              <label className="text-xs text-[#b5aba0] block mb-1">Preferred Collaboration Type</label>
              <input
                type="text"
                value={preferredCollaborationType}
                onChange={(e) => setPreferredCollaborationType(e.target.value)}
                className="jammit-input !py-2.5 !text-xs"
              />
            </div>
            <div>
              <label className="text-xs text-[#b5aba0] block mb-1">Preferred Jam Timings</label>
              <input
                type="text"
                value={preferredJamTimings}
                onChange={(e) => setPreferredJamTimings(e.target.value)}
                className="jammit-input !py-2.5 !text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs text-[#b5aba0] block mb-1">Contrib Min (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={expectedContributionMin}
                  onChange={(e) => {
                    setExpectedContributionMin(e.target.value);
                    clearFieldError('contribution');
                  }}
                  className="jammit-input !py-2.5 !text-xs"
                />
              </div>
              <div>
                <label className="text-xs text-[#b5aba0] block mb-1">Contrib Max (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={expectedContributionMax}
                  onChange={(e) => {
                    setExpectedContributionMax(e.target.value);
                    clearFieldError('contribution');
                  }}
                  className="jammit-input !py-2.5 !text-xs"
                />
              </div>
            </div>
          </div>
          {fieldErrors.contribution && <p className="text-[11px] text-red-400">{fieldErrors.contribution}</p>}

          {/* Weekly Availability */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs text-[#b5aba0]">Weekly Jam Availability</label>
              <button
                type="button"
                onClick={() =>
                  setAvailability((prev) => [...prev, { weekday: 0, startTime: '16:00', endTime: '20:00', status: 'available' }])
                }
                className="text-xs text-[#dfa06e] hover:underline cursor-pointer"
              >
                + Add Slot
              </button>
            </div>
            {availability.map((slot, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <select
                  aria-label="Weekday"
                  value={slot.weekday}
                  onChange={(e) =>
                    setAvailability((prev) => prev.map((x, i) => (i === idx ? { ...x, weekday: Number(e.target.value) } : x)))
                  }
                  className="col-span-5 bg-[#14110e] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-[#f6f2ec] cursor-pointer"
                >
                  {WEEKDAYS.map((d, dIdx) => (
                    <option key={d} value={dIdx}>
                      {d}
                    </option>
                  ))}
                </select>
                <input
                  aria-label="Start time"
                  type="time"
                  value={slot.startTime}
                  onChange={(e) => {
                    clearFieldError('availability');
                    setAvailability((prev) => prev.map((x, i) => (i === idx ? { ...x, startTime: e.target.value } : x)));
                  }}
                  className="col-span-3 bg-[#14110e] border border-white/10 rounded-xl px-2 py-2 text-xs text-[#f6f2ec]"
                />
                <input
                  aria-label="End time"
                  type="time"
                  value={slot.endTime}
                  onChange={(e) => {
                    clearFieldError('availability');
                    setAvailability((prev) => prev.map((x, i) => (i === idx ? { ...x, endTime: e.target.value } : x)));
                  }}
                  className="col-span-3 bg-[#14110e] border border-white/10 rounded-xl px-2 py-2 text-xs text-[#f6f2ec]"
                />
                <button
                  type="button"
                  aria-label="Remove availability slot"
                  onClick={() => setAvailability((prev) => prev.filter((_, i) => i !== idx))}
                  className="col-span-1 text-red-400 flex justify-center cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            {fieldErrors.availability && <p className="text-[11px] text-red-400">{fieldErrors.availability}</p>}
          </div>

          {/* Social Links & Portfolio */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs text-[#b5aba0] block">Social / YouTube / Instagram Links</label>
              {socialLinks.map((link, idx) => (
                <div key={idx} className="flex gap-2">
                  <select
                    aria-label="Social platform"
                    value={link.platform}
                    onChange={(e) =>
                      setSocialLinks((prev) => prev.map((x, i) => (i === idx ? { ...x, platform: e.target.value } : x)))
                    }
                    className="bg-[#14110e] border border-white/10 rounded-xl px-2 py-2 text-xs text-[#f6f2ec] cursor-pointer"
                  >
                    <option value="YouTube">YouTube</option>
                    <option value="Instagram">Instagram</option>
                    <option value="Spotify">Spotify</option>
                    <option value="SoundCloud">SoundCloud</option>
                  </select>
                  <input
                    type="url"
                    value={link.profileUrl}
                    onChange={(e) =>
                      setSocialLinks((prev) => prev.map((x, i) => (i === idx ? { ...x, profileUrl: e.target.value } : x)))
                    }
                    placeholder="https://..."
                    className="flex-1 bg-[#14110e] border border-white/10 rounded-xl px-3 py-2 text-xs text-[#f6f2ec]"
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() => setSocialLinks((prev) => [...prev, { platform: 'Instagram', profileUrl: '' }])}
                className="text-[11px] text-[#dfa06e] hover:underline cursor-pointer"
              >
                + Add another link
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs text-[#b5aba0] block">Sample Performance Video / Audio</label>
              <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#14110e] border border-dashed border-[#dfa06e]/40 text-xs text-[#dfa06e] hover:bg-[#1b1612] cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>{uploading ? 'Uploading media…' : 'Upload Performance Sample'}</span>
                <input type="file" accept="video/*,audio/*,image/*" onChange={handlePortfolioUpload} className="hidden" />
              </label>
              {portfolio.map((p, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs bg-[#14110e] px-3 py-2 rounded-xl border border-white/10">
                  <span className="truncate text-[#f6f2ec]">{p.title}</span>
                  <button
                    type="button"
                    onClick={() => setPortfolio((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-red-400 ml-2 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {!isSettingsMode && (
            <button
              type="button"
              onClick={() => onNavigate?.('home')}
              className="px-5 py-3 rounded-full bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#b5aba0] cursor-pointer"
            >
              Skip Optional &amp; Go to Home
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="ml-auto px-8 py-3.5 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm shadow-xl shadow-[#dfa06e]/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>{saving ? 'Saving Profile…' : isSettingsMode ? 'Save Profile Settings' : 'Save & Enter Jammit'}</span>
            {!isSettingsMode && <ArrowRight className="w-4 h-4" />}
          </button>
        </div>
      </form>
    </div>
  );
}
