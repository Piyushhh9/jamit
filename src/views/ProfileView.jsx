import React, { useState, useEffect, useCallback } from 'react';
import {
  MapPin,
  CheckCircle2,
  LogOut,
  LogIn,
  Shield,
  Trash2,
  Star,
  CreditCard,
  Clock,
  Globe,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  authApi,
  studiosApi,
  jamsApi,
  tutorsApi,
  cafesApi,
  paymentsApi,
} from '../services/apiClient';
import AvatarDisplay from '../components/AvatarDisplay';
import ProfileCompletionView from './ProfileCompletionView';
import RazorpayCheckoutModal from '../components/RazorpayCheckoutModal';
import ReviewModal from '../components/ReviewModal';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function ProfileView({ onSelectJam, onNavigate }) {
  const { user, profile, isAuthenticated, logout, refreshProfile, refreshNotifications } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  const [studioBookings, setStudioBookings] = useState([]);
  const [managedStudios, setManagedStudios] = useState([]);
  const [myJams, setMyJams] = useState([]);
  const [tutorBookings, setTutorBookings] = useState([]);
  const [cafeBookings, setCafeBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [deactivatePass, setDeactivatePass] = useState('');
  const [statusMsg, setStatusMsg] = useState(null);

  const [checkoutTarget, setCheckoutTarget] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null);

  const loadHubData = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [sb, ms, mj, tb, cb, py, ss] = await Promise.all([
        studiosApi.myBookings(),
        studiosApi.myManaged(),
        jamsApi.myJams(),
        tutorsApi.myBookings(),
        cafesApi.myBookings(),
        paymentsApi.myPayments(),
        authApi.listSessions(),
      ]);
      setStudioBookings(sb.data?.bookings || []);
      setManagedStudios(ms.data?.studios || []);
      setMyJams(mj.data?.jams || []);
      setTutorBookings(tb.data?.bookings || []);
      setCafeBookings(cb.data?.bookings || []);
      setPayments(py.data?.payments || []);
      setSessions(ss.data?.sessions || []);
    } catch {
      // ignore
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadHubData();
  }, [loadHubData]);

  if (!isAuthenticated) {
    return (
      <div className="pt-36 pb-20 max-w-md mx-auto px-4 text-center space-y-4">
        <h2 className="text-2xl font-extrabold text-[#f6f2ec]">Sign in to access your Musician Hub</h2>
        <p className="text-xs text-[#b5aba0]">
          Manage your profile, Pune area preferences, jam applications, studio &amp; tutor bookings, payments, and reviews.
        </p>
        <button
          onClick={() => onNavigate?.('login')}
          className="px-6 py-3 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] text-[#090807] font-bold text-xs inline-flex items-center gap-2 cursor-pointer"
        >
          <LogIn className="w-4 h-4" />
          <span>Sign In / Register</span>
        </button>
      </div>
    );
  }

  const handleAction = async (fn, msg) => {
    try {
      await fn();
      setStatusMsg(msg);
      await Promise.all([loadHubData(), refreshProfile(), refreshNotifications()]);
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  return (
    <div className="pt-28 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-left">
      {/* Profile Header */}
      <div className="relative rounded-3xl overflow-hidden glass-card border border-white/10 shadow-2xl mb-10">
        <div className="h-36 sm:h-44 w-full bg-gradient-to-r from-[#221811] via-[#342419] to-[#14110e]" />
        <div className="px-6 sm:px-8 pb-8 relative">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 -mt-14">
            <div className="flex items-end gap-5">
              <AvatarDisplay
                photoUrl={profile?.profilePhotoUrl || user?.avatarUrl}
                avatarStyle={profile?.avatarStyle || 'masculine'}
                name={user?.fullName}
                size="xl"
                className="ring-4 ring-[#14110e] shadow-2xl"
              />
              <div className="space-y-1 mb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-[#f6f2ec]">{profile?.fullName || user?.fullName}</h1>
                  <span className="text-xs font-semibold text-[#dfa06e] bg-[#dfa06e]/15 px-2.5 py-0.5 rounded-full border border-[#dfa06e]/30 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Verified Musician</span>
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#b5aba0]">
                  @{user?.username} • {profile?.skillLevel || 'Intermediate'} •{' '}
                  <span className="text-[#dfa06e]">{profile?.overallExperienceYears || 0} yrs exp</span>
                </p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#b5aba0]">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#dfa06e]" />
                    <span>
                      Area: <strong className="text-[#f6f2ec]">{profile?.preferredArea || 'Not selected yet'}</strong> • {profile?.cityName || 'Pune'}
                    </span>
                  </span>
                  {profile?.preferredJamTimings && (
                    <span className="flex items-center gap-1 text-[#787067]">
                      <Clock className="w-3.5 h-3.5 text-[#dfa06e]" />
                      <span>{profile.preferredJamTimings}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setActiveTab('settings')}
                className="px-5 py-2.5 rounded-full bg-[#dfa06e] text-[#090807] font-bold text-xs cursor-pointer"
              >
                Edit Profile &amp; Area
              </button>
              <button
                onClick={() => {
                  logout();
                  onNavigate?.('home');
                }}
                className="px-4 py-2.5 rounded-full bg-[#1b1612] text-red-400 border border-red-500/20 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {/* Bio, Specializations, Area & Stats */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-12 gap-6 pt-6 border-t border-white/5">
            <div className="md:col-span-8 space-y-4">
              {!profile?.preferredArea && (
                <div className="p-3 rounded-2xl bg-[#dfa06e]/10 border border-[#dfa06e]/30 flex items-center justify-between gap-3 text-xs">
                  <span className="text-[#e8b082]">
                    Your Pune area is not set yet. Select your preferred area so nearby jams can match you.
                  </span>
                  <button
                    onClick={() => setActiveTab('settings')}
                    className="px-3 py-1 rounded-full bg-[#dfa06e] text-[#090807] font-bold shrink-0 cursor-pointer"
                  >
                    Set Area
                  </button>
                </div>
              )}

              <p className="text-xs sm:text-sm text-[#b5aba0] leading-relaxed">
                {profile?.bio || 'Complete your musician bio in Profile Settings.'}
              </p>

              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-[#787067] block mb-2">
                  Specializations &amp; Experience
                </span>
                <div className="flex flex-wrap gap-2">
                  {profile?.specializations?.length > 0 ? (
                    profile.specializations.map((s) => (
                      <span key={s.id} className="text-xs bg-[#1b1612] border border-white/10 px-3 py-1 rounded-xl text-[#f6f2ec]">
                        {s.icon} {s.instrumentName}: <strong className="text-[#dfa06e]">{s.experienceYears} yrs</strong> ({s.skillLevel})
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-[#787067]">No instruments added yet.</span>
                  )}
                </div>
              </div>

              {profile?.genres?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {profile.genres.map((g) => (
                    <span key={g.id} className="text-xs bg-[#342419] border border-[#dfa06e]/30 px-3 py-1 rounded-full text-[#dfa06e] font-medium">
                      {g.name}
                    </span>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2">
                {profile?.availability?.length > 0 && (
                  <div className="p-3 rounded-2xl bg-[#14110e] border border-white/5 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-[#787067] block">Availability</span>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.availability.map((a) => (
                        <span key={a.id} className="px-2 py-0.5 rounded-lg bg-[#1b1612] text-[#f6f2ec]">
                          {WEEKDAYS[a.weekday]} {a.startTime}–{a.endTime}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {profile?.socialLinks?.length > 0 && (
                  <div className="p-3 rounded-2xl bg-[#14110e] border border-white/5 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-[#787067] block">Social &amp; Performance Links</span>
                    <div className="flex flex-wrap gap-2">
                      {profile.socialLinks.map((l) => (
                        <a
                          key={l.id}
                          href={l.profileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[#dfa06e] hover:underline"
                        >
                          <Globe className="w-3 h-3" />
                          <span>{l.platform}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="md:col-span-4 bg-[#1b1612] p-5 rounded-2xl border border-white/5 grid grid-cols-2 gap-3 text-center self-start">
              <div className="p-3 bg-[#14110e] rounded-xl border border-white/5">
                <span className="text-xl font-extrabold text-[#f6f2ec] block">{profile?.completedJamsCount || 0}</span>
                <span className="text-[10px] text-[#787067]">Completed Jams</span>
              </div>
              <div className="p-3 bg-[#14110e] rounded-xl border border-white/5">
                <span className="text-xl font-extrabold text-emerald-400 block">{profile?.averageRating || 0}★</span>
                <span className="text-[10px] text-[#787067]">{profile?.reviewCount || 0} Reviews</span>
              </div>
              <div className="p-3 bg-[#14110e] rounded-xl border border-white/5">
                <span className="text-xl font-extrabold text-[#dfa06e] block">{myJams.length}</span>
                <span className="text-[10px] text-[#787067]">My Jams</span>
              </div>
              <div className="p-3 bg-[#14110e] rounded-xl border border-white/5">
                <span className="text-xl font-extrabold text-[#f6f2ec] block">{profile?.completion?.percentage ?? 0}%</span>
                <span className="text-[10px] text-[#787067]">Profile Complete</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {statusMsg && (
        <div className="mb-6 p-3.5 rounded-2xl bg-[#1b1612] border border-[#dfa06e]/30 text-xs text-[#f6f2ec]">
          {statusMsg}
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 border-b border-white/10 no-scrollbar">
        {[
          { id: 'overview', label: `Bookings (${studioBookings.length + tutorBookings.length + cafeBookings.length})` },
          { id: 'jams', label: `My Jams (${myJams.length})` },
          { id: 'payments', label: `Payments (${payments.length})` },
          { id: 'studio-admin', label: `Studio Manager (${managedStudios.length})` },
          { id: 'reviews', label: `Reviews (${profile?.reviewsReceived?.length || 0})` },
          { id: 'settings', label: 'Profile & Security Settings' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer ${
              activeTab === tab.id ? 'bg-[#dfa06e] text-[#090807] font-bold' : 'text-[#b5aba0] hover:text-white hover:bg-white/5'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#dfa06e]">Studio Bookings</h3>
          {studioBookings.length === 0 ? (
            <p className="text-xs text-[#787067]">No studio bookings yet.</p>
          ) : (
            studioBookings.map((b) => (
              <div key={b.id} className="p-4 rounded-2xl glass-card border border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div>
                  <h4 className="text-sm font-bold text-[#f6f2ec]">{b.studioName}</h4>
                  <p className="text-[#b5aba0]">{b.bookingDate} • {b.startTime} - {b.endTime} • ₹{b.totalAmount}</p>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-white/5 text-[#dfa06e] uppercase text-[10px]">
                    {b.bookingStatus}
                  </span>
                </div>
                <div className="flex gap-2">
                  {b.bookingStatus === 'pending_payment' && (
                    <button
                      onClick={() => setCheckoutTarget({ purposeType: 'studio_booking', purposeId: b.id })}
                      className="px-3.5 py-2 rounded-full bg-[#dfa06e] text-[#090807] font-bold cursor-pointer"
                    >
                      Pay Now
                    </button>
                  )}
                  {['pending_payment', 'confirmed'].includes(b.bookingStatus) && (
                    <button
                      onClick={() => handleAction(() => studiosApi.cancelBooking(b.id, 'User cancelled'), 'Studio booking cancelled')}
                      className="px-3.5 py-2 rounded-full bg-red-950/30 text-red-300 border border-red-500/20 cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                  {b.bookingStatus === 'completed' && (
                    <button
                      onClick={() =>
                        setReviewTarget({
                          targetType: 'studio',
                          targetId: b.studioId,
                          targetName: b.studioName,
                          interactionType: 'studio_booking',
                          interactionId: b.id,
                        })
                      }
                      className="px-3.5 py-2 rounded-full bg-white/10 text-white cursor-pointer flex items-center gap-1"
                    >
                      <Star className="w-3 h-3 text-[#dfa06e]" /> Review
                    </button>
                  )}
                </div>
              </div>
            ))
          )}

          <h3 className="text-sm font-bold uppercase tracking-wider text-[#dfa06e] pt-4">Tutor Lessons</h3>
          {tutorBookings.length === 0 ? (
            <p className="text-xs text-[#787067]">No tutor lessons booked yet.</p>
          ) : (
            tutorBookings.map((b) => (
              <div key={b.id} className="p-4 rounded-2xl glass-card border border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div>
                  <h4 className="text-sm font-bold text-[#f6f2ec]">Lesson with {b.tutorName}</h4>
                  <p className="text-[#b5aba0]">{b.bookingDate} • {b.startTime} - {b.endTime} • ₹{b.amount}</p>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-white/5 text-[#dfa06e] uppercase text-[10px]">
                    {b.bookingStatus}
                  </span>
                </div>
                <div className="flex gap-2">
                  {b.bookingStatus === 'pending_payment' && (
                    <button
                      onClick={() => setCheckoutTarget({ purposeType: 'tutor_booking', purposeId: b.id })}
                      className="px-3.5 py-2 rounded-full bg-[#dfa06e] text-[#090807] font-bold cursor-pointer"
                    >
                      Pay Now
                    </button>
                  )}
                  {['pending_payment', 'confirmed', 'rescheduled'].includes(b.bookingStatus) && (
                    <button
                      onClick={() => handleAction(() => tutorsApi.cancelBooking(b.id), 'Lesson cancelled')}
                      className="px-3.5 py-2 rounded-full bg-red-950/30 text-red-300 border border-red-500/20 cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                  {b.bookingStatus === 'completed' && (
                    <button
                      onClick={() =>
                        setReviewTarget({
                          targetType: 'tutor',
                          targetId: b.tutorProfileId,
                          targetName: b.tutorName,
                          interactionType: 'tutor_booking',
                          interactionId: b.id,
                        })
                      }
                      className="px-3.5 py-2 rounded-full bg-white/10 text-white cursor-pointer"
                    >
                      Leave Review
                    </button>
                  )}
                </div>
              </div>
            ))
          )}

          <h3 className="text-sm font-bold uppercase tracking-wider text-[#dfa06e] pt-4">Café Gig Table Reservations</h3>
          {cafeBookings.length === 0 ? (
            <p className="text-xs text-[#787067]">No café table reservations yet.</p>
          ) : (
            cafeBookings.map((b) => (
              <div key={b.id} className="p-4 rounded-2xl glass-card border border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div>
                  <h4 className="text-sm font-bold text-[#f6f2ec]">{b.eventName} @ {b.cafeName}</h4>
                  <p className="text-[#b5aba0]">{b.bookingDate} • {b.tableName} ({b.guestCount} guests) • ₹{b.totalAmount}</p>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-white/5 text-[#dfa06e] uppercase text-[10px]">
                    {b.bookingStatus}
                  </span>
                </div>
                <div className="flex gap-2">
                  {b.bookingStatus === 'pending_payment' && (
                    <button
                      onClick={() => setCheckoutTarget({ purposeType: 'cafe_table_booking', purposeId: b.id })}
                      className="px-3.5 py-2 rounded-full bg-[#dfa06e] text-[#090807] font-bold cursor-pointer"
                    >
                      Pay Cover
                    </button>
                  )}
                  {['pending_payment', 'confirmed'].includes(b.bookingStatus) && (
                    <button
                      onClick={() => handleAction(() => cafesApi.cancelBooking(b.id), 'Table reservation cancelled')}
                      className="px-3.5 py-2 rounded-full bg-red-950/30 text-red-300 border border-red-500/20 cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'jams' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {myJams.length === 0 ? (
            <p className="text-xs text-[#787067]">No jams hosted or joined yet.</p>
          ) : (
            myJams.map((j) => (
              <div key={j.id} className="p-5 rounded-3xl glass-card border border-white/10 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#dfa06e]">{j.roleLabel}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/5 uppercase text-[10px]">{j.jamStatus}</span>
                </div>
                <h4 className="text-base font-bold text-[#f6f2ec]">{j.title}</h4>
                <p className="text-[#b5aba0]">{j.scheduledDate} • {j.startTime} • {j.venueName}</p>
                <button
                  onClick={() => onSelectJam?.({ id: j.id })}
                  className="w-full py-2 mt-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold cursor-pointer"
                >
                  Manage / View Jam Details
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'payments' && (
        <div className="space-y-3">
          {payments.length === 0 ? (
            <p className="text-xs text-[#787067]">No payment transactions recorded yet.</p>
          ) : (
            payments.map((p) => (
              <div key={p.id} className="p-4 rounded-2xl glass-card border border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-[#dfa06e]" />
                    <span className="font-bold text-[#f6f2ec] uppercase">{p.purposeType.replace(/_/g, ' ')}</span>
                    <span className="px-2 py-0.5 rounded-full bg-white/5 text-[#dfa06e] uppercase text-[10px]">{p.paymentStatus}</span>
                  </div>
                  <p className="text-[#787067] font-mono">Order: {p.orderId} {p.paymentId ? `• Pay: ${p.paymentId}` : ''}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-base font-extrabold text-[#dfa06e]">₹{p.amount}</span>
                  {p.paymentStatus === 'paid' && (
                    <button
                      onClick={() => handleAction(() => paymentsApi.refund(p.id, 'User requested refund'), 'Refund processed')}
                      className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs cursor-pointer"
                    >
                      Request Refund
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'studio-admin' && (
        <div className="space-y-4">
          {managedStudios.length === 0 ? (
            <p className="text-xs text-[#787067]">You do not manage any Pune studios yet. List one from the Studios tab.</p>
          ) : (
            managedStudios.map((st) => (
              <div key={st.id} className="p-5 rounded-3xl glass-card border border-white/10 space-y-3 text-xs">
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-base font-bold text-[#f6f2ec]">{st.name}</h4>
                    <p className="text-[#787067]">{st.address} • ★ {st.rating}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase text-[#dfa06e] block">Incoming Bookings ({st.bookings?.length || 0})</span>
                  {st.bookings?.map((bk) => (
                    <div key={bk.id} className="p-3 rounded-xl bg-[#14110e] flex items-center justify-between">
                      <span>{bk.customerName} (@{bk.customerUsername}) • {bk.bookingDate} {bk.startTime}-{bk.endTime} • ₹{bk.totalAmount} ({bk.bookingStatus})</span>
                      {bk.bookingStatus === 'confirmed' && (
                        <button
                          onClick={() => handleAction(() => studiosApi.completeBooking(bk.id), 'Studio booking marked completed')}
                          className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold cursor-pointer"
                        >
                          Mark Completed
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'reviews' && (
        <div className="space-y-3">
          {!profile?.reviewsReceived?.length ? (
            <p className="text-xs text-[#787067]">No verified reviews received yet.</p>
          ) : (
            profile.reviewsReceived.map((r) => (
              <div key={r.id} className="p-4 rounded-2xl glass-card border border-white/10 text-xs">
                <div className="flex justify-between">
                  <span className="font-bold text-[#f6f2ec]">{r.reviewerName} (@{r.reviewerUsername})</span>
                  <span className="text-[#dfa06e] font-bold">★ {r.rating}</span>
                </div>
                <p className="text-[#b5aba0] mt-1">{r.reviewText}</p>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="space-y-8">
          <ProfileCompletionView isSettingsMode />

          <div className="p-6 rounded-3xl glass-card border border-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#dfa06e]" />
                <h3 className="text-base font-bold text-[#f6f2ec]">Active Sessions</h3>
              </div>
              <button
                onClick={() => handleAction(() => authApi.logoutAll(), 'All sessions revoked')}
                className="text-xs text-red-400 hover:underline cursor-pointer"
              >
                Sign out all devices
              </button>
            </div>
            <div className="space-y-2 text-xs">
              {sessions.map((s) => (
                <div key={s.id} className="p-3 rounded-xl bg-[#14110e] border border-white/5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#f6f2ec] truncate">
                      {s.deviceInfo || 'Browser Session'} {s.isCurrent && <span className="text-[#dfa06e]">(Current)</span>}
                    </div>
                    <div className="text-[11px] text-[#787067]">IP: {s.ipAddress || 'local'} • Last used: {new Date(s.lastUsedAt).toLocaleString()}</div>
                  </div>
                  {!s.isCurrent && (
                    <button
                      onClick={() => handleAction(() => authApi.revokeSession(s.id), 'Session revoked')}
                      className="text-red-400 p-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 rounded-3xl glass-card border border-red-500/20 space-y-3 text-xs">
            <h3 className="text-base font-bold text-red-300">Deactivate Account</h3>
            <p className="text-[#b5aba0]">Deactivating hides your profile and revokes active sessions. You can reactivate anytime by signing in.</p>
            <div className="flex gap-2 max-w-md">
              <input
                type="password"
                value={deactivatePass}
                onChange={(e) => setDeactivatePass(e.target.value)}
                placeholder="Confirm password"
                className="flex-1 bg-[#14110e] border border-white/10 rounded-xl px-3 py-2 text-[#f6f2ec]"
              />
              <button
                onClick={() =>
                  handleAction(async () => {
                    await authApi.deactivate({ password: deactivatePass });
                    await logout();
                    onNavigate?.('home');
                  }, 'Account deactivated')
                }
                className="px-4 py-2 rounded-xl bg-red-500/20 text-red-300 border border-red-500/30 font-semibold cursor-pointer"
              >
                Deactivate
              </button>
            </div>
          </div>
        </div>
      )}

      {checkoutTarget && (
        <RazorpayCheckoutModal
          isOpen={Boolean(checkoutTarget)}
          purposeType={checkoutTarget.purposeType}
          purposeId={checkoutTarget.purposeId}
          user={user}
          onClose={() => setCheckoutTarget(null)}
          onSuccess={async () => {
            setCheckoutTarget(null);
            await loadHubData();
            await refreshNotifications();
          }}
        />
      )}

      {reviewTarget && (
        <ReviewModal
          isOpen={Boolean(reviewTarget)}
          {...reviewTarget}
          onClose={() => setReviewTarget(null)}
          onSuccess={async () => {
            setStatusMsg('Thank you! Your verified review has been published.');
            await loadHubData();
          }}
        />
      )}
    </div>
  );
}
