import React from 'react';
import { Users, MapPin, Calendar, Clock, Sparkles, CheckCircle2, ArrowRight } from 'lucide-react';

export default function JamCard({ jam, onSelect }) {
  const neededInstruments = jam.lookingFor.filter(item => item.status === 'needed');

  return (
    <div
      onClick={() => onSelect(jam)}
      className="group relative flex flex-col bg-[#14110e] border border-white/8 hover:border-[#dfa06e]/40 rounded-3xl p-5 transition-all duration-300 hover:shadow-2xl hover:shadow-black/80 hover:-translate-y-1.5 cursor-pointer select-none"
    >
      {/* Top: Host info & Status */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative w-9 h-9 rounded-full overflow-hidden shrink-0 ring-1 ring-[#dfa06e]/40">
            <img
              src={jam.host.avatar}
              alt={jam.host.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span className="text-xs font-semibold text-[#f6f2ec] truncate">{jam.host.name}</span>
              {jam.host.verified && (
                <CheckCircle2 className="w-3 h-3 text-[#dfa06e] shrink-0" />
              )}
            </div>
            <span className="text-[10px] text-[#787067] block truncate">{jam.host.role}</span>
          </div>
        </div>

        {/* Genre Pill */}
        <span className="text-[10px] font-semibold text-[#dfa06e] bg-[#dfa06e]/10 border border-[#dfa06e]/20 px-2.5 py-0.5 rounded-full whitespace-nowrap">
          {jam.genre}
        </span>
      </div>

      {/* Jam Title */}
      <h3 className="text-base font-bold text-[#f6f2ec] group-hover:text-white mt-4 line-clamp-1 transition-colors">
        {jam.title}
      </h3>

      {/* Date, Time & Venue */}
      <div className="space-y-1 mt-2 text-xs text-[#b5aba0]">
        <div className="flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-[#dfa06e] shrink-0" />
          <span className="truncate">{jam.date}</span>
        </div>
        <div className="flex items-center gap-1.5 text-[#787067]">
          <MapPin className="w-3.5 h-3.5 text-[#787067] shrink-0" />
          <span className="truncate">{jam.location} • {jam.venue}</span>
        </div>
      </div>

      {/* Looking For Section */}
      <div className="mt-4 p-3 rounded-2xl bg-[#1b1612] border border-white/5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] uppercase font-bold tracking-wider text-[#787067]">
            Looking For:
          </span>
          <span className="text-[10px] text-[#dfa06e] font-medium">
            {jam.currentSlots}/{jam.maxSlots} Joined
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {jam.lookingFor.map((item, idx) => (
            <span
              key={idx}
              className={`text-xs px-2.5 py-1 rounded-xl flex items-center gap-1 font-medium transition-all ${
                item.status === 'needed'
                  ? 'bg-[#dfa06e]/15 text-[#dfa06e] border border-[#dfa06e]/30 animate-pulse'
                  : 'bg-white/5 text-[#787067] line-through border border-white/5'
              }`}
            >
              <span>{item.icon}</span>
              <span>{item.instrument}</span>
              {item.status === 'needed' && <span className="text-[9px] font-bold text-[#e8b082] ml-0.5">OPEN</span>}
            </span>
          ))}
        </div>
      </div>

      {/* Description Snippet */}
      <p className="text-xs text-[#787067] mt-3 line-clamp-2 leading-relaxed">
        {jam.description}
      </p>

      {/* Footer: Action Button */}
      <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between">
        <span className="text-[11px] text-[#b5aba0] font-medium">
          {jam.skillLevel}
        </span>

        <button
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#090807] bg-[#dfa06e] hover:bg-[#e8b082] px-3.5 py-1.5 rounded-full transition-all group-hover:scale-105 cursor-pointer shadow-sm"
        >
          <span>View Jam</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>

    </div>
  );
}
