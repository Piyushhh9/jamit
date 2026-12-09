import React, { useState, useEffect } from 'react';
import { X, Check, AlertCircle, CheckCircle2 } from 'lucide-react';
import { cafesApi } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import RazorpayCheckoutModal from './RazorpayCheckoutModal';

export default function CafeDetailModal({ cafe, onClose, onBookingSuccess, onViewBookings, onRequireAuth }) {
  const { user, isAuthenticated, refreshNotifications } = useAuth();
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedTableId, setSelectedTableId] = useState(null);
  const [guests, setGuests] = useState(2);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [pendingNote, setPendingNote] = useState(null);
  const [checkoutBooking, setCheckoutBooking] = useState(null);
  const [confirmedReceipt, setConfirmedReceipt] = useState(null);

  const reloadGig = async () => {
    const gigId = cafe?.gigId || cafe?.id;
    if (!gigId) return;
    const res = await cafesApi.getGig(gigId);
    if (res.data?.gig) {
      const g = res.data.gig;
      setDetails(g);
      const avail = g.tables?.find((t) => t.isAvailable);
      setSelectedTableId(avail ? avail.id : null);
      if (avail) setGuests((prev) => Math.min(prev, avail.seatingCapacity));
    }
  };

  useEffect(() => {
    const gigId = cafe?.gigId || cafe?.id;
    if (!gigId) return;
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await cafesApi.getGig(gigId);
        if (active && res.data?.gig) {
          const g = res.data.gig;
          setDetails(g);
          const avail = g.tables?.find((t) => t.isAvailable);
          if (avail) {
            setSelectedTableId(avail.id);
            setGuests(Math.min(2, avail.seatingCapacity));
          }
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
  }, [cafe?.gigId, cafe?.id]);

  useEffect(() => {
    if (!cafe) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cafe, onClose]);

  if (!cafe) return null;
  const g = details || cafe;
  const selectedTable = (g.tables || []).find((t) => t.id === selectedTableId);

  const handleReserve = async () => {
    if (!isAuthenticated) {
      onRequireAuth?.();
      return;
    }
    if (!selectedTableId) {
      setError('Please select an available table.');
      return;
    }
    setSubmitting(true);
    setError(null);
    setPendingNote(null);
    try {
      const res = await cafesApi.bookTable(g.gigId || g.id, {
        tableId: selectedTableId,
        guestCount: guests,
      });
      const bk = res.data?.booking;
      if (bk?.bookingStatus === 'pending_payment') {
        setCheckoutBooking(bk);
      } else {
        setConfirmedReceipt(bk);
        await reloadGig().catch(() => {});
        await refreshNotifications();
      }
    } catch (err) {
      setError(err.message || 'Could not reserve table');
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
          <div className="py-12 text-center text-xs text-[#b5aba0]">Loading event & available tables…</div>
        ) : (
          <div className="space-y-6">
            <div className="relative aspect-[16/9] rounded-2xl overflow-hidden bg-[#14110e]">
              <img
                src={g.image || 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?q=80&w=1200&auto=format&fit=crop'}
                alt={g.name}
                className="w-full h-full object-cover brightness-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#dfa06e] bg-[#342419]/90 px-3 py-1 rounded-full border border-[#dfa06e]/30">
                  {g.eventDate} • {g.startTime} - {g.endTime}
                </span>
                <h2 className="text-2xl font-bold text-white mt-2">{g.name}</h2>
                <p className="text-xs text-[#b5aba0] mt-0.5">{g.location}</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#14110e] border border-white/5 space-y-1.5 text-xs">
              <span className="font-bold uppercase tracking-wider text-[#dfa06e] block">{g.eventTitle}</span>
              <p className="text-sm text-[#f6f2ec] font-semibold">Live: {g.performer}</p>
              {g.eventDescription && <p className="text-[#b5aba0]">{g.eventDescription}</p>}
              {g.bookingRules && <p className="text-[11px] text-[#787067]">{g.bookingRules}</p>}
            </div>

            {error && (
              <div role="alert" className="p-3 rounded-2xl bg-red-950/30 border border-red-500/30 flex items-start gap-2 text-xs text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {pendingNote && (
              <div className="p-3 rounded-2xl bg-[#dfa06e]/10 border border-[#dfa06e]/30 text-xs text-[#e8b082] space-y-2">
                <p>{pendingNote}</p>
                {onViewBookings && (
                  <button type="button" onClick={onViewBookings} className="text-xs font-bold underline cursor-pointer">
                    Go to Profile → Bookings
                  </button>
                )}
              </div>
            )}

            {confirmedReceipt ? (
              <div className="p-5 rounded-2xl bg-emerald-950/30 border border-emerald-500/35 space-y-3 text-xs">
                <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>Table Reservation Confirmed!</span>
                </div>
                <div className="space-y-1 text-[#d6cec4]">
                  <p><strong className="text-white">Reservation ID:</strong> #{confirmedReceipt.id}</p>
                  <p><strong className="text-white">Event:</strong> {g.eventTitle} @ {g.name}</p>
                  <p><strong className="text-white">Date &amp; Guests:</strong> {confirmedReceipt.bookingDate || g.eventDate} • {confirmedReceipt.guestCount} guests</p>
                  <p>
                    <strong className="text-white">Cover Charge:</strong>{' '}
                    {Number(confirmedReceipt.totalAmount || 0) > 0
                      ? `₹${Number(confirmedReceipt.totalAmount).toLocaleString('en-IN')} Paid`
                      : 'Free Entry'}
                  </p>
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
                    onClick={() => onBookingSuccess?.({ title: `Table at ${g.name}` })}
                    className="px-4 py-2.5 rounded-full bg-white/10 text-white font-semibold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <>
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#787067] block mb-2">
                Select Available Table
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(g.tables || []).map((t) => (
                  <button
                    key={t.id}
                    disabled={!t.isAvailable}
                    onClick={() => {
                      setSelectedTableId(t.id);
                      if (guests > t.seatingCapacity) setGuests(t.seatingCapacity);
                    }}
                    className={`p-3 rounded-2xl text-xs text-left border flex items-center justify-between ${
                      selectedTableId === t.id
                        ? 'bg-[#261f19] text-[#f6f2ec] border-[#dfa06e]'
                        : t.isAvailable
                        ? 'bg-[#14110e] text-[#b5aba0] border-white/10 cursor-pointer'
                        : 'bg-white/5 text-[#787067] opacity-40 cursor-not-allowed'
                    }`}
                  >
                    <div>
                      <div className="font-bold">{t.tableName}</div>
                      <div className="text-[10px]">Up to {t.seatingCapacity} guests</div>
                    </div>
                    {t.isAvailable ? (
                      selectedTableId === t.id && <Check className="w-4 h-4 text-[#dfa06e]" />
                    ) : (
                      <span className="text-[10px] uppercase">Booked</span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {selectedTable && (
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[#787067] block mb-2">
                  Guest Count (Max {selectedTable.seatingCapacity})
                </label>
                <input
                  type="number"
                  min="1"
                  max={selectedTable.seatingCapacity}
                  value={guests}
                  onChange={(e) => {
                    const n = Math.max(1, Math.min(selectedTable.seatingCapacity, Number(e.target.value) || 1));
                    setGuests(n);
                  }}
                  className="jammit-input w-32 rounded-xl px-3 py-2 text-xs"
                />
              </div>
            )}

            <div className="pt-4 border-t border-white/10 flex items-center justify-between">
              <div>
                <span className="text-xs text-[#787067] block">Cover Charge</span>
                <span className="text-xl font-extrabold text-[#dfa06e]">
                  {Number(g.coverCharge || 0) > 0 ? `₹${Number(g.coverCharge).toLocaleString('en-IN')}` : 'Free Entry'}
                </span>
              </div>
              <button
                onClick={handleReserve}
                disabled={submitting || !selectedTableId}
                className="px-8 py-3 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] text-[#090807] font-bold text-sm cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Reserving…' : Number(g.coverCharge || 0) > 0 ? 'Reserve & Pay via Razorpay' : 'Reserve Table'}
              </button>
            </div>
              </>
            )}
          </div>
        )}
      </div>

      {checkoutBooking && (
        <RazorpayCheckoutModal
          isOpen={Boolean(checkoutBooking)}
          purposeType="cafe_table_booking"
          purposeId={checkoutBooking.id}
          user={user}
          onClose={async () => {
            setCheckoutBooking(null);
            setPendingNote('Table held with status "pending payment". Complete payment anytime from Profile → Bookings.');
            await reloadGig().catch(() => {});
          }}
          onSuccess={async () => {
            const paidBk = checkoutBooking;
            setCheckoutBooking(null);
            setConfirmedReceipt({ ...paidBk, bookingStatus: 'confirmed' });
            await reloadGig().catch(() => {});
            await refreshNotifications();
          }}
        />
      )}
    </div>
  );
}
