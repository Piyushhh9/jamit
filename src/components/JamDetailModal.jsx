import React, { useState, useEffect } from 'react';
import { X, MapPin, Calendar, Users, CheckCircle2, Sparkles, AlertCircle, Check, Ban } from 'lucide-react';
import { jamsApi } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import AvatarDisplay from './AvatarDisplay';
import RazorpayCheckoutModal from './RazorpayCheckoutModal';

export default function JamDetailModal({ jam, onClose, onRsvpSuccess, onRequireAuth }) {
  const { user, isAuthenticated, refreshNotifications } = useAuth();
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedReqId, setSelectedReqId] = useState(null);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [showCheckout, setShowCheckout] = useState(false);

  const loadDetails = async () => {
    if (!jam?.id) return;
    setLoading(true);
    try {
      const res = await jamsApi.getById(jam.id);
      if (res.data?.jam) {
        setDetails(res.data.jam);
        const firstOpen = res.data.jam.lookingFor?.find((l) => l.status === 'needed');
        if (firstOpen) setSelectedReqId(firstOpen.id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, [jam?.id]);

  useEffect(() => {
    if (!jam) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [jam, onClose]);

  if (!jam) return null;
  const j = details || jam;
  const isHost = user && j.host?.id && Number(user.id) === Number(j.host.id);
  const amParticipant = user && j.participants?.some((p) => Number(p.userId) === Number(user.id));
  const myParticipantRec = user && j.participants?.find((p) => Number(p.userId) === Number(user.id));

  const handleApply = async () => {
    if (!isAuthenticated) {
      onRequireAuth?.();
      return;
    }
    if (!selectedReqId) {
      setError('Select an open instrument vacancy to apply.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await jamsApi.apply(j.id, { requiredInstrumentId: selectedReqId, message });
      setNotice('Application sent to host! You will be notified when reviewed.');
      await loadDetails();
      onRsvpSuccess?.({ jamTitle: j.title, instrument: 'Applied' });
    } catch (err) {
      setError(err.message || 'Could not submit application');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewApp = async (applicationId, decision) => {
    setError(null);
    try {
      await jamsApi.reviewApplication(j.id, applicationId, decision);
      setNotice(`Application ${decision}ed!`);
      await loadDetails();
      await refreshNotifications();
    } catch (err) {
      setError(err.message || 'Could not review application');
    }
  };

  const handleJamAction = async (action) => {
    setError(null);
    try {
      if (action === 'complete') await jamsApi.complete(j.id);
      else if (action === 'cancel') await jamsApi.cancel(j.id, 'Cancelled by host');
      await loadDetails();
      setNotice(`Jam ${action}d successfully.`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-black/80 backdrop-blur-md"
    >
      <div
        className="relative w-full max-w-2xl glass-modal rounded-3xl overflow-hidden border border-white/10 shadow-2xl p-6 sm:p-8 text-left my-8 max-h-[88vh] overflow-y-auto custom-scrollbar"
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

        {loading ? (
          <div className="py-12 text-center text-xs text-[#b5aba0]">Loading jam session…</div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4 pr-8">
              <div className="flex items-center gap-3">
                <AvatarDisplay
                  photoUrl={j.host?.avatar}
                  avatarStyle={j.host?.avatarStyle || 'masculine'}
                  name={j.host?.name}
                  size="md"
                />
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-[#f6f2ec]">{j.host?.name}</span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#dfa06e]" />
                  </div>
                  <span className="text-xs text-[#787067]">@{j.host?.username} • {j.host?.role}</span>
                </div>
              </div>
              <span className="text-xs font-semibold text-[#dfa06e] bg-[#dfa06e]/10 border border-[#dfa06e]/20 px-3 py-1 rounded-full">
                {j.genre}
              </span>
            </div>

            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#f6f2ec]">{j.title}</h2>
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#b5aba0] mt-2">
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#dfa06e]" />
                  {j.scheduledDate} • {j.startTime} ({j.durationMinutes} mins)
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#dfa06e]" />
                  {j.venue}, {j.location}
                </span>
                <span className="flex items-center gap-1.5 text-[#dfa06e]">
                  <Users className="w-3.5 h-3.5" />
                  {j.currentSlots}/{j.maxSlots} Filled • Status: {j.jamStatus}
                </span>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-2xl bg-red-950/30 border border-red-500/30 flex items-start gap-2 text-xs text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {notice && (
              <div className="p-3 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 text-xs text-emerald-300">
                {notice}
              </div>
            )}

            <div className="p-4 rounded-2xl bg-[#14110e] border border-white/5 space-y-2 text-xs">
              <div className="flex justify-between text-[11px] uppercase font-bold tracking-wider text-[#dfa06e]">
                <span>{j.jamType} • {j.skillLevel}</span>
                {j.contributionEnabled && <span>Contribution: ₹{j.expectedContribution}</span>}
              </div>
              <p className="text-[#b5aba0] leading-relaxed">{j.description}</p>
              {j.additionalRequirements && (
                <p className="text-[11px] text-[#787067]">Requirements: {j.additionalRequirements}</p>
              )}
            </div>

            {/* Instrument Vacancies */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#787067] block mb-2">
                Instrument Vacancies
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {j.lookingFor?.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => item.status === 'needed' && setSelectedReqId(item.id)}
                    disabled={item.status !== 'needed' || isHost}
                    className={`p-3 rounded-2xl text-xs font-semibold flex flex-col items-center gap-1 border transition-all ${
                      selectedReqId === item.id
                        ? 'bg-[#dfa06e] text-[#090807] border-[#dfa06e]'
                        : item.status === 'needed'
                        ? 'bg-[#14110e] text-[#f6f2ec] border-white/10 hover:border-[#dfa06e]/50 cursor-pointer'
                        : 'bg-white/5 text-[#787067] border-transparent opacity-50'
                    }`}
                  >
                    <span className="text-lg">{item.icon}</span>
                    <span>{item.instrument}</span>
                    <span className="text-[10px]">
                      {item.acceptedCount}/{item.requiredCount} Filled
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Confirmed Participants */}
            {j.participants?.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#787067] mb-2">
                  Confirmed Lineup ({j.participants.length})
                </h4>
                <div className="space-y-2">
                  {j.participants.map((p) => (
                    <div key={p.id} className="flex items-center justify-between p-2.5 rounded-2xl bg-[#14110e] border border-white/5 text-xs">
                      <div className="flex items-center gap-2.5">
                        <AvatarDisplay photoUrl={p.avatar} avatarStyle={p.avatarStyle} name={p.fullName} size="xs" />
                        <div>
                          <span className="font-semibold text-[#f6f2ec]">{p.fullName}</span>
                          <span className="text-[#787067] ml-2">@{p.username}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[#dfa06e] font-medium">{p.instrumentName}</span>
                        {p.contributionStatus && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-[#b5aba0]">
                            {p.contributionStatus}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Applicant Action (Non-host) */}
            {!isHost && !amParticipant && j.jamStatus === 'published' && (
              <div className="space-y-3 pt-2 border-t border-white/10">
                <input
                  type="text"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={`Message to ${j.host?.name} (your gear, influences, etc.)`}
                  className="w-full bg-[#14110e] border border-white/10 rounded-2xl px-4 py-2.5 text-xs text-[#f6f2ec]"
                />
                <button
                  onClick={handleApply}
                  disabled={submitting}
                  className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] text-[#090807] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{submitting ? 'Submitting Request…' : 'Request to Join Jam'}</span>
                </button>
              </div>
            )}

            {/* Participant Contribution Checkout */}
            {amParticipant && j.contributionEnabled && myParticipantRec?.contributionStatus === 'pending' && (
              <button
                onClick={() => setShowCheckout(true)}
                className="w-full py-3 rounded-full bg-[#dfa06e] text-[#090807] font-bold text-xs cursor-pointer"
              >
                Pay Jam Contribution (₹{j.expectedContribution}) via Razorpay
              </button>
            )}

            {/* Host Management Panel */}
            {isHost && (
              <div className="space-y-4 pt-4 border-t border-white/10">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#dfa06e]">
                    Host Controls & Applications ({j.applications?.length || 0})
                  </h4>
                  <div className="flex gap-2">
                    {j.jamStatus !== 'completed' && j.jamStatus !== 'cancelled' && (
                      <>
                        <button
                          onClick={() => handleJamAction('complete')}
                          className="px-3 py-1.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold cursor-pointer"
                        >
                          Mark Completed
                        </button>
                        <button
                          onClick={() => handleJamAction('cancel')}
                          className="px-3 py-1.5 rounded-full bg-red-500/20 text-red-300 text-xs font-semibold cursor-pointer"
                        >
                          Cancel Jam
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {j.applications?.length > 0 ? (
                  <div className="space-y-2.5">
                    {j.applications.map((app) => (
                      <div key={app.id} className="p-3.5 rounded-2xl bg-[#14110e] border border-white/10 space-y-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <AvatarDisplay
                              photoUrl={app.applicantAvatar}
                              avatarStyle={app.applicantAvatarStyle}
                              name={app.applicantName}
                              size="sm"
                            />
                            <div>
                              <div className="font-bold text-[#f6f2ec]">
                                {app.applicantName} <span className="text-[#787067]">@{app.applicantUsername}</span>
                              </div>
                              <div className="text-[11px] text-[#b5aba0]">
                                Applying for <strong className="text-[#dfa06e]">{app.instrumentName}</strong> • {app.applicantSkillLevel} • ★ {app.applicantRating}
                              </div>
                            </div>
                          </div>

                          {app.status === 'pending' ? (
                            <div className="flex gap-1.5">
                              <button
                                onClick={() => handleReviewApp(app.id, 'accept')}
                                className="px-3 py-1.5 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3 h-3" /> Accept
                              </button>
                              <button
                                onClick={() => handleReviewApp(app.id, 'reject')}
                                className="px-3 py-1.5 rounded-full bg-red-500/20 hover:bg-red-500/30 text-red-300 font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <Ban className="w-3 h-3" /> Reject
                              </button>
                            </div>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-white/5 text-[#b5aba0] uppercase text-[10px]">
                              {app.status}
                            </span>
                          )}
                        </div>
                        {app.message && <p className="text-[#b5aba0] italic">“{app.message}”</p>}
                        {app.applicantSpecializations?.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {app.applicantSpecializations.map((sp, i) => (
                              <span key={i} className="text-[10px] px-2 py-0.5 rounded-lg bg-[#1b1612] text-[#b5aba0]">
                                {sp.instrumentName}: {sp.experienceYears} yrs ({sp.skillLevel})
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#787067]">No applications received yet.</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {showCheckout && (
        <RazorpayCheckoutModal
          isOpen={showCheckout}
          purposeType="jam_contribution"
          purposeId={j.id}
          user={user}
          onClose={() => setShowCheckout(false)}
          onSuccess={async () => {
            setShowCheckout(false);
            await loadDetails();
            await refreshNotifications();
          }}
        />
      )}
    </div>
  );
}
