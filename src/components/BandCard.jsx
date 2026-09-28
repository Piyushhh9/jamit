import React from 'react';
import { Star, MapPin, Users, Music, Play, ArrowRight } from 'lucide-react';

export default function BandCard({ band, onSelect, onPlaySample }) {
  return (
    <div
      onClick={() => onSelect(band)}
      className="group relative flex flex-col bg-[#14110e] border border-white/8 hover:border-[#dfa06e]/40 rounded-3xl overflow-hidden transition-all duration-300 hover:shadow-2xl hover:shadow-black/80 hover:-translate-y-1.5 cursor-pointer select-none"
    >
      {/* Band Cover Image */}
      <div className="relative aspect-[16/10] sm:aspect-[16/11] w-full overflow-hidden bg-[#1b1612]">
        <img
          src={band.image}
          alt={band.name}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
          loading="lazy"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-[#14110e] via-[#14110e]/30 to-transparent" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-white bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10 flex items-center gap-1">
            <Users className="w-3 h-3 text-[#dfa06e]" />
            <span>{band.members}-Piece Band</span>
          </span>

          <div className="flex items-center gap-1 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10 text-white text-xs font-semibold">
            <Star className="w-3.5 h-3.5 fill-[#dfa06e] text-[#dfa06e]" />
            <span>{band.rating}</span>
            <span className="text-[10px] text-[#b5aba0]">({band.reviewCount})</span>
          </div>
        </div>

        {/* Play Sample Button */}
        {band.audioTitle && onPlaySample && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onPlaySample({
                title: band.audioTitle,
                artist: band.name,
                type: 'Live Band Demo'
              });
            }}
            className="absolute bottom-3 right-3 w-9 h-9 rounded-full bg-[#dfa06e] text-[#090807] hover:bg-[#e8b082] flex items-center justify-center shadow-lg transition-transform hover:scale-110 cursor-pointer"
            title="Listen to Live Band Demo"
          >
            <Play className="w-4 h-4 fill-current ml-0.5" />
          </button>
        )}
      </div>

      {/* Card Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Location */}
          <div className="flex items-center gap-1.5 text-xs text-[#b5aba0]">
            <MapPin className="w-3.5 h-3.5 text-[#dfa06e] shrink-0" />
            <span className="truncate">{band.location}</span>
          </div>

          {/* Band Name */}
          <h3 className="text-lg font-bold text-[#f6f2ec] group-hover:text-white mt-1 line-clamp-1 transition-colors">
            {band.name}
          </h3>

          {/* Tagline */}
          <p className="text-xs text-[#787067] mt-1 line-clamp-2 leading-relaxed">
            {band.tagline}
          </p>

          {/* Genres Pills */}
          <div className="flex flex-wrap gap-1.5 mt-3">
            {band.genres.map((genre, idx) => (
              <span
                key={idx}
                className="text-[10px] bg-white/5 border border-white/5 px-2 py-0.5 rounded-md text-[#b5aba0]"
              >
                {genre}
              </span>
            ))}
          </div>
        </div>

        {/* Pricing & CTA */}
        <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between">
          <div>
            <span className="text-base font-extrabold text-[#dfa06e]">
              ₹{band.pricePerEvent.toLocaleString('en-IN')}
            </span>
            <span className="text-xs text-[#787067]"> / event</span>
          </div>

          <div className="flex items-center gap-1 text-xs font-semibold text-[#f6f2ec] group-hover:text-[#dfa06e] transition-colors">
            <span>View Band</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

      </div>
    </div>
  );
}
