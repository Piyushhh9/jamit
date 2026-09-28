import React, { useRef, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function HorizontalCarousel({ 
  children, 
  filterChips = [], 
  activeFilter = null, 
  onFilterChange = () => {} 
}) {
  const scrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setCanScrollLeft(scrollLeft > 10);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
    }
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, [children]);

  const handleScroll = (direction) => {
    if (scrollRef.current) {
      const { clientWidth } = scrollRef.current;
      const scrollAmount = direction === 'left' ? -clientWidth * 0.75 : clientWidth * 0.75;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  return (
    <div className="relative group/carousel">
      {/* Optional Filter Chips */}
      {filterChips && filterChips.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-2 no-scrollbar">
          {filterChips.map((chip) => {
            const isActive = activeFilter === chip;
            return (
              <button
                key={chip}
                onClick={() => onFilterChange(chip)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all duration-200 cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#dfa06e] text-[#090807] font-semibold shadow-md shadow-[#dfa06e]/20'
                    : 'bg-[#14110e] text-[#b5aba0] hover:text-[#f6f2ec] border border-white/5 hover:border-white/15'
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>
      )}

      {/* Navigation Buttons (Left / Right Arrows) */}
      {canScrollLeft && (
        <button
          onClick={() => handleScroll('left')}
          className="absolute -left-3 sm:-left-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-[#1b1612]/90 hover:bg-[#261f19] border border-white/15 hover:border-[#dfa06e] text-[#f6f2ec] flex items-center justify-center shadow-2xl backdrop-blur-xl transition-all duration-200 hover:scale-110 cursor-pointer"
          aria-label="Scroll left"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      )}

      {canScrollRight && (
        <button
          onClick={() => handleScroll('right')}
          className="absolute -right-3 sm:-right-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-[#1b1612]/90 hover:bg-[#261f19] border border-white/15 hover:border-[#dfa06e] text-[#f6f2ec] flex items-center justify-center shadow-2xl backdrop-blur-xl transition-all duration-200 hover:scale-110 cursor-pointer"
          aria-label="Scroll right"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      )}

      {/* Horizontal Carousel Track with Peek Effect */}
      <div
        ref={scrollRef}
        onScroll={checkScroll}
        className="flex gap-4 sm:gap-6 overflow-x-auto pb-4 pt-1 px-1 no-scrollbar scroll-smooth snap-x snap-mandatory"
        style={{ scrollPaddingLeft: '1rem' }}
      >
        {React.Children.map(children, (child) => (
          <div className="shrink-0 w-[82vw] sm:w-[360px] md:w-[380px] lg:w-[400px] snap-start">
            {child}
          </div>
        ))}
      </div>
    </div>
  );
}
