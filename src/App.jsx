import React, { useState } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AudioPlayerBar from './components/AudioPlayerBar';
import StudioDetailModal from './components/StudioDetailModal';
import JamDetailModal from './components/JamDetailModal';
import BandDetailModal from './components/BandDetailModal';
import CafeDetailModal from './components/CafeDetailModal';
import TutorDetailModal from './components/TutorDetailModal';
import CreateJamModal from './components/CreateJamModal';
import GlobalSearchModal from './components/GlobalSearchModal';
import Toast from './components/Toast';

import HomeView from './views/HomeView';
import JamView from './views/JamView';
import StudioView from './views/StudioView';
import LearnView from './views/LearnView';
import ProfileView from './views/ProfileView';
import AllStudiosView from './views/AllStudiosView';

// Auth Views
import LoginView from './views/LoginView';
import RegisterView from './views/RegisterView';
import ForgotPasswordView from './views/ForgotPasswordView';
import { AuthProvider, useAuth } from './context/AuthContext';

import { LOCATIONS, STUDIOS, JAMS, CURRENT_USER } from './data/mockData';

function MainApp() {
  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'jam' | 'studio' | 'learn' | 'profile' | 'all-studios' | 'login' | 'register' | 'forgot-password'
  const [selectedCity, setSelectedCity] = useState(LOCATIONS[0]);
  const { user, isAuthenticated } = useAuth();
  
  // Modals state
  const [selectedStudio, setSelectedStudio] = useState(null);
  const [selectedJam, setSelectedJam] = useState(null);
  const [selectedBand, setSelectedBand] = useState(null);
  const [selectedCafe, setSelectedCafe] = useState(null);
  const [selectedTutor, setSelectedTutor] = useState(null);
  const [isCreateJamOpen, setIsCreateJamOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Audio Bar state
  const [currentAudioTrack, setCurrentAudioTrack] = useState({
    title: 'Studio 101 Live Room Acoustic Test',
    artist: 'Studio 101 Acoustic Lab',
    type: 'Studio Acoustic Profile'
  });

  // Toast state
  const [toast, setToast] = useState(null);

  const showToast = (title, message) => {
    setToast({ title, message });
    setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  const handlePlaySample = (track) => {
    setCurrentAudioTrack(track);
  };

  const handleBookingSuccess = (bookingInfo) => {
    setSelectedStudio(null);
    setSelectedBand(null);
    setSelectedCafe(null);
    setSelectedTutor(null);
    showToast('Reservation Locked In! 🎸', `${bookingInfo.studioName || bookingInfo.title} has been added to your profile.`);
  };

  const handleJamRsvpSuccess = (rsvpInfo) => {
    setSelectedJam(null);
    showToast('Jam RSVP Confirmed! 🥁', `You joined ${rsvpInfo.jamTitle} as ${rsvpInfo.instrument}.`);
  };

  const handleCreateJamSuccess = (newJam) => {
    JAMS.unshift(newJam);
    showToast('Jam Broadcast Live! ⚡', `Your jam call "${newJam.title}" is now open for musicians.`);
    setActiveTab('studio');
  };

  const handleAuthSuccess = (authenticatedUser, message = 'Authenticated successfully! 🎸') => {
    showToast('Welcome to Jammit! 🎸', message);
    setActiveTab('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenHostJam = () => {
    if (!isAuthenticated) {
      showToast('Authentication Required', 'Please sign in or create an account to host a jam session.');
      setActiveTab('login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setIsCreateJamOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#090807] text-[#f6f2ec] flex flex-col selection:bg-[#dfa06e]/30 selection:text-white relative">
      
      {/* Ambient background glow & atmospheric noise texture */}
      <div className="fixed inset-0 pointer-events-none z-0 subtle-wood-gradient opacity-60" />
      <div className="fixed top-0 right-1/4 w-96 h-96 bg-[#dfa06e]/5 rounded-full blur-[140px] pointer-events-none" />
      <div className="fixed bottom-1/4 left-10 w-80 h-80 bg-[#342419]/20 rounded-full blur-[120px] pointer-events-none" />

      {/* Main Apple-style Sticky Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        selectedCity={selectedCity}
        setSelectedCity={setSelectedCity}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenCreateJam={handleOpenHostJam}
      />

      {/* Main Body Page Views */}
      <main className="flex-1 relative z-10">
        {activeTab === 'home' && (
          <HomeView
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectStudio={setSelectedStudio}
            onSelectJam={setSelectedJam}
            onSelectBand={setSelectedBand}
            onSelectCafe={setSelectedCafe}
            onPlaySample={handlePlaySample}
            selectedCity={selectedCity}
          />
        )}

        {activeTab === 'jam' && (
          <JamView
            onSelectStudio={setSelectedStudio}
            onPlaySample={handlePlaySample}
            selectedCity={selectedCity}
            setSelectedCity={setSelectedCity}
          />
        )}

        {activeTab === 'studio' && (
          <StudioView
            onSelectJam={setSelectedJam}
            onOpenCreateJam={handleOpenHostJam}
            selectedCity={selectedCity}
            setSelectedCity={setSelectedCity}
          />
        )}

        {activeTab === 'learn' && (
          <LearnView
            onSelectTutor={setSelectedTutor}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            onSelectStudio={setSelectedStudio}
            onSelectBand={setSelectedBand}
            onSelectJam={setSelectedJam}
            onPlaySample={handlePlaySample}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'all-studios' && (
          <AllStudiosView
            onBack={() => {
              setActiveTab('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectStudio={setSelectedStudio}
            onPlaySample={handlePlaySample}
            selectedCity={selectedCity}
            setSelectedCity={setSelectedCity}
          />
        )}

        {/* Authentication Views */}
        {activeTab === 'login' && (
          <LoginView
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSuccess={handleAuthSuccess}
          />
        )}

        {activeTab === 'register' && (
          <RegisterView
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSuccess={handleAuthSuccess}
          />
        )}

        {activeTab === 'forgot-password' && (
          <ForgotPasswordView
            onNavigate={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSuccess={handleAuthSuccess}
          />
        )}
      </main>

      {/* Minimalist Apple-style Footer */}
      <Footer onNavClick={(tab) => {
        setActiveTab(tab);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }} />

      {/* Interactive Detail & Booking Modals */}
      {selectedStudio && (
        <StudioDetailModal
          studio={selectedStudio}
          onClose={() => setSelectedStudio(null)}
          onPlaySample={handlePlaySample}
          onBookingSuccess={handleBookingSuccess}
        />
      )}

      {selectedJam && (
        <JamDetailModal
          jam={selectedJam}
          onClose={() => setSelectedJam(null)}
          onRsvpSuccess={handleJamRsvpSuccess}
        />
      )}

      {selectedBand && (
        <BandDetailModal
          band={selectedBand}
          onClose={() => setSelectedBand(null)}
          onPlaySample={handlePlaySample}
          onBookingSuccess={handleBookingSuccess}
        />
      )}

      {selectedCafe && (
        <CafeDetailModal
          cafe={selectedCafe}
          onClose={() => setSelectedCafe(null)}
          onBookingSuccess={handleBookingSuccess}
        />
      )}

      {selectedTutor && (
        <TutorDetailModal
          tutor={selectedTutor}
          onClose={() => setSelectedTutor(null)}
          onBookingSuccess={handleBookingSuccess}
        />
      )}

      {isCreateJamOpen && (
        <CreateJamModal
          isOpen={isCreateJamOpen}
          onClose={() => setIsCreateJamOpen(false)}
          onCreateSuccess={handleCreateJamSuccess}
        />
      )}

      {isSearchOpen && (
        <GlobalSearchModal
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
          onSelectStudio={setSelectedStudio}
          onSelectJam={setSelectedJam}
          onSelectBand={setSelectedBand}
          onSelectCafe={setSelectedCafe}
          onSelectTutor={setSelectedTutor}
        />
      )}

      {/* Persistent Audio Preview Bar */}
      {currentAudioTrack && (
        <AudioPlayerBar
          currentTrack={currentAudioTrack}
          onClose={() => setCurrentAudioTrack(null)}
        />
      )}

      {/* Toast Alert */}
      {toast && (
        <Toast
          toast={toast}
          onClose={() => setToast(null)}
        />
      )}

    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
