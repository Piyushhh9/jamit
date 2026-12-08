import React, { useState, useEffect } from 'react';
import { X, Star, CheckCircle2, Award, BookOpen, Clock, Check, AlertCircle } from 'lucide-react';
import { tutorsApi } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import AvatarDisplay from './AvatarDisplay';
import RazorpayCheckoutModal from './RazorpayCheckoutModal';

export default function TutorDetailModal({ tutor, onClose, onBookingSuccess, onRequireAuth }) {
  const { user, isAuthenticated, refreshNotifications } = useAuth();
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSlotId, setSelectedSlotId] = useState(null);
  const [teachingFormat, setTeachingFormat] = useState('in_person');
  const [bookingDate, setBookingDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('16:00');
  const [endTime, setEndTime] = useState('17:00');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [checkoutBooking, setCheckoutBooking] = useState(null);

  useEffect(() => {
    if (!tutor?.id) return;
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await tutorsApi.getById(tutor.id);
        if (active && res.data?.tutor) {
          const t = res.data.tutor;
          setDetails(t);
          if (t.teachingFormat === 'online') setTeachingFormat('online');
          const open = t.availability?.find((a) => a.slotStatus === 'available');
          if (open) setSelectedSlotId(open.id);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [tutor?.id]);

  useEffect(() => {
    if (!tutor) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tutor, onClose]);

  if (!tutor) return null;
  const t = details || tutor;
  const openSlots = (t.availability || []).filter((a) => a.slotStatus === 'available');

  const handleBookSession = async () => {
    if (!isAuthenticated) {
      onRequireAuth?.();
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const payload = selectedSlotId
        ? { availabilityId: selectedSlotId, teachingFormat }
        : { bookingDate, startTime, endTime, teachingFormat };
      const res = await tutorsApi.book(t.id, payload);
      const bk = res.data?.booking;
      if (bk?.bookingStatus === 'pending_payment') {
        setCheckoutBooking(bk);
      } else {
        await refreshNotifications();
        onBookingSuccess?.({ title: `Lesson with ${t.name}` });
      }
    } catch (err) {
      setError(err.message || 'Could not book lesson');
    } finally {
      setSubmitting(false);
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
          <div className="py-12 text-center text-xs text-[#b5aba0]">Loading tutor schedule…</div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <AvatarDisplay photoUrl={t.avatar} avatarStyle={t.avatarStyle} name={t.name} size="lg" />
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="text-xl sm:text-2xl font-bold text-[#f6f2ec]">{t.name}</h2>
                  <CheckCircle2 className="w-4 h-4 text-[#dfa06e]" />
                </div>
                <p className="text-xs text-[#dfa06e] font-semibold mt-0.5">{t.instrument}</p>
                <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-[#b5aba0]">
                  <span className="flex items-center gap-1 text-white">
                    <Star className="w-3.5 h-3.5 fill-[#dfa06e] text-[#dfa06e]" />
                    <strong>{t.rating || 0}</strong> ({t.reviewCount || 0})
                  </span>
                  <span>•</span>
                  <span>{t.experienceYears} yrs experience</span>
                  <span>•</span>
                  <span>{t.location}</span>
                </div>
              </div>
            </div>

            {t.qualifications?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {t.qualifications.map((q) => (
                  <span key={q.id} className="text-xs font-medium bg-[#342419] border border-[#dfa06e]/30 px-3 py-1 rounded-full text-[#dfa06e] flex items-center gap-1">
                    <Award className="w-3 h-3" />
                    <span>{q.qualificationName}{q.institution ? ` (${q.institution})` : ''}</span>
                  </span>
                ))}
              </div>
            )}

            <div className="p-4 rounded-2xl bg-[#14110e] border border-white/5 text-xs space-y-2">
              <span className="text-[10px] uppercase font-bold text-[#787067] block">Teaching Bio & Policy</span>
              <p className="text-[#b5aba0] leading-relaxed">{t.bio}</p>
              <p className="text-[11px] text-[#dfa06e]">{t.bookingPolicy}</p>
            </div>

            {t.curriculum?.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#787067] mb-2 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-[#dfa06e]" />
                  <span>Curriculum Topics</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {t.curriculum.map((mod, idx) => (
                    <div key={idx} className="text-xs text-[#f6f2ec] bg-[#14110e] p-2.5 rounded-xl border border-white/5">
                      • {mod}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-2xl bg-red-950/30 border border-red-500/30 flex items-start gap-2 text-xs text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-[#787067] block">
                Select Available Slot
              </label>
              {openSlots.length > 0 ? (
                <div className="space-y-2 max-h-44 overflow-y-auto custom-scrollbar">
                  {openSlots.map((slot) => (
                    <button
                      key={slot.id}
                      onClick={() => setSelectedSlotId(slot.id)}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs text-left border flex items-center justify-between cursor-pointer ${
                        selectedSlotId === slot.id
                          ? 'bg-[#261f19] text-[#f6f2ec] border-[#dfa06e]'
                          : 'bg-[#14110e] text-[#b5aba0] border-white/5'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-[#dfa06e]" />
                        {slot.availableDate} • {slot.startTime} - {slot.endTime}
                      </span>
                      {selectedSlotId === slot.id && <Check className="w-3.5 h-3.5 text-[#dfa06e]" />}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  <input type="date" value={bookingDate} onChange={(e) => setBookingDate(e.target.value)} className="bg-[#14110e] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-[#f6f2ec]" />
                  <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="bg-[#14110e] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-[#f6f2ec]" />
                  <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="bg-[#14110e] border border-white/10 rounded-xl px-2.5 py-2 text-xs text-[#f6f2ec]" />
                </div>
              )}

              <div className="flex gap-2">
                {['in_person', 'online'].map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setTeachingFormat(fmt)}
                    className={`flex-1 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                      teachingFormat === fmt
                        ? 'bg-[#dfa06e] text-[#090807] border-[#dfa06e]'
                        : 'bg-[#14110e] text-[#b5aba0] border-white/10'
                    }`}
                  >
                    {fmt === 'in_person' ? 'In-Person (Pune)' : 'Live Online'}
                  </button>
                ))}
              </div>
            </div>

            {t.reviews?.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#787067]">Student Reviews</h4>
                {t.reviews.map((r) => (
                  <div key={r.id} className="p-3 rounded-2xl bg-[#14110e] border border-white/5 text-xs">
                    <div className="flex justify-between">
                      <span className="font-semibold text-[#f6f2ec]">{r.reviewerName}</span>
                      <span className="text-[#dfa06e]">★ {r.rating}</span>
                    </div>
                    <p className="text-[#b5aba0] mt-1">{r.reviewText}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-4 border-t border-white/10 flex items-center justify-between">
              <div>
                <span className="text-xs text-[#787067] block">Hourly Rate</span>
                <span className="text-2xl font-extrabold text-[#dfa06e]">₹{t.pricePerSession}</span>
              </div>
              <button
                onClick={handleBookSession}
                disabled={submitting}
                className="px-8 py-3.5 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] text-[#090807] font-bold text-sm cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Booking…' : 'Book & Pay via Razorpay'}
              </button>
            </div>
          </div>
        )}
      </div>

      {checkoutBooking && (
        <RazorpayCheckoutModal
          isOpen={Boolean(checkoutBooking)}
          purposeType="tutor_booking"
          purposeId={checkoutBooking.id}
          user={user}
          onClose={() => setCheckoutBooking(null)}
          onSuccess={async () => {
            setCheckoutBooking(null);
            await refreshNotifications();
            onBookingSuccess?.({ title: `Lesson with ${t.name}` });
          }}
        />
      )}
    </div>
  );
}
