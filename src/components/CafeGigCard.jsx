import React from 'react';
import { Star, MapPin, Clock, Coffee, Sparkles, Utensils, ArrowRight } from 'lucide-react';

export default function CafeGigCard({ cafe, onSelect }) {
  return (
    <div
      onClick={() => onSelect(cafe)}
      className="group relative flex flex-col bg-[#14110e] border border-white/8 hover:border-[#dfa06e]/40 rounded-3xl overflow-hidden transition-all duration-300 hover:shadow-2xl hover:shadow-black/80 hover:-translate-y-1.5 cursor-pointer select-none"
    >
      {/* Warm Café Image */}
      <div className="relative aspect-[16/10] sm:aspect-[16/11] w-full overflow-hidden bg-[#1b1612]">
        <img
          src={cafe.image}
          alt={cafe.name}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out brightness-90"
          loading="lazy"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-[#14110e] via-[#14110e]/30 to-transparent" />

        {/* Live Gig Time Badge */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
          <span className="text-[11px] font-semibold text-[#f6f2ec] bg-[#342419]/90 backdrop-blur-md px-3 py-1 rounded-full border border-[#dfa06e]/30 flex items-center gap-1.5 shadow-md">
            <span className="w-2 h-2 rounded-full bg-[#dfa06e] animate-ping" />
            <span>{cafe.time}</span>
          </span>

          <div className="flex items-center gap-1 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10 text-white text-xs font-semibold">
            <Star className="w-3.5 h-3.5 fill-[#dfa06e] text-[#dfa06e]" />
            <span>{cafe.rating}</span>
          </div>
        </div>

        {/* Performer Overlay Pill */}
        <div className="absolute bottom-3 left-3 right-3">
          <div className="bg-black/70 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10 text-xs text-[#f6f2ec] flex items-center justify-between">
            <span className="text-[11px] text-[#dfa06e] font-medium">Tonight:</span>
            <span className="text-xs font-semibold truncate ml-1">{cafe.performer}</span>
          </div>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Location */}
          <div className="flex items-center gap-1.5 text-xs text-[#b5aba0]">
            <MapPin className="w-3.5 h-3.5 text-[#dfa06e] shrink-0" />
            <span className="truncate">{cafe.location}</span>
          </div>

          {/* Café Name */}
          <h3 className="text-lg font-bold text-[#f6f2ec] group-hover:text-white mt-1 line-clamp-1 transition-colors">
            {cafe.name}
          </h3>

          {/* Event Title */}
          <p className="text-xs font-medium text-[#dfa06e] mt-1">
            {cafe.eventTitle}
          </p>

          {/* Vibe description */}
          <p className="text-xs text-[#787067] mt-1.5 line-clamp-2 leading-relaxed">
            {cafe.vibe}
          </p>
        </div>

        {/* Pricing & CTA */}
        <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between">
          <div>
            <span className="text-sm font-extrabold text-[#dfa06e]">
              {cafe.price}
            </span>
          </div>

          <button
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#090807] bg-[#dfa06e] hover:bg-[#e8b082] px-3.5 py-1.5 rounded-full transition-all group-hover:scale-105 cursor-pointer shadow-sm"
          >
            <span>Book Table</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

      </div>
    </div>
  );
}
