import React from 'react';
import { ArrowRight } from 'lucide-react';

export default function SectionHeader({ title, subtitle, onSeeAll, seeAllText = "See all →" }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 gap-2">
      <div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f6f2ec]">
          {title}
        </h2>
        {subtitle && (
          <p className="text-sm sm:text-base text-[#b5aba0] mt-1 font-normal">
            {subtitle}
          </p>
        )}
      </div>

      {onSeeAll && (
        <button
          onClick={onSeeAll}
          className="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#dfa06e] hover:text-[#e8b082] transition-colors cursor-pointer self-start sm:self-auto py-1"
        >
          <span>{seeAllText}</span>
        </button>
      )}
    </div>
  );
}
