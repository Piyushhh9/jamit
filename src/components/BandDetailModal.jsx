import React, { useState, useEffect } from 'react';
import { X, Lock, Unlock, Send, Check, Ban, AlertCircle } from 'lucide-react';
import { bandsApi } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';

export default function BandDetailModal({ band, onClose, onBookingSuccess, onRequireAuth }) {
  const { user, isAuthenticated, refreshNotifications } = useAuth();
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [eventType, setEventType] = useState('Live Club Night / Private Event');
  const [eventDate, setEventDate] = useState('');
  const [message, setMessage] = useState('');
  const [requests, setRequests] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const loadBand = async () => {
    if (!band?.id) return;
    setLoading(true);
    try {
      const res = await bandsApi.getById(band.id);
      const b = res.data?.band;
      setDetails(b);
      if (user && b && Number(user.id) === Number(b.ownerUserId)) {
        const reqRes = await bandsApi.listContactRequests(b.id);
        setRequests(reqRes.data?.requests || []);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBand();
  }, [band?.id, user?.id]);

  useEffect(() => {
    if (!band) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [band, onClose]);

  if (!band) return null;
  const b = details || band;
  const isOwner = user && Number(user.id) === Number(b.ownerUserId);

  const handleSendRequest = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onRequireAuth?.();
      return;
    }
    if (!message.trim()) {
      setError('Please include event, venue, or timing details in your message.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await bandsApi.sendContactRequest(b.id, { eventType, eventDate: eventDate || null, message: message.trim() });
      setNotice('Contact request sent! Private contact details unlock once the band approves.');
      setMessage('');
      await loadBand();
    } catch (err) {
      setError(err.message || 'Could not send contact request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewRequest = async (reqId, decision) => {
    setError(null);
    try {
      await bandsApi.reviewContactRequest(b.id, reqId, decision);
      await loadBand();
      await refreshNotifications();
      onBookingSuccess?.({ title: `Band contact request ${decision}ed` });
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
          <div className="py-12 text-center text-xs text-[#b5aba0]">Loading band profile…</div>
        ) : (
          <div className="space-y-6">
            <div className="relative aspect-[16/9] rounded-2xl overflow-hidden bg-[#14110e]">
              <img
                src={b.image || 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?q=80&w=1200&auto=format&fit=crop'}
                alt={b.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4">
                <h2 className="text-2xl font-bold text-white">{b.name}</h2>
                <p className="text-xs text-[#dfa06e] mt-0.5">{b.tagline || b.genre} • {b.location}</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-2xl bg-[#14110e] border border-white/5">
                <span className="text-[10px] uppercase text-[#787067] block">Members</span>
                <span className="text-sm font-bold text-[#f6f2ec]">{b.members}-Piece</span>
              </div>
              <div className="p-3 rounded-2xl bg-[#14110e] border border-white/5">
                <span className="text-[10px] uppercase text-[#787067] block">Rating</span>
                <span className="text-sm font-bold text-[#dfa06e]">★ {b.rating || 0}</span>
              </div>
              <div className="p-3 rounded-2xl bg-[#14110e] border border-white/5">
                <span className="text-[10px] uppercase text-[#787067] block">Gigs Played</span>
                <span className="text-sm font-bold text-[#f6f2ec]">{b.eventsPlayed}+</span>
              </div>
            </div>

            <p className="text-xs text-[#b5aba0] leading-relaxed">{b.description}</p>

            {b.membersList?.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#787067] mb-2">Band Members</h4>
                <div className="flex flex-wrap gap-2">
                  {b.membersList.map((m) => (
                    <span key={m.id} className="text-xs bg-[#14110e] border border-white/10 px-3 py-1 rounded-xl text-[#b5aba0]">
                      {m.memberName} ({m.memberRole})
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Privacy-Gated Contact Section */}
            <div className="p-4 rounded-2xl bg-[#14110e] border border-[#dfa06e]/25 space-y-3 text-xs">
              <div className="flex items-center gap-2 font-bold text-[#dfa06e]">
                {b.contactAuthorized ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                <span>Band Contact Information</span>
              </div>

              {b.contactAuthorized && b.privateContact ? (
                <div className="space-y-1 text-[#f6f2ec]">
                  {b.privateContact.email && <p>Email: <strong>{b.privateContact.email}</strong></p>}
                  {b.privateContact.phone && <p>Phone: <strong>{b.privateContact.phone}</strong></p>}
                </div>
              ) : (
                <p className="text-[#b5aba0]">
                  Private contact details are protected and hidden until the band explicitly approves your contact request.
                  {b.myContactRequest && (
                    <span className="block mt-1 text-[#dfa06e]">
                      Your current request status: <strong className="uppercase">{b.myContactRequest.requestStatus}</strong>
                    </span>
                  )}
                </p>
              )}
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

            {!isOwner && !b.contactAuthorized && (
              <form noValidate onSubmit={handleSendRequest} className="space-y-3 pt-2 border-t border-white/10">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#787067]">Send Contact Request</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value)}
                    placeholder="Event type"
                    className="jammit-input rounded-xl px-3 py-2 text-xs"
                  />
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="jammit-input rounded-xl px-3 py-2 text-xs"
                  />
                </div>
                <textarea
                  rows={2}
                  required
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Share venue, timing, and event details to request band contact..."
                  className="jammit-input w-full rounded-2xl px-4 py-2.5 text-xs"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] text-[#090807] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Sending…' : 'Request Band Contact Info'}</span>
                </button>
              </form>
            )}

            {isOwner && (
              <div className="space-y-3 pt-4 border-t border-white/10">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#dfa06e]">
                  Incoming Contact Requests ({requests.length})
                </h4>
                {requests.length === 0 ? (
                  <p className="text-xs text-[#787067]">No contact requests yet.</p>
                ) : (
                  requests.map((r) => (
                    <div key={r.id} className="p-3 rounded-2xl bg-[#14110e] border border-white/10 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <p className="font-bold text-[#f6f2ec]">
                          {r.requesterName} (@{r.requesterUsername}) • {r.eventType}
                        </p>
                        <p className="text-[#b5aba0] mt-0.5">{r.message}</p>
                      </div>
                      {r.requestStatus === 'pending' ? (
                        <div className="flex gap-1.5 shrink-0">
                          <button
                            onClick={() => handleReviewRequest(r.id, 'approve')}
                            className="px-3 py-1.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold cursor-pointer flex items-center gap-1"
                          >
                            <Check className="w-3 h-3" /> Approve
                          </button>
                          <button
                            onClick={() => handleReviewRequest(r.id, 'reject')}
                            className="px-3 py-1.5 rounded-full bg-red-500/20 text-red-300 font-semibold cursor-pointer flex items-center gap-1"
                          >
                            <Ban className="w-3 h-3" /> Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] uppercase text-[#dfa06e] font-bold">{r.requestStatus}</span>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
