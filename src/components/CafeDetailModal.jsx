import React, { useState } from 'react';
import { X, Star, MapPin, Clock, Coffee, Utensils, Users, CheckCircle2, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function CafeDetailModal({ cafe, onClose, onBookingSuccess }) {
  const [guests, setGuests] = useState(2);
  const [isReserved, setIsReserved] = useState(false);

  if (!cafe) return null;

  const handleReserve = () => {
    setIsReserved(true);
    try {
      confetti({ particleCount: 60, spread: 50, origin: { y: 0.6 }, colors: ['#dfa06e', '#342419', '#f6f2ec'] });
    } catch (e) {}

    setTimeout(() => {
      onBookingSuccess?.({
        title: `Table for ${guests} at ${cafe.name}`,
        time: cafe.time,
        amount: cafe.price,
        location: cafe.location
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

        {isReserved ? (
          <div className="text-center py-8 space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#dfa06e] text-[#090807] flex items-center justify-center mx-auto shadow-xl">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-extrabold text-[#f6f2ec]">
              Table Reserved at {cafe.name}!
            </h3>
            <p className="text-sm text-[#b5aba0] max-w-md mx-auto">
              Your table for {guests} on {cafe.time} is confirmed. Enjoy the acoustic performance and specialty coffee!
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
            
            <div className="relative aspect-[16/9] rounded-2xl overflow-hidden bg-[#14110e]">
              <img src={cafe.image} alt={cafe.name} className="w-full h-full object-cover brightness-90" />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#dfa06e] bg-[#342419]/90 px-3 py-1 rounded-full border border-[#dfa06e]/30">
                  {cafe.time}
                </span>
                <h2 className="text-2xl font-bold text-white mt-2">{cafe.name}</h2>
                <p className="text-xs text-[#b5aba0] mt-0.5">{cafe.location}</p>
              </div>
            </div>

            {/* Event & Performer Info */}
            <div className="p-4 rounded-2xl bg-[#14110e] border border-white/5 space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#dfa06e] block">
                {cafe.eventTitle}
              </span>
              <p className="text-sm text-[#f6f2ec] font-semibold">
                Live Performance: {cafe.performer}
              </p>
              <p className="text-xs text-[#b5aba0]">
                {cafe.vibe}
              </p>
            </div>

            {/* Special Perks & Cuisine */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-2xl bg-[#14110e] border border-white/5">
                <span className="text-[10px] uppercase font-bold text-[#787067] block">Cuisine & Drinks</span>
                <span className="text-[#f6f2ec] font-medium mt-1 block">{cafe.cuisine}</span>
              </div>
              <div className="p-3 rounded-2xl bg-[#14110e] border border-white/5">
                <span className="text-[10px] uppercase font-bold text-[#787067] block">Complimentary Special</span>
                <span className="text-[#dfa06e] font-medium mt-1 block">{cafe.specialOffer}</span>
              </div>
            </div>

            {/* Guests Selector */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#787067] block mb-2">
                Number of Guests
              </label>
              <div className="flex gap-2">
                {[1, 2, 4, 6].map((num) => (
                  <button
                    key={num}
                    onClick={() => setGuests(num)}
                    className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                      guests === num
                        ? 'bg-[#dfa06e] text-[#090807] border-[#dfa06e]'
                        : 'bg-[#14110e] text-[#b5aba0] border-white/10 hover:border-white/20'
                    }`}
                  >
                    {num} {num === 1 ? 'Guest' : 'Guests'}
                  </button>
                ))}
              </div>
            </div>

            {/* Reservation CTA */}
            <div className="pt-4 border-t border-white/10 flex items-center justify-between">
              <div>
                <span className="text-xs text-[#787067] block">Cover Charge</span>
                <span className="text-lg font-extrabold text-[#dfa06e]">{cafe.price}</span>
              </div>

              <button
                onClick={handleReserve}
                className="px-8 py-3 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm shadow-xl shadow-[#dfa06e]/20 cursor-pointer"
              >
                Reserve Table Now
              </button>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
