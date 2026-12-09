import React, { useState, useEffect } from 'react';
import { X, Star, MapPin, Volume2, Check, Clock, Sparkles, Music, AlertCircle, CheckCircle2 } from 'lucide-react';
import { studiosApi } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import RazorpayCheckoutModal from './RazorpayCheckoutModal';

export default function StudioDetailModal({ studio, onClose, onPlaySample, onBookingSuccess, onViewBookings, onRequireAuth }) {
  const { user, isAuthenticated, refreshNotifications } = useAuth();
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState('');
  const [selectedSlotId, setSelectedSlotId] = useState(null);
  const [bookingDate, setBookingDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('17:00');
  const [endTime, setEndTime] = useState('19:00');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [pendingNote, setPendingNote] = useState(null);
  const [checkoutBooking, setCheckoutBooking] = useState(null);
  const [confirmedReceipt, setConfirmedReceipt] = useState(null);

  const reloadStudio = async () => {
    if (!studio?.id) return;
    const res = await studiosApi.getById(studio.id);
    if (res.data?.studio) {
      const s = res.data.studio;
      setDetails(s);
      setActiveImage(s.media?.[0]?.mediaUrl || studio.image || '');
      const openSlot = s.availability?.find((a) => a.slotStatus === 'available');
      setSelectedSlotId(openSlot ? openSlot.id : null);
    }
  };

  useEffect(() => {
    if (!studio?.id) return;
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await studiosApi.getById(studio.id);
        if (active && res.data?.studio) {
          const s = res.data.studio;
          setDetails(s);
          setActiveImage(s.media?.[0]?.mediaUrl || studio.image || '');
          const openSlot = s.availability?.find((a) => a.slotStatus === 'available');
          if (openSlot) setSelectedSlotId(openSlot.id);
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
  }, [studio]);

  useEffect(() => {
    if (!studio) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [studio, onClose]);

  if (!studio) return null;

  const s = details || studio;
  const openSlots = (s.availability || []).filter((a) => a.slotStatus === 'available');

  const handleBookNow = async () => {
    if (!isAuthenticated) {
      onRequireAuth?.();
      return;
    }
    setError(null);
    setPendingNote(null);

    if (!selectedSlotId) {
      if (!bookingDate || !startTime || !endTime) {
        setError('Please select a date, start time, and end time.');
        return;
      }
      if (endTime <= startTime) {
        setError('End time must be after start time.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = selectedSlotId
        ? { availabilityId: selectedSlotId }
        : { bookingDate, startTime, endTime };
      const res = await studiosApi.book(s.id, payload);
      const bk = res.data?.booking;
      if (bk?.bookingStatus === 'pending_payment') {
        setCheckoutBooking(bk);
      } else {
        setConfirmedReceipt(bk);
        await reloadStudio().catch(() => {});
        await refreshNotifications();
      }
    } catch (err) {
      setError(err.message || 'Could not reserve studio slot');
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
        className="relative w-full max-w-4xl glass-modal rounded-3xl overflow-hidden border border-white/10 shadow-2xl text-left my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Close modal"
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-[#261f19] border border-white/15 text-white flex items-center justify-center cursor-pointer shadow-lg"
        >
          <X className="w-5 h-5" />
        </button>

        {loading ? (
          <div className="p-12 text-center text-xs text-[#b5aba0]">Loading studio details & availability…</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 max-h-[85vh] overflow-y-auto custom-scrollbar">
            {/* Left Column */}
            <div className="md:col-span-7 p-6 sm:p-8 space-y-6 border-b md:border-b-0 md:border-r border-white/10">
              <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-[#14110e] border border-white/10">
                <img
                  src={activeImage || 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?q=80&w=1200&auto=format&fit=crop'}
                  alt={s.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold text-[#dfa06e] border border-[#dfa06e]/30">
                  {s.type}
                </div>
                {s.audioSampleTitle && onPlaySample && (
                  <button
                    onClick={() =>
                      onPlaySample({
                        title: s.audioSampleTitle,
                        artist: s.name,
                        type: 'Studio Acoustic Profile',
                      })
                    }
                    className="absolute bottom-3 right-3 flex items-center gap-2 bg-[#dfa06e] text-[#090807] px-3 py-1.5 rounded-full text-xs font-semibold shadow-lg cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Acoustic Test</span>
                  </button>
                )}
              </div>

              {s.media?.length > 1 && (
                <div className="flex gap-2">
                  {s.media.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setActiveImage(m.mediaUrl)}
                      className={`w-20 h-14 rounded-xl overflow-hidden border-2 cursor-pointer ${
                        activeImage === m.mediaUrl ? 'border-[#dfa06e]' : 'border-transparent opacity-60'
                      }`}
                    >
                      <img src={m.mediaUrl} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              <div className="p-4 rounded-2xl bg-[#14110e] border border-white/5 space-y-2 text-xs">
                <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-[#dfa06e]">
                  <Music className="w-4 h-4" />
                  <span>Studio Details & Rules</span>
                </div>
                <p className="text-[#b5aba0] leading-relaxed">{s.description || s.soundProfile || s.tagline}</p>
                <p className="text-[11px] text-[#787067]">
                  <strong className="text-[#f6f2ec]">Hours:</strong> {s.openingHours} • <strong className="text-[#f6f2ec]">Address:</strong> {s.address}
                </p>
                {s.contactDetails && (
                  <p className="text-[11px] text-[#787067]">
                    <strong className="text-[#f6f2ec]">Contact:</strong> {s.contactDetails}
                  </p>
                )}
                {s.bookingRules && (
                  <p className="text-[11px] text-[#dfa06e]">{s.bookingRules}</p>
                )}
              </div>

              {s.facilities?.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#787067] mb-3">
                    Equipment, Instruments & Facilities
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {s.facilities.map((f) => (
                      <div key={f.id} className="flex items-center gap-2 text-xs text-[#b5aba0]">
                        <Check className="w-3.5 h-3.5 text-[#dfa06e] shrink-0" />
                        <span>{f.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {s.reviews?.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#787067]">Verified Musician Reviews</h4>
                  {s.reviews.map((r) => (
                    <div key={r.id} className="p-3 rounded-2xl bg-[#14110e] border border-white/5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#f6f2ec]">{r.reviewerName}</span>
                        <span className="text-[#dfa06e] font-bold">★ {r.rating}</span>
                      </div>
                      <p className="text-[#b5aba0] mt-1">{r.reviewText}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Column: Booking */}
            <div className="md:col-span-5 p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div>
                <div className="flex items-center gap-1.5 text-xs text-[#b5aba0]">
                  <MapPin className="w-3.5 h-3.5 text-[#dfa06e]" />
                  <span>{s.location}</span>
                </div>
                <h2 className="text-2xl font-bold text-[#f6f2ec] mt-1">{s.name}</h2>
                <div className="flex items-center gap-2 mt-2">
                  <div className="flex items-center gap-1 bg-[#1b1612] px-2.5 py-0.5 rounded-full text-xs font-semibold text-[#f6f2ec] border border-white/10">
                    <Star className="w-3.5 h-3.5 fill-[#dfa06e] text-[#dfa06e]" />
                    <span>{s.rating || 0}</span>
                  </div>
                  <span className="text-xs text-[#787067]">({s.reviewCount || 0} verified reviews)</span>
                </div>

                {error && (
                  <div role="alert" className="mt-4 p-3 rounded-2xl bg-red-950/30 border border-red-500/30 flex items-start gap-2 text-xs text-red-300">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                {pendingNote && (
                  <div className="mt-4 p-3 rounded-2xl bg-[#dfa06e]/10 border border-[#dfa06e]/30 text-xs text-[#e8b082] space-y-2">
                    <p>{pendingNote}</p>
                    {onViewBookings && (
                      <button
                        type="button"
                        onClick={onViewBookings}
                        className="text-xs font-bold underline cursor-pointer"
                      >
                        Go to Profile → Bookings
                      </button>
                    )}
                  </div>
                )}

                {confirmedReceipt ? (
                  <div className="mt-5 p-5 rounded-2xl bg-emerald-950/30 border border-emerald-500/35 space-y-3 text-xs">
                    <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
                      <CheckCircle2 className="w-5 h-5 shrink-0" />
                      <span>Studio Booking Confirmed!</span>
                    </div>
                    <div className="space-y-1 text-[#d6cec4]">
                      <p><strong className="text-white">Booking ID:</strong> #{confirmedReceipt.id}</p>
                      <p><strong className="text-white">Date:</strong> {confirmedReceipt.bookingDate}</p>
                      <p><strong className="text-white">Slot:</strong> {confirmedReceipt.startTime} – {confirmedReceipt.endTime}</p>
                      <p><strong className="text-white">Amount:</strong> ₹{Number(confirmedReceipt.totalAmount || 0).toLocaleString('en-IN')}</p>
                    </div>
                    <div className="flex gap-2 pt-2">
                      {onViewBookings && (
                        <button
                          type="button"
                          onClick={onViewBookings}
                          className="flex-1 py-2.5 rounded-full bg-[#dfa06e] text-[#090807] font-bold cursor-pointer"
                        >
                          View My Bookings
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onBookingSuccess?.({ studioName: s.name })}
                        className="px-4 py-2.5 rounded-full bg-white/10 text-white font-semibold cursor-pointer"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                ) : openSlots.length > 0 ? (
                  <div className="mt-5 space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-[#787067] block">
                      Available Studio Slots
                    </label>
                    <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar">
                      {openSlots.map((slot) => (
                        <button
                          key={slot.id}
                          onClick={() => setSelectedSlotId(slot.id)}
                          className={`w-full py-2.5 px-3 rounded-xl text-xs text-left font-medium border flex items-center justify-between cursor-pointer ${
                            selectedSlotId === slot.id
                              ? 'bg-[#261f19] text-[#f6f2ec] border-[#dfa06e]'
                              : 'bg-[#14110e] text-[#b5aba0] border-white/5 hover:bg-white/5'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5 text-[#dfa06e]" />
                            <span>
                              {slot.availableDate} • {slot.startTime} - {slot.endTime}
                            </span>
                          </div>
                          {selectedSlotId === slot.id && <Check className="w-3.5 h-3.5 text-[#dfa06e]" />}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 space-y-3">
                    <label className="text-xs font-bold uppercase tracking-wider text-[#787067] block">
                      Request Custom Time Slot
                    </label>
                    <input
                      type="date"
                      value={bookingDate}
                      onChange={(e) => setBookingDate(e.target.value)}
                      className="jammit-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="jammit-input rounded-xl px-3 py-2 text-xs"
                      />
                      <input
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="jammit-input rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              {!confirmedReceipt && (
              <div className="pt-4 border-t border-white/10">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <span className="text-xs text-[#787067] block">Hourly Rate</span>
                    <span className="text-2xl font-extrabold text-[#dfa06e]">
                      ₹{Number(s.pricePerHour || 0).toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-[#787067]"> / hr</span>
                  </div>
                </div>

                <button
                  onClick={handleBookNow}
                  disabled={submitting}
                  className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm shadow-xl shadow-[#dfa06e]/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{submitting ? 'Reserving Slot…' : 'Book & Checkout via Razorpay'}</span>
                </button>
              </div>
              )}
            </div>
          </div>
        )}
      </div>

      {checkoutBooking && (
        <RazorpayCheckoutModal
          isOpen={Boolean(checkoutBooking)}
          purposeType="studio_booking"
          purposeId={checkoutBooking.id}
          user={user}
          onClose={async () => {
            setCheckoutBooking(null);
            setPendingNote('Slot reserved with status "pending payment". Complete payment anytime from Profile → Bookings.');
            await reloadStudio().catch(() => {});
          }}
          onSuccess={async () => {
            const paidBk = checkoutBooking;
            setCheckoutBooking(null);
            setConfirmedReceipt({ ...paidBk, bookingStatus: 'confirmed' });
            await reloadStudio().catch(() => {});
            await refreshNotifications();
          }}
        />
      )}
    </div>
  );
}
