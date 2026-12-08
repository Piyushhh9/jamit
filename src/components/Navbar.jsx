import React, { useState, useEffect } from 'react';
import { 
  MapPin, 
  Search, 
  Bell, 
  Menu, 
  X, 
  Sparkles, 
  ChevronDown, 
  Check, 
  Radio, 
  SlidersHorizontal, 
  PlusCircle,
  LogIn,
  LogOut,
  User
} from 'lucide-react';
import { LOCATIONS, CURRENT_USER } from '../data/mockData';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ 
  activeTab, 
  setActiveTab, 
  selectedCity, 
  setSelectedCity, 
  onOpenSearch, 
  onOpenCreateJam 
}) {
  const { user, logout, isAuthenticated } = useAuth();
  const [isScrolled, setIsScrolled] = useState(false);
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems = [
    { id: 'home', label: 'Home', badge: null },
    { id: 'jam', label: 'Jam', description: 'Book Studios', badge: 'Hot' },
    { id: 'studio', label: 'Studio', description: 'Find Jams', badge: 'Active' },
    { id: 'learn', label: 'Learn', description: 'Tutors', badge: null },
    { id: 'profile', label: 'Profile', description: 'Musician Hub', badge: null },
  ];

  return (
    <>
      <header 
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
          isScrolled ? 'glass-nav py-3' : 'bg-transparent py-5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            
            {/* Left: Brand / Logo */}
            <div className="flex items-center gap-6">
              <button 
                onClick={() => {
                  setActiveTab('home');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex items-center gap-2.5 group cursor-pointer text-left focus:outline-none"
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
                  <span className="hidden md:inline-block ml-2 text-[10px] tracking-widest text-[#dfa06e] uppercase font-semibold bg-[#dfa06e]/10 px-1.5 py-0.5 rounded border border-[#dfa06e]/20">
                    Pro
                  </span>
                </div>
              </button>
            </div>

            {/* Center: Minimalist Apple-style Navigation */}
            <nav className="hidden md:flex items-center gap-1 bg-[#14110e]/70 border border-white/8 rounded-full px-2 py-1.5 backdrop-blur-xl shadow-inner shadow-black/40">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`relative px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200 cursor-pointer flex items-center gap-1.5 ${
                      isActive 
                        ? 'text-white bg-[#261f19] shadow-sm shadow-black/60 border border-[#dfa06e]/30' 
                        : 'text-[#b5aba0] hover:text-[#f6f2ec] hover:bg-white/5'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.badge && (
                      <span className={`text-[9px] px-1 py-0.2 rounded font-semibold ${
                        item.badge === 'Hot' ? 'bg-[#dfa06e]/20 text-[#dfa06e]' : 'bg-emerald-500/20 text-emerald-400'
                      }`}>
                        {item.badge}
                      </span>
                    )}
                    {isActive && (
                      <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-3 h-0.5 bg-[#dfa06e] rounded-full" />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Right: UI Controls */}
            <div className="flex items-center gap-3">
              {/* Post Jam CTA Button (Desktop) */}
              <button
                onClick={onOpenCreateJam}
                className="hidden lg:flex items-center gap-1.5 text-xs font-semibold text-[#090807] bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 px-3.5 py-2 rounded-full transition-all shadow-md shadow-[#dfa06e]/15 cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5 text-[#090807]" />
                <span>Host Jam</span>
              </button>

              {/* Location Selector */}
              <div className="relative">
                <button
                  onClick={() => setCityDropdownOpen(!cityDropdownOpen)}
                  className="flex items-center gap-1.5 text-xs text-[#f6f2ec] bg-[#1b1612]/80 hover:bg-[#261f19] border border-white/10 hover:border-[#dfa06e]/40 px-3 py-1.5 rounded-full transition-all cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#dfa06e]" />
                  <span className="font-medium">{selectedCity.name}</span>
                  <ChevronDown className="w-3 h-3 text-[#787067]" />
                </button>

                {/* Dropdown Menu */}
                {cityDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-52 glass-modal rounded-2xl p-2 border border-white/10 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-3 py-1.5 text-[11px] font-semibold tracking-wider text-[#787067] uppercase">
                      Select Your City
                    </div>
                    {LOCATIONS.map((loc) => (
                      <button
                        key={loc.id}
                        onClick={() => {
                          setSelectedCity(loc);
                          setCityDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-left transition-colors cursor-pointer ${
                          selectedCity.id === loc.id
                            ? 'bg-[#dfa06e]/15 text-[#dfa06e] font-medium'
                            : 'text-[#b5aba0] hover:text-white hover:bg-white/5'
                        }`}
                      >
                        <div>
                          <div className="font-medium text-[#f6f2ec]">{loc.name}</div>
                          <div className="text-[10px] text-[#787067]">{loc.areas.slice(0, 2).join(', ')}</div>
                        </div>
                        {selectedCity.id === loc.id && <Check className="w-3.5 h-3.5 text-[#dfa06e]" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Search Icon Trigger */}
              <button
                onClick={onOpenSearch}
                className="w-9 h-9 rounded-full bg-[#1b1612]/80 hover:bg-[#261f19] border border-white/10 hover:border-[#dfa06e]/40 flex items-center justify-center text-[#b5aba0] hover:text-white transition-all cursor-pointer"
                title="Search (⌘K)"
              >
                <Search className="w-4 h-4" />
              </button>

              {/* Notifications */}
              <div className="relative">
                <button
                  onClick={() => setNotificationOpen(!notificationOpen)}
                  className="relative w-9 h-9 rounded-full bg-[#1b1612]/80 hover:bg-[#261f19] border border-white/10 hover:border-[#dfa06e]/40 flex items-center justify-center text-[#b5aba0] hover:text-white transition-all cursor-pointer"
                  title="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  <span className="absolute top-2 right-2 w-2 h-2 bg-[#dfa06e] rounded-full ring-2 ring-[#090807]" />
                </button>

                {notificationOpen && (
                  <div className="absolute right-0 mt-2 w-80 glass-modal rounded-2xl p-4 border border-white/10 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div className="flex items-center justify-between pb-3 border-b border-white/10">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#f6f2ec]">Notifications</span>
                      <span className="text-[11px] text-[#dfa06e] cursor-pointer hover:underline">Mark all read</span>
                    </div>
                    <div className="space-y-3 mt-3">
                      <div className="flex items-start gap-3 text-xs p-2 rounded-xl bg-white/5 border border-white/5">
                        <div className="w-2 h-2 rounded-full bg-[#dfa06e] mt-1.5 shrink-0" />
                        <div>
                          <p className="text-[#f6f2ec] font-medium">Aarav accepted your jam request!</p>
                          <p className="text-[#787067] text-[11px]">Indie Rock Jam • Tonight at 8:00 PM</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3 text-xs p-2 rounded-xl hover:bg-white/5 transition-colors">
                        <div className="w-2 h-2 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                        <div>
                          <p className="text-[#f6f2ec] font-medium">Studio 101 Booking Confirmed</p>
                          <p className="text-[#787067] text-[11px]">Tomorrow, 5:00 PM (Slot ID: #BK101)</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* User Avatar & Auth Controls */}
              {isAuthenticated ? (
                <div className="relative">
                  <button
                    onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                    className="relative group cursor-pointer focus:outline-none flex items-center"
                    title="Your Musician Account"
                  >
                    <div className="w-9 h-9 rounded-full overflow-hidden ring-1 ring-white/20 group-hover:ring-[#dfa06e] transition-all bg-[#14110e]">
                      <img
                        src={user?.avatarUrl || CURRENT_USER.avatar}
                        alt={user?.fullName || 'Musician'}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-[#090807]" />
                  </button>

                  {/* Profile Dropdown Menu */}
                  {profileDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-64 glass-modal rounded-2xl p-3 border border-white/10 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150">
                      <div className="px-3 py-2 border-b border-white/8">
                        <div className="font-bold text-sm text-[#f6f2ec] truncate">{user?.fullName}</div>
                        <div className="text-[11px] text-[#b5aba0] truncate">{user?.email || user?.mobile}</div>
                        <span className="inline-block mt-1 text-[9px] uppercase tracking-wider font-semibold text-[#dfa06e] bg-[#dfa06e]/15 px-2 py-0.5 rounded-full border border-[#dfa06e]/30">
                          {user?.role || 'Musician'}
                        </span>
                      </div>

                      <div className="mt-2 space-y-1">
                        <button
                          onClick={() => {
                            setActiveTab('profile');
                            setProfileDropdownOpen(false);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-[#b5aba0] hover:text-white hover:bg-white/5 transition-colors cursor-pointer text-left"
                        >
                          <User className="w-3.5 h-3.5 text-[#dfa06e]" />
                          <span>Musician Profile</span>
                        </button>

                        <button
                          onClick={() => {
                            logout();
                            setProfileDropdownOpen(false);
                            setActiveTab('home');
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-red-400 hover:text-red-300 hover:bg-red-950/20 transition-colors cursor-pointer text-left"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveTab('login')}
                    className="flex items-center gap-1.5 text-xs font-semibold text-[#f6f2ec] bg-[#1b1612]/80 hover:bg-[#261f19] border border-white/10 hover:border-[#dfa06e]/40 px-3.5 py-1.5 rounded-full transition-all cursor-pointer shadow-sm"
                  >
                    <LogIn className="w-3.5 h-3.5 text-[#dfa06e]" />
                    <span>Sign In</span>
                  </button>
                </div>
              )}

              {/* Mobile Menu Toggle */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden w-9 h-9 rounded-full bg-[#1b1612] border border-white/10 flex items-center justify-center text-[#f6f2ec] cursor-pointer"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden glass-modal border-t border-white/10 mt-3 px-6 py-5 space-y-4 animate-in slide-in-from-top-4 duration-200">
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`flex flex-col items-start p-3 rounded-xl text-left border ${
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

            {/* Mobile Auth Button */}
            {isAuthenticated ? (
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#14110e] border border-white/5">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full overflow-hidden ring-1 ring-[#dfa06e]">
                    <img
                      src={user?.avatarUrl || CURRENT_USER.avatar}
                      alt={user?.fullName || 'Musician'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="text-left">
                    <div className="text-xs font-bold text-[#f6f2ec]">{user?.fullName}</div>
                    <div className="text-[10px] text-[#787067]">{user?.email || user?.mobile}</div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                    setActiveTab('home');
                  }}
                  className="text-xs text-red-400 hover:text-red-300 px-2.5 py-1 rounded-lg bg-red-950/20 border border-red-500/20"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setActiveTab('login');
                }}
                className="w-full py-2.5 rounded-xl bg-[#1b1612] border border-[#dfa06e]/30 text-[#dfa06e] font-semibold text-sm flex items-center justify-center gap-2"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In / Create Account</span>
              </button>
            )}

            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenCreateJam();
              }}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#e8b082] to-[#dfa06e] text-[#090807] font-semibold text-sm flex items-center justify-center gap-2"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Host a Jam Session</span>
            </button>
          </div>
        )}
      </header>
    </>
  );
}
