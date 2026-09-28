import React from 'react';
import { Star, MapPin, Award, CheckCircle2, ArrowRight } from 'lucide-react';

export default function TutorCard({ tutor, onSelect }) {
  return (
    <div
      onClick={() => onSelect(tutor)}
      className="group relative flex flex-col bg-[#14110e] border border-white/8 hover:border-[#dfa06e]/40 rounded-3xl p-5 transition-all duration-300 hover:shadow-2xl hover:shadow-black/80 hover:-translate-y-1.5 cursor-pointer select-none"
    >
      {/* Top: Instructor Avatar & Badges */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative w-14 h-14 rounded-2xl overflow-hidden ring-1 ring-[#dfa06e]/30 shrink-0">
            <img
              src={tutor.avatar}
              alt={tutor.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          </div>
          <div>
            <div className="flex items-center gap-1">
              <h3 className="text-base font-bold text-[#f6f2ec] group-hover:text-white">
                {tutor.name}
              </h3>
              <CheckCircle2 className="w-3.5 h-3.5 text-[#dfa06e] shrink-0" />
            </div>
            <p className="text-xs text-[#dfa06e] font-medium mt-0.5">
              {tutor.instrument}
            </p>
            <p className="text-[11px] text-[#787067]">
              {tutor.experience}
            </p>
          </div>
        </div>

        {/* Rating */}
        <div className="flex items-center gap-1 bg-[#1b1612] px-2.5 py-1 rounded-full border border-white/5 text-white text-xs font-semibold">
          <Star className="w-3.5 h-3.5 fill-[#dfa06e] text-[#dfa06e]" />
          <span>{tutor.rating}</span>
        </div>
      </div>

      {/* Bio / Specialty */}
      <p className="text-xs text-[#b5aba0] mt-4 line-clamp-2 leading-relaxed">
        {tutor.bio}
      </p>

      {/* Curriculum Highlights */}
      <div className="mt-3.5 flex flex-wrap gap-1.5">
        {tutor.curriculum.slice(0, 2).map((item, idx) => (
          <span
            key={idx}
            className="text-[10px] bg-white/5 border border-white/5 px-2 py-0.5 rounded-md text-[#b5aba0]"
          >
            {item}
          </span>
        ))}
        {tutor.curriculum.length > 2 && (
          <span className="text-[10px] bg-white/5 border border-white/5 px-1.5 py-0.5 rounded-md text-[#787067]">
            +{tutor.curriculum.length - 2} more
          </span>
        )}
      </div>

      {/* Location */}
      <div className="flex items-center gap-1.5 text-xs text-[#787067] mt-3">
        <MapPin className="w-3.5 h-3.5 text-[#787067] shrink-0" />
        <span className="truncate">{tutor.location}</span>
      </div>

      {/* Footer: Price & CTA */}
      <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between">
        <div>
          <span className="text-base font-extrabold text-[#dfa06e]">
            ₹{tutor.pricePerSession}
          </span>
          <span className="text-xs text-[#787067]"> / session</span>
        </div>

        <button
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#090807] bg-[#dfa06e] hover:bg-[#e8b082] px-3.5 py-1.5 rounded-full transition-all group-hover:scale-105 cursor-pointer shadow-sm"
        >
          <span>Book Session</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>

    </div>
  );
}
