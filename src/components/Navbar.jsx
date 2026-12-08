import React, { useState, useEffect, useRef } from 'react';
import {
  MapPin,
  Search,
  Bell,
  Menu,
  X,
  ChevronDown,
  Check,
  PlusCircle,
  LogIn,
  LogOut,
  User,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AvatarDisplay from './AvatarDisplay';

export default function Navbar({
  activeTab,
  setActiveTab,
  selectedCity,
  setSelectedCity,
  onOpenSearch,
  onOpenCreateJam,
}) {
  const {
    user,
    profile,
    logout,
    isAuthenticated,
    referenceData,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useAuth();

  const [isScrolled, setIsScrolled] = useState(false);
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const headerRef = useRef(null);

  const cities = referenceData?.cities || [
    { id: 1, name: 'Pune', slug: 'pune', state: 'Maharashtra', isActive: true, isComingSoon: false },
  ];

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setCityDropdownOpen(false);
        setNotificationOpen(false);
        setProfileDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const handlePointerDown = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setCityDropdownOpen(false);
        setNotificationOpen(false);
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('keydown', handleEscape);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, []);

  const navItems = [
    { id: 'home', label: 'Home' },
    { id: 'jam', label: 'Studios', description: 'Book Rooms' },
    { id: 'studio', label: 'Jams', description: 'Open Sessions', badge: 'Live' },
    { id: 'learn', label: 'Learn', description: 'Tutors' },
    { id: 'bands', label: 'Bands', description: 'Live Acts' },
    { id: 'cafes', label: 'Cafés', description: 'Live Gigs' },
    { id: 'profile', label: 'Profile', description: 'Musician Hub' },
  ];

  return (
    <header
      ref={headerRef}
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        isScrolled ? 'glass-nav py-3' : 'bg-transparent py-5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-2">
          {/* Left: Brand */}
          <button
            onClick={() => {
              setActiveTab('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 group cursor-pointer text-left focus:outline-none shrink-0"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#dfa06e] via-[#c5935f] to-[#342419] p-0.5 shadow-lg shadow-[#dfa06e]/10 group-hover:scale-105 transition-transform duration-200">
              <div className="w-full h-full bg-[#090807] rounded-[6px] flex items-center justify-center">
                <span className="font-extrabold text-sm tracking-tighter text-[#dfa06e] font-serif">J</span>
              </div>
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-[#f6f2ec] group-hover:text-white transition-colors">
                JAMIT
              </span>
              <span className="hidden xl:inline-block ml-2 text-[10px] tracking-widest text-[#dfa06e] uppercase font-semibold bg-[#dfa06e]/10 px-1.5 py-0.5 rounded border border-[#dfa06e]/20">
                Pune
              </span>
            </div>
          </button>

          {/* Center Nav */}
          <nav className="hidden lg:flex items-center gap-0.5 bg-[#14110e]/75 border border-white/8 rounded-full px-1.5 py-1.5 backdrop-blur-xl shadow-inner shadow-black/40">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`relative px-3.5 py-1.5 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer flex items-center gap-1.5 ${
                    isActive
                      ? 'text-white bg-[#261f19] shadow-sm shadow-black/60 border border-[#dfa06e]/30'
                      : 'text-[#b5aba0] hover:text-[#f6f2ec] hover:bg-white/5'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="text-[9px] px-1.5 py-0.2 rounded font-semibold bg-emerald-500/20 text-emerald-400">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              onClick={onOpenCreateJam}
              className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-[#090807] bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 px-3.5 py-2 rounded-full transition-all shadow-md shadow-[#dfa06e]/15 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5 text-[#090807]" />
              <span>Host Jam</span>
            </button>

            {/* City Selector (Pune Operational, Others Coming Soon) */}
            <div className="relative">
              <button
                onClick={() => setCityDropdownOpen(!cityDropdownOpen)}
                className="flex items-center gap-1.5 text-xs text-[#f6f2ec] bg-[#1b1612]/80 hover:bg-[#261f19] border border-white/10 hover:border-[#dfa06e]/40 px-3 py-1.5 rounded-full transition-all cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-[#dfa06e]" />
                <span className="font-medium">{selectedCity?.name || 'Pune'}</span>
                <ChevronDown className="w-3 h-3 text-[#787067]" />
              </button>

              {cityDropdownOpen && (
                <div className="absolute right-0 mt-2 w-60 glass-modal rounded-2xl p-2 border border-white/10 shadow-2xl z-50">
                  <div className="px-3 py-1.5 text-[10px] font-semibold tracking-wider text-[#787067] uppercase">
                    Operational Cities
                  </div>
                  {cities.map((loc) => (
                    <button
                      key={loc.slug}
                      onClick={() => {
                        setSelectedCity(loc);
                        setCityDropdownOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-left transition-colors cursor-pointer ${
                        selectedCity?.slug === loc.slug
                          ? 'bg-[#dfa06e]/15 text-[#dfa06e] font-medium'
                          : 'text-[#b5aba0] hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <div>
                        <div className="font-medium text-[#f6f2ec]">{loc.name}</div>
                        <div className="text-[10px] text-[#787067]">{loc.state}</div>
                      </div>
                      {loc.isActive ? (
                        selectedCity?.slug === loc.slug ? (
                          <Check className="w-3.5 h-3.5 text-[#dfa06e]" />
                        ) : (
                          <span className="text-[9px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                            Live
                          </span>
                        )
                      ) : (
                        <span className="text-[9px] text-[#dfa06e] bg-[#dfa06e]/10 px-2 py-0.5 rounded-full">
                          Coming Soon
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Search */}
            <button
              onClick={onOpenSearch}
              className="w-9 h-9 rounded-full bg-[#1b1612]/80 hover:bg-[#261f19] border border-white/10 hover:border-[#dfa06e]/40 flex items-center justify-center text-[#b5aba0] hover:text-white transition-all cursor-pointer"
              title="Search Jammit"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Notifications */}
            {isAuthenticated && (
              <div className="relative">
                <button
                  onClick={() => setNotificationOpen(!notificationOpen)}
                  className="relative w-9 h-9 rounded-full bg-[#1b1612]/80 hover:bg-[#261f19] border border-white/10 hover:border-[#dfa06e]/40 flex items-center justify-center text-[#b5aba0] hover:text-white transition-all cursor-pointer"
                  title="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {notifications?.unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-[#dfa06e] text-[#090807] text-[10px] font-bold rounded-full flex items-center justify-center">
                      {notifications.unreadCount > 9 ? '9+' : notifications.unreadCount}
                    </span>
                  )}
                </button>

                {notificationOpen && (
                  <div className="absolute right-0 mt-2 w-80 glass-modal rounded-2xl p-4 border border-white/10 shadow-2xl z-50">
                    <div className="flex items-center justify-between pb-3 border-b border-white/10">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#f6f2ec]">
                        Notifications
                      </span>
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-[11px] text-[#dfa06e] cursor-pointer hover:underline"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="space-y-2 mt-3 max-h-72 overflow-y-auto custom-scrollbar">
                      {notifications.items.length === 0 ? (
                        <p className="text-xs text-[#787067] py-4 text-center">No notifications yet.</p>
                      ) : (
                        notifications.items.slice(0, 6).map((n) => (
                          <div
                            key={n.id}
                            onClick={() => !n.isRead && markNotificationRead(n.id)}
                            className={`flex items-start gap-2.5 text-xs p-2.5 rounded-xl cursor-pointer transition-colors ${
                              n.isRead ? 'bg-transparent hover:bg-white/5' : 'bg-white/5 border border-[#dfa06e]/20'
                            }`}
                          >
                            <div
                              className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                                n.isRead ? 'bg-[#787067]' : 'bg-[#dfa06e]'
                              }`}
                            />
                            <div className="min-w-0">
                              <p className="text-[#f6f2ec] font-medium">{n.title}</p>
                              <p className="text-[#787067] text-[11px] mt-0.5">{n.message}</p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setNotificationOpen(false);
                        setActiveTab('notifications');
                      }}
                      className="w-full mt-3 pt-2.5 border-t border-white/10 text-center text-xs font-semibold text-[#dfa06e] hover:underline cursor-pointer"
                    >
                      View Notification History →
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Auth / User Avatar */}
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                  className="relative group cursor-pointer focus:outline-none flex items-center"
                  title="Your Musician Account"
                >
                  <AvatarDisplay
                    photoUrl={profile?.profilePhotoUrl || user?.avatarUrl}
                    avatarStyle={profile?.avatarStyle || user?.avatarStyle || 'masculine'}
                    name={user?.fullName || 'Musician'}
                    size="sm"
                    className="ring-1 ring-white/20 group-hover:ring-[#dfa06e] transition-all"
                  />
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-[#090807]" />
                </button>

                {profileDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-64 glass-modal rounded-2xl p-3 border border-white/10 shadow-2xl z-50">
                    <div className="px-3 py-2 border-b border-white/8">
                      <div className="font-bold text-sm text-[#f6f2ec] truncate">{user?.fullName}</div>
                      <div className="text-[11px] text-[#b5aba0] truncate">
                        {user?.username ? `@${user.username}` : user?.email || user?.mobile}
                      </div>
                      <span className="inline-block mt-1 text-[9px] uppercase tracking-wider font-semibold text-[#dfa06e] bg-[#dfa06e]/15 px-2 py-0.5 rounded-full border border-[#dfa06e]/30">
                        {profile?.completion?.isComplete ? 'Profile Complete' : `${profile?.completion?.percentage ?? 0}% Complete`}
                      </span>
                    </div>

                    <div className="mt-2 space-y-1">
                      <button
                        onClick={() => {
                          setActiveTab('profile');
                          setProfileDropdownOpen(false);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-[#b5aba0] hover:text-white hover:bg-white/5 text-left cursor-pointer"
                      >
                        <User className="w-3.5 h-3.5 text-[#dfa06e]" />
                        <span>Musician Profile & Hub</span>
                      </button>

                      {!profile?.completion?.isComplete && (
                        <button
                          onClick={() => {
                            setActiveTab('complete-profile');
                            setProfileDropdownOpen(false);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-[#dfa06e] hover:bg-[#dfa06e]/10 text-left cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Complete Profile</span>
                        </button>
                      )}

                      <button
                        onClick={() => {
                          logout();
                          setProfileDropdownOpen(false);
                          setActiveTab('home');
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-red-400 hover:text-red-300 hover:bg-red-950/20 text-left cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={() => setActiveTab('login')}
                className="flex items-center gap-1.5 text-xs font-semibold text-[#f6f2ec] bg-[#1b1612]/80 hover:bg-[#261f19] border border-white/10 hover:border-[#dfa06e]/40 px-3.5 py-1.5 rounded-full transition-all cursor-pointer shadow-sm"
              >
                <LogIn className="w-3.5 h-3.5 text-[#dfa06e]" />
                <span>Sign In</span>
              </button>
            )}

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden w-9 h-9 rounded-full bg-[#1b1612] border border-white/10 flex items-center justify-center text-[#f6f2ec] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden glass-modal border-t border-white/10 mt-3 px-6 py-5 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`flex flex-col items-start p-3 rounded-xl text-left border cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-[#261f19] border-[#dfa06e]/40 text-white'
                    : 'bg-[#14110e] border-white/5 text-[#b5aba0]'
                }`}
              >
                <span className="font-semibold text-sm">{item.label}</span>
                {item.description && <span className="text-[11px] text-[#787067]">{item.description}</span>}
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenCreateJam();
            }}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#e8b082] to-[#dfa06e] text-[#090807] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Host a Jam Session</span>
          </button>
        </div>
      )}
    </header>
  );
}
