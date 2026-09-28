import React, { useState } from 'react';
import { X, Star, MapPin, Users, Volume2, CheckCircle2, Sparkles, Calendar, Music } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function BandDetailModal({ band, onClose, onPlaySample, onBookingSuccess }) {
  const [eventType, setEventType] = useState('Private Music Gig / Club Night');
  const [eventDate, setEventDate] = useState('Next Month');
  const [isSubmitted, setIsSubmitted] = useState(false);

  if (!band) return null;

  const handleSubmitInquiry = () => {
    setIsSubmitted(true);
    try {
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 }, colors: ['#dfa06e', '#f6f2ec'] });
    } catch (e) {}

    setTimeout(() => {
      onBookingSuccess?.({
        title: `Live Gig Booking with ${band.name}`,
        amount: `₹${band.pricePerEvent.toLocaleString('en-IN')}`,
        eventType: eventType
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

        {isSubmitted ? (
          <div className="text-center py-8 space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#dfa06e] text-[#090807] flex items-center justify-center mx-auto shadow-xl">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-extrabold text-[#f6f2ec]">
              Band Booking Inquiry Sent!
            </h3>
            <p className="text-sm text-[#b5aba0] max-w-md mx-auto">
              {band.name}'s band manager has received your gig request. You'll receive their performance rider & technical specs shortly.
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
            
            {/* Band Image & Header */}
            <div className="relative aspect-[16/9] rounded-2xl overflow-hidden bg-[#14110e]">
              <img src={band.image} alt={band.name} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
              
              <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-white">{band.name}</h2>
                  <p className="text-xs text-[#dfa06e] mt-0.5">{band.tagline}</p>
                </div>

                {band.audioTitle && onPlaySample && (
                  <button
                    onClick={() => onPlaySample({
                      title: band.audioTitle,
                      artist: band.name,
                      type: 'Live Band Demo'
                    })}
                    className="flex items-center gap-1.5 bg-[#dfa06e] text-[#090807] px-3 py-1.5 rounded-full text-xs font-bold shadow-lg hover:scale-105 transition-transform cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Play Live Demo</span>
                  </button>
                )}
              </div>
            </div>

            {/* Band Meta */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-2xl bg-[#14110e] border border-white/5">
                <span className="text-[10px] uppercase text-[#787067] block">Members</span>
                <span className="text-sm font-bold text-[#f6f2ec]">{band.members}-Piece</span>
              </div>
              <div className="p-3 rounded-2xl bg-[#14110e] border border-white/5">
                <span className="text-[10px] uppercase text-[#787067] block">Rating</span>
                <span className="text-sm font-bold text-[#dfa06e]">★ {band.rating}</span>
              </div>
              <div className="p-3 rounded-2xl bg-[#14110e] border border-white/5">
                <span className="text-[10px] uppercase text-[#787067] block">Gigs Played</span>
                <span className="text-sm font-bold text-[#f6f2ec]">{band.eventsPlayed}+</span>
              </div>
            </div>

            {/* Member Roster & Bio */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#787067] mb-2">Band Lineup</h4>
              <div className="flex flex-wrap gap-2">
                {band.memberList?.map((mem, idx) => (
                  <span key={idx} className="text-xs bg-[#14110e] border border-white/10 px-3 py-1 rounded-xl text-[#b5aba0]">
                    {mem}
                  </span>
                ))}
              </div>
            </div>

            {/* Setlist Samples */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#787067] mb-2">Popular Setlist Tracks</h4>
              <div className="flex flex-wrap gap-2">
                {band.setlist?.map((track, idx) => (
                  <span key={idx} className="text-xs bg-white/5 border border-white/5 px-2.5 py-1 rounded-lg text-[#dfa06e]">
                    🎵 {track}
                  </span>
                ))}
              </div>
            </div>

            {/* Event Booking Rate & Form */}
            <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <span className="text-xs text-[#787067] block">Standard Gig Fee</span>
                <span className="text-2xl font-extrabold text-[#dfa06e]">
                  ₹{band.pricePerEvent.toLocaleString('en-IN')}
                </span>
                <span className="text-xs text-[#787067]"> / event</span>
              </div>

              <button
                onClick={handleSubmitInquiry}
                className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm shadow-xl shadow-[#dfa06e]/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Book Band for Event</span>
              </button>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
