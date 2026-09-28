import React, { useState } from 'react';
import { X, Star, MapPin, CheckCircle2, Award, Calendar, Sparkles, BookOpen, Clock } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function TutorDetailModal({ tutor, onClose, onBookingSuccess }) {
  const [sessionType, setSessionType] = useState('1-on-1 In-Studio Session');
  const [selectedDay, setSelectedDay] = useState('This Saturday');
  const [isBooked, setIsBooked] = useState(false);

  if (!tutor) return null;

  const handleBookSession = () => {
    setIsBooked(true);
    try {
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 }, colors: ['#dfa06e', '#f6f2ec'] });
    } catch (e) {}

    setTimeout(() => {
      onBookingSuccess?.({
        title: `Trial Session with ${tutor.name}`,
        amount: `₹${tutor.pricePerSession}`,
        day: selectedDay,
        instrument: tutor.instrument
      });
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-2xl glass-modal rounded-3xl overflow-hidden border border-white/10 shadow-2xl p-6 sm:p-8 text-left my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-[#261f19] border border-white/15 text-white flex items-center justify-center transition-all cursor-pointer shadow-lg"
        >
          <X className="w-5 h-5" />
        </button>

        {isBooked ? (
          <div className="text-center py-8 space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#dfa06e] text-[#090807] flex items-center justify-center mx-auto shadow-xl">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-extrabold text-[#f6f2ec]">
              Masterclass Session Scheduled!
            </h3>
            <p className="text-sm text-[#b5aba0] max-w-md mx-auto">
              Your 1-on-1 session with <strong className="text-white">{tutor.name}</strong> for {tutor.instrument} on {selectedDay} is confirmed.
            </p>
            <button
              onClick={onClose}
              className="mt-4 px-8 py-2.5 rounded-full bg-[#dfa06e] text-[#090807] font-semibold text-xs hover:bg-[#e8b082] cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            
            {/* Header: Tutor Profile */}
            <div className="flex items-start gap-4">
              <div className="relative w-20 h-20 rounded-2xl overflow-hidden ring-2 ring-[#dfa06e]/40 shrink-0">
                <img src={tutor.avatar} alt={tutor.name} className="w-full h-full object-cover" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="text-xl sm:text-2xl font-bold text-[#f6f2ec]">{tutor.name}</h2>
                  <CheckCircle2 className="w-4 h-4 text-[#dfa06e]" />
                </div>
                <p className="text-xs text-[#dfa06e] font-semibold mt-0.5">{tutor.instrument}</p>
                <div className="flex items-center gap-2 mt-1 text-xs text-[#b5aba0]">
                  <div className="flex items-center gap-1 text-white">
                    <Star className="w-3.5 h-3.5 fill-[#dfa06e] text-[#dfa06e]" />
                    <span className="font-bold">{tutor.rating}</span>
                  </div>
                  <span>•</span>
                  <span>{tutor.experience}</span>
                  <span>•</span>
                  <span>{tutor.location}</span>
                </div>
              </div>
            </div>

            {/* Badges */}
            <div className="flex flex-wrap gap-2">
              {tutor.badges?.map((badge, idx) => (
                <span key={idx} className="text-xs font-medium bg-[#342419] border border-[#dfa06e]/30 px-3 py-1 rounded-full text-[#dfa06e] flex items-center gap-1">
                  <Award className="w-3 h-3" />
                  <span>{badge}</span>
                </span>
              ))}
            </div>

            {/* Bio */}
            <div className="p-4 rounded-2xl bg-[#14110e] border border-white/5">
              <span className="text-[10px] uppercase font-bold text-[#787067] block mb-1">Teaching Philosophy</span>
              <p className="text-xs text-[#b5aba0] leading-relaxed">{tutor.bio}</p>
            </div>

            {/* Curriculum Modules */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#787067] mb-2 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[#dfa06e]" />
                <span>Curriculum Modules Covered</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {tutor.curriculum.map((mod, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs text-[#f6f2ec] bg-[#14110e] p-2.5 rounded-xl border border-white/5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#dfa06e]" />
                    <span>{mod}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Day Selector */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#787067] block mb-2">
                Select Trial Day
              </label>
              <div className="grid grid-cols-3 gap-2">
                {['Tomorrow', 'This Saturday', 'Next Tuesday'].map((day) => (
                  <button
                    key={day}
                    onClick={() => setSelectedDay(day)}
                    className={`py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      selectedDay === day
                        ? 'bg-[#dfa06e] text-[#090807] border-[#dfa06e] font-bold'
                        : 'bg-[#14110e] text-[#b5aba0] border-white/10 hover:border-white/20'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

            {/* Pricing & CTA */}
            <div className="pt-4 border-t border-white/10 flex items-center justify-between">
              <div>
                <span className="text-xs text-[#787067] block">Session Fee (60 mins)</span>
                <span className="text-2xl font-extrabold text-[#dfa06e]">₹{tutor.pricePerSession}</span>
              </div>

              <button
                onClick={handleBookSession}
                className="px-8 py-3.5 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm shadow-xl shadow-[#dfa06e]/20 cursor-pointer"
              >
                Book 1-on-1 Trial
              </button>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
