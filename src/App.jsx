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
import BandsView from './views/BandsView';
import CafesView from './views/CafesView';
import ProfileView from './views/ProfileView';
import ProfileCompletionView from './views/ProfileCompletionView';
import NotificationsView from './views/NotificationsView';
import AllStudiosView from './views/AllStudiosView';

import LoginView from './views/LoginView';
import RegisterView from './views/RegisterView';
import ForgotPasswordView from './views/ForgotPasswordView';
import { AuthProvider, useAuth } from './context/AuthContext';

function MainApp() {
  const [activeTab, setActiveTab] = useState('home');
  const [selectedCity, setSelectedCity] = useState({
    id: 1,
    name: 'Pune',
    slug: 'pune',
    state: 'Maharashtra',
    isActive: true,
    isComingSoon: false,
  });
  const { isAuthenticated } = useAuth();

  const [selectedStudio, setSelectedStudio] = useState(null);
  const [selectedJam, setSelectedJam] = useState(null);
  const [selectedBand, setSelectedBand] = useState(null);
  const [selectedCafe, setSelectedCafe] = useState(null);
  const [selectedTutor, setSelectedTutor] = useState(null);
  const [isCreateJamOpen, setIsCreateJamOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const [currentAudioTrack, setCurrentAudioTrack] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (title, message) => {
    setToast({ title, message });
    setTimeout(() => setToast(null), 4500);
  };

  const handleBookingSuccess = (bookingInfo) => {
    setSelectedStudio(null);
    setSelectedBand(null);
    setSelectedCafe(null);
    setSelectedTutor(null);
    showToast('Confirmed! 🎸', `${bookingInfo.studioName || bookingInfo.title} updated.`);
  };

  const handleJamRsvpSuccess = (rsvpInfo) => {
    showToast('Jam Request Sent! 🥁', `Your application for ${rsvpInfo.jamTitle} was submitted.`);
  };

  const handleCreateJamSuccess = (newJam) => {
    showToast('Jam Published Live! ⚡', `"${newJam?.title || 'Your jam'}" is now open in Pune.`);
    setActiveTab('studio');
  };

  const handleAuthSuccess = (_user, message = 'Authenticated successfully! 🎸', nextTab = 'home') => {
    showToast('Welcome to Jammit! 🎸', message);
    setActiveTab(nextTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRequireAuth = () => {
    setSelectedStudio(null);
    setSelectedJam(null);
    setSelectedBand(null);
    setSelectedCafe(null);
    setSelectedTutor(null);
    setIsCreateJamOpen(false);
    setIsSearchOpen(false);
    showToast('Sign In Required', 'Please sign in with your Jammit email and password to continue.');
    setActiveTab('login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenMyBookings = () => {
    setSelectedStudio(null);
    setSelectedCafe(null);
    setSelectedTutor(null);
    navigateTo('profile');
  };

  const handleOpenHostJam = () => {
    if (!isAuthenticated) {
      handleRequireAuth();
      return;
    }
    setIsCreateJamOpen(true);
  };

  const navigateTo = (tab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#090807] text-[#f6f2ec] flex flex-col selection:bg-[#dfa06e]/30 selection:text-white relative">
      <div className="fixed inset-0 pointer-events-none z-0 subtle-wood-gradient opacity-60" />
      <div className="fixed top-0 right-1/4 w-96 h-96 bg-[#dfa06e]/5 rounded-full blur-[140px] pointer-events-none" />
      <div className="fixed bottom-1/4 left-10 w-80 h-80 bg-[#342419]/20 rounded-full blur-[120px] pointer-events-none" />

      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        selectedCity={selectedCity}
        setSelectedCity={setSelectedCity}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenCreateJam={handleOpenHostJam}
      />

      <main className="flex-1 relative z-10">
        {activeTab === 'home' && (
          <HomeView
            onNavigate={navigateTo}
            onSelectStudio={setSelectedStudio}
            onSelectJam={setSelectedJam}
            onSelectBand={setSelectedBand}
            onSelectCafe={setSelectedCafe}
            onPlaySample={setCurrentAudioTrack}
            selectedCity={selectedCity}
            onOpenCreateJam={handleOpenHostJam}
          />
        )}

        {activeTab === 'jam' && (
          <JamView
            onSelectStudio={setSelectedStudio}
            onPlaySample={setCurrentAudioTrack}
            selectedCity={selectedCity}
            setSelectedCity={setSelectedCity}
            onRequireAuth={handleRequireAuth}
          />
        )}

        {activeTab === 'studio' && (
          <StudioView
            onSelectJam={setSelectedJam}
            onOpenCreateJam={handleOpenHostJam}
            selectedCity={selectedCity}
          />
        )}

        {activeTab === 'learn' && (
          <LearnView
            onSelectTutor={setSelectedTutor}
            selectedCity={selectedCity}
            onRequireAuth={handleRequireAuth}
          />
        )}

        {activeTab === 'bands' && (
          <BandsView
            onSelectBand={setSelectedBand}
            onPlaySample={setCurrentAudioTrack}
            selectedCity={selectedCity}
            onRequireAuth={handleRequireAuth}
          />
        )}

        {activeTab === 'cafes' && (
          <CafesView
            onSelectCafe={setSelectedCafe}
            selectedCity={selectedCity}
            onRequireAuth={handleRequireAuth}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            onSelectJam={setSelectedJam}
            onNavigate={navigateTo}
          />
        )}

        {activeTab === 'complete-profile' && (
          <ProfileCompletionView
            onComplete={() => {
              showToast('Profile Complete! 🎸', 'Welcome to the Jammit Pune community.');
              navigateTo('home');
            }}
            onNavigate={navigateTo}
          />
        )}

        {activeTab === 'notifications' && <NotificationsView />}

        {activeTab === 'all-studios' && (
          <AllStudiosView
            onBack={() => navigateTo('home')}
            onSelectStudio={setSelectedStudio}
            onPlaySample={setCurrentAudioTrack}
            selectedCity={selectedCity}
            setSelectedCity={setSelectedCity}
          />
        )}

        {activeTab === 'login' && <LoginView onNavigate={navigateTo} onSuccess={handleAuthSuccess} />}
        {activeTab === 'register' && <RegisterView onNavigate={navigateTo} onSuccess={handleAuthSuccess} />}
        {activeTab === 'forgot-password' && <ForgotPasswordView onNavigate={navigateTo} onSuccess={handleAuthSuccess} />}
      </main>

      <Footer onNavClick={navigateTo} />

      {selectedStudio && (
        <StudioDetailModal
          studio={selectedStudio}
          onClose={() => setSelectedStudio(null)}
          onPlaySample={setCurrentAudioTrack}
          onBookingSuccess={handleBookingSuccess}
          onViewBookings={handleOpenMyBookings}
          onRequireAuth={handleRequireAuth}
        />
      )}

      {selectedJam && (
        <JamDetailModal
          jam={selectedJam}
          onClose={() => setSelectedJam(null)}
          onRsvpSuccess={handleJamRsvpSuccess}
          onRequireAuth={handleRequireAuth}
        />
      )}

      {selectedBand && (
        <BandDetailModal
          band={selectedBand}
          onClose={() => setSelectedBand(null)}
          onBookingSuccess={handleBookingSuccess}
          onRequireAuth={handleRequireAuth}
        />
      )}

      {selectedCafe && (
        <CafeDetailModal
          cafe={selectedCafe}
          onClose={() => setSelectedCafe(null)}
          onBookingSuccess={handleBookingSuccess}
          onViewBookings={handleOpenMyBookings}
          onRequireAuth={handleRequireAuth}
        />
      )}

      {selectedTutor && (
        <TutorDetailModal
          tutor={selectedTutor}
          onClose={() => setSelectedTutor(null)}
          onBookingSuccess={handleBookingSuccess}
          onRequireAuth={handleRequireAuth}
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

      {currentAudioTrack && (
        <AudioPlayerBar currentTrack={currentAudioTrack} onClose={() => setCurrentAudioTrack(null)} />
      )}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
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
