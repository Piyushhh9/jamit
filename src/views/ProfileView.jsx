import React, { useState } from 'react';
import { 
  CURRENT_USER, 
  STUDIOS, 
  BANDS, 
  JAMS 
} from '../data/mockData';
import { 
  MapPin, 
  Music, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  Bookmark, 
  Sparkles, 
  SlidersHorizontal,
  ChevronRight,
  ShieldCheck,
  Disc3,
  Award,
  LogOut,
  LogIn
} from 'lucide-react';
import StudioCard from '../components/StudioCard';
import BandCard from '../components/BandCard';
import { useAuth } from '../context/AuthContext';

export default function ProfileView({ 
  onSelectStudio, 
  onSelectBand, 
  onSelectJam,
  onPlaySample,
  onNavigate 
}) {
  const { user: authUser, logout, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('bookings');
  
  const user = authUser ? {
    ...CURRENT_USER,
    name: authUser.fullName,
    handle: authUser.email || authUser.mobile || '@musician',
    avatar: authUser.avatarUrl || CURRENT_USER.avatar,
    bio: authUser.bio || CURRENT_USER.bio,
    role: `Musician • ${authUser.primaryInstrument || 'Jammer'}`,
  } : CURRENT_USER;

  const savedStudioObjects = STUDIOS.filter(s => user.savedStudios.includes(s.id));
  const favoriteBandObjects = BANDS.filter(b => user.favoriteBands.includes(b.id));

  return (
    <div className="pt-28 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-left">
      
      {/* Profile Header Card */}
      <div className="relative rounded-3xl overflow-hidden glass-card border border-white/10 shadow-2xl mb-10">
        
        {/* Cover Banner */}
        <div className="h-44 sm:h-56 w-full relative bg-[#1b1612]">
          <img
            src={user.cover}
            alt="Profile Cover"
            className="w-full h-full object-cover brightness-50"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#14110e] via-transparent to-transparent" />
        </div>

        {/* Profile Info Row */}
        <div className="px-6 sm:px-8 pb-8 pt-0 relative">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 -mt-16 sm:-mt-20">
            
            {/* Avatar & Basics */}
            <div className="flex items-end gap-5">
              <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-3xl overflow-hidden ring-4 ring-[#14110e] shadow-2xl shrink-0 bg-[#090807]">
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-2 right-2 w-4 h-4 bg-emerald-500 rounded-full ring-2 ring-[#090807]" />
              </div>

              <div className="space-y-1 mb-1">
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-[#f6f2ec]">
                    {user.name}
                  </h1>
                  <span className="text-xs font-semibold text-[#dfa06e] bg-[#dfa06e]/15 px-2.5 py-0.5 rounded-full border border-[#dfa06e]/30 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Verified Musician</span>
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#b5aba0]">
                  {user.role} • <span className="text-[#dfa06e]">{user.handle}</span>
                </p>
                <div className="flex items-center gap-1.5 text-xs text-[#787067]">
                  <MapPin className="w-3.5 h-3.5 text-[#dfa06e]" />
                  <span>{user.location}</span>
                </div>
              </div>
            </div>

            {/* Quick Action */}
            <div className="flex items-center gap-3 self-start sm:self-auto">
              <button className="px-5 py-2.5 rounded-full bg-[#dfa06e] text-[#090807] font-bold text-xs hover:bg-[#e8b082] transition-colors cursor-pointer shadow-md">
                Edit Musician Bio
              </button>
              {isAuthenticated ? (
                <button
                  onClick={() => {
                    logout();
                    if (onNavigate) onNavigate('home');
                  }}
                  className="px-4 py-2.5 rounded-full bg-[#1b1612] hover:bg-red-950/20 text-red-400 border border-red-500/20 font-semibold text-xs transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              ) : (
                <button
                  onClick={() => onNavigate && onNavigate('login')}
                  className="px-4 py-2.5 rounded-full bg-[#1b1612] hover:bg-[#261f19] text-[#dfa06e] border border-[#dfa06e]/30 font-semibold text-xs transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </button>
              )}
            </div>

          </div>

          {/* Musician Bio & Gear Grid */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-12 gap-6 pt-6 border-t border-white/5">
            <div className="md:col-span-8 space-y-4">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-[#787067] block mb-1">
                  About Piyush
                </span>
                <p className="text-xs sm:text-sm text-[#b5aba0] leading-relaxed">
                  {user.bio}
                </p>
              </div>

              {/* Primary Instrument & Gear */}
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-[#787067] block mb-2">
                  Primary Instrument & Pedals
                </span>
                <div className="flex flex-wrap gap-2">
                  {user.gear.map((g, idx) => (
                    <span key={idx} className="text-xs bg-[#1b1612] border border-white/10 px-3 py-1 rounded-xl text-[#f6f2ec]">
                      {g}
                    </span>
                  ))}
                </div>
              </div>

              {/* Genres */}
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-[#787067] block mb-2">
                  Preferred Genres
                </span>
                <div className="flex flex-wrap gap-2">
                  {user.genres.map((genre, idx) => (
                    <span key={idx} className="text-xs bg-[#342419] border border-[#dfa06e]/30 px-3 py-1 rounded-full text-[#dfa06e] font-medium">
                      {genre}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Musician Stats Sidebar */}
            <div className="md:col-span-4 bg-[#1b1612] p-5 rounded-2xl border border-white/5 space-y-3">
              <span className="text-[10px] uppercase font-bold tracking-wider text-[#dfa06e] block">
                Session Stats
              </span>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="p-3 bg-[#14110e] rounded-xl border border-white/5">
                  <span className="text-xl font-extrabold text-[#f6f2ec] block">{user.stats.jamsAttended}</span>
                  <span className="text-[10px] text-[#787067]">Jams Played</span>
                </div>
                <div className="p-3 bg-[#14110e] rounded-xl border border-white/5">
                  <span className="text-xl font-extrabold text-[#dfa06e] block">{user.stats.hoursJamming}h</span>
                  <span className="text-[10px] text-[#787067]">Studio Hours</span>
                </div>
                <div className="p-3 bg-[#14110e] rounded-xl border border-white/5">
                  <span className="text-xl font-extrabold text-[#f6f2ec] block">{user.stats.collaborators}</span>
                  <span className="text-[10px] text-[#787067]">Collaborators</span>
                </div>
                <div className="p-3 bg-[#14110e] rounded-xl border border-white/5">
                  <span className="text-xl font-extrabold text-emerald-400 block">4.9★</span>
                  <span className="text-[10px] text-[#787067]">Jammer Score</span>
                </div>
              </div>
            </div>

          </div>

        </div>
      </div>

      {/* Profile Section Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 border-b border-white/10 no-scrollbar">
        {[
          { id: 'bookings', label: `Upcoming Bookings (${user.upcomingBookings.length})` },
          { id: 'jams', label: `My Jams (${user.myJams.length})` },
          { id: 'saved', label: `Saved Studios (${savedStudioObjects.length})` },
          { id: 'learning', label: `Learning Sessions (${user.learningSessions.length})` },
          { id: 'bands', label: `Favorite Bands (${favoriteBandObjects.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#dfa06e] text-[#090807] font-bold shadow-md shadow-[#dfa06e]/20'
                : 'text-[#b5aba0] hover:text-white hover:bg-white/5'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Upcoming Bookings */}
      {activeTab === 'bookings' && (
        <div className="space-y-4">
          {user.upcomingBookings.map((bk) => (
            <div key={bk.id} className="p-5 rounded-3xl glass-card border border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <img src={bk.image} alt={bk.title} className="w-16 h-16 rounded-2xl object-cover" />
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#dfa06e] bg-[#dfa06e]/10 px-2 py-0.5 rounded-full">
                    {bk.type}
                  </span>
                  <h3 className="text-base font-bold text-[#f6f2ec] mt-1">{bk.title}</h3>
                  <p className="text-xs text-[#b5aba0]">{bk.date} • {bk.location}</p>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 pt-3 sm:pt-0 border-t sm:border-t-0 border-white/5">
                <div>
                  <span className="text-xs text-[#787067] block sm:text-right">Pass Status</span>
                  <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                    {bk.status}
                  </span>
                </div>
                <button className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors cursor-pointer">
                  View Access Pass
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: My Jams */}
      {activeTab === 'jams' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {user.myJams.map((mj) => (
            <div key={mj.id} className="p-5 rounded-3xl glass-card border border-white/8 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-2xl">{mj.icon}</span>
                <span className="text-[10px] font-bold text-[#dfa06e] bg-[#dfa06e]/15 px-2.5 py-0.5 rounded-full">
                  {mj.status}
                </span>
              </div>
              <div>
                <h3 className="text-base font-bold text-[#f6f2ec]">{mj.title}</h3>
                <p className="text-xs text-[#b5aba0] mt-1">Role: <strong className="text-[#dfa06e]">{mj.role}</strong></p>
                <p className="text-xs text-[#787067] mt-0.5">{mj.date} • {mj.location}</p>
              </div>
              <button className="w-full py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-[#f6f2ec] font-medium border border-white/10 transition-colors cursor-pointer">
                Open Session Chat & Setlist
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Saved Studios */}
      {activeTab === 'saved' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedStudioObjects.map((studio) => (
            <StudioCard
              key={studio.id}
              studio={studio}
              onSelect={onSelectStudio}
              onPlaySample={onPlaySample}
            />
          ))}
        </div>
      )}

      {/* Tab 4: Learning Sessions */}
      {activeTab === 'learning' && (
        <div className="space-y-4">
          {user.learningSessions.map((ls) => (
            <div key={ls.id} className="p-5 rounded-3xl glass-card border border-white/8 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-[#dfa06e]">Master Mentorship</span>
                <h3 className="text-base font-bold text-[#f6f2ec] mt-0.5">{ls.subject}</h3>
                <p className="text-xs text-[#b5aba0]">Instructor: <strong className="text-white">{ls.tutor}</strong> • {ls.date}</p>
              </div>
              <span className="text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20 font-medium">
                {ls.status}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Tab 5: Favorite Bands */}
      {activeTab === 'bands' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {favoriteBandObjects.map((band) => (
            <BandCard
              key={band.id}
              band={band}
              onSelect={onSelectBand}
              onPlaySample={onPlaySample}
            />
          ))}
        </div>
      )}

    </div>
  );
}
