import React, { useState } from 'react';
import { 
  X, 
  MapPin, 
  Calendar, 
  Clock, 
  Users, 
  Music, 
  MessageSquare, 
  CheckCircle2, 
  Sparkles,
  Send
} from 'lucide-react';
import confetti from 'canvas-confetti';

export default function JamDetailModal({ jam, onClose, onRsvpSuccess }) {
  const [selectedInstrument, setSelectedInstrument] = useState('');
  const [message, setMessage] = useState('');
  const [isJoined, setIsJoined] = useState(false);

  if (!jam) return null;

  const handleJoinJam = () => {
    setIsJoined(true);
    try {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#dfa06e', '#f6f2ec', '#c5935f']
      });
    } catch (e) {}

    setTimeout(() => {
      onRsvpSuccess?.({
        jamTitle: jam.title,
        host: jam.host.name,
        instrument: selectedInstrument || 'Guitar',
        date: jam.date,
        venue: jam.venue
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

        {isJoined ? (
          <div className="text-center py-8 space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#dfa06e] text-[#090807] flex items-center justify-center mx-auto shadow-xl">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-extrabold text-[#f6f2ec]">
              You're on the Jam Roster!
            </h3>
            <p className="text-sm text-[#b5aba0] max-w-md mx-auto">
              Your request to jam as <strong className="text-white">{selectedInstrument || 'Musician'}</strong> has been sent to {jam.host.name}. We’ve added this to your Profile Jams feed.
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
            
            {/* Header: Host & Genre */}
            <div className="flex items-center justify-between gap-4 pr-8">
              <div className="flex items-center gap-3">
                <img
                  src={jam.host.avatar}
                  alt={jam.host.name}
                  className="w-12 h-12 rounded-full object-cover ring-2 ring-[#dfa06e]"
                />
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-[#f6f2ec]">{jam.host.name}</span>
                    {jam.host.verified && <CheckCircle2 className="w-3.5 h-3.5 text-[#dfa06e]" />}
                  </div>
                  <span className="text-xs text-[#787067]">{jam.host.role}</span>
                </div>
              </div>

              <span className="text-xs font-semibold text-[#dfa06e] bg-[#dfa06e]/10 border border-[#dfa06e]/20 px-3 py-1 rounded-full">
                {jam.genre}
              </span>
            </div>

            {/* Jam Title */}
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#f6f2ec]">
                {jam.title}
              </h2>
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#b5aba0] mt-2">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#dfa06e]" />
                  <span>{jam.date}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#dfa06e]" />
                  <span>{jam.venue}, {jam.location}</span>
                </div>
                <div className="flex items-center gap-1.5 text-[#dfa06e]">
                  <Users className="w-3.5 h-3.5" />
                  <span>{jam.currentSlots} of {jam.maxSlots} Slots Filled</span>
                </div>
              </div>
            </div>

            {/* Jam Atmosphere & Description */}
            <div className="p-4 rounded-2xl bg-[#14110e] border border-white/5 space-y-2">
              <span className="text-[10px] uppercase font-bold tracking-wider text-[#dfa06e] block">
                Session Vibe: {jam.atmosphere}
              </span>
              <p className="text-xs text-[#b5aba0] leading-relaxed">
                {jam.description}
              </p>
            </div>

            {/* Reference Tracks / Setlist */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#787067] mb-2 flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-[#dfa06e]" />
                <span>Reference Tracks / Inspiration</span>
              </h4>
              <div className="flex flex-wrap gap-2">
                {jam.referenceTracks?.map((track, idx) => (
                  <span key={idx} className="text-xs bg-[#14110e] border border-white/10 px-3 py-1 rounded-xl text-[#f6f2ec]">
                    🎵 {track}
                  </span>
                ))}
              </div>
            </div>

            {/* Select Instrument to Join As */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#787067] block mb-2">
                Join this Jam As:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {jam.lookingFor.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => item.status === 'needed' && setSelectedInstrument(item.instrument)}
                    disabled={item.status !== 'needed'}
                    className={`p-3 rounded-2xl text-xs font-semibold flex flex-col items-center gap-1 border transition-all ${
                      selectedInstrument === item.instrument
                        ? 'bg-[#dfa06e] text-[#090807] border-[#dfa06e] shadow-md shadow-[#dfa06e]/20'
                        : item.status === 'needed'
                        ? 'bg-[#14110e] text-[#f6f2ec] border-white/10 hover:border-[#dfa06e]/50 cursor-pointer'
                        : 'bg-white/5 text-[#787067] border-transparent opacity-40 cursor-not-allowed'
                    }`}
                  >
                    <span className="text-lg">{item.icon}</span>
                    <span>{item.instrument}</span>
                    <span className="text-[9px] uppercase tracking-wider">
                      {item.status === 'needed' ? 'OPEN' : 'FILLED'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Note to Host */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#787067] block mb-2">
                Message to {jam.host.name} (Optional)
              </label>
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="e.g., 'Hey, I've got my pedalboard ready, excited to jam!'"
                className="w-full bg-[#14110e] border border-white/10 rounded-2xl px-4 py-2.5 text-xs text-[#f6f2ec] placeholder-[#787067] focus:outline-none focus:border-[#dfa06e]"
              />
            </div>

            {/* Action */}
            <button
              onClick={handleJoinJam}
              className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm transition-all shadow-xl shadow-[#dfa06e]/20 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Confirm Jam RSVP</span>
            </button>

          </div>
        )}

      </div>
    </div>
  );
}
