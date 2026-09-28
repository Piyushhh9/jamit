import React from 'react';
import { Sparkles, Heart, Disc3 } from 'lucide-react';

export default function Footer({ onNavClick }) {
  return (
    <footer className="mt-24 border-t border-white/8 bg-[#090807] text-[#b5aba0] text-xs pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-12">
          
          {/* Brand Col */}
          <div className="col-span-2 space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#dfa06e] to-[#342419] p-0.5 flex items-center justify-center">
                <span className="font-bold text-xs text-[#090807] font-serif">J</span>
              </div>
              <span className="text-lg font-bold tracking-tight text-[#f6f2ec]">JAMIT</span>
            </div>
            <p className="text-xs text-[#787067] max-w-sm leading-relaxed">
              The premier music-tech ecosystem built for musicians, sound engineers, bandleaders, and live music lovers. Book studios, discover jam partners, and experience pure sound.
            </p>
            <div className="flex items-center gap-2 text-[11px] text-[#dfa06e]">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Studio booking network online in 5 cities</span>
            </div>
          </div>

          {/* Discovery Col */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#f6f2ec]">Discovery</h4>
            <ul className="space-y-2">
              <li><button onClick={() => onNavClick('jam')} className="hover:text-[#dfa06e] transition-colors cursor-pointer">Book Studios</button></li>
              <li><button onClick={() => onNavClick('studio')} className="hover:text-[#dfa06e] transition-colors cursor-pointer">Find Open Jams</button></li>
              <li><button onClick={() => onNavClick('all-studios')} className="hover:text-[#dfa06e] transition-colors cursor-pointer">All Recording Spaces</button></li>
              <li><button onClick={() => onNavClick('home')} className="hover:text-[#dfa06e] transition-colors cursor-pointer">Cafés with Live Gigs</button></li>
            </ul>
          </div>

          {/* Community Col */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#f6f2ec]">Musicians</h4>
            <ul className="space-y-2">
              <li><button onClick={() => onNavClick('learn')} className="hover:text-[#dfa06e] transition-colors cursor-pointer">Master Tutors</button></li>
              <li><button onClick={() => onNavClick('profile')} className="hover:text-[#dfa06e] transition-colors cursor-pointer">Musician Hub</button></li>
              <li><button onClick={() => onNavClick('home')} className="hover:text-[#dfa06e] transition-colors cursor-pointer">Book Live Bands</button></li>
              <li><span className="text-[#787067]">Gear Rentals (Coming)</span></li>
            </ul>
          </div>

          {/* Cities Col */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#f6f2ec]">Locations</h4>
            <ul className="space-y-2 text-[#787067]">
              <li>Pune (Koregaon Park, Kothrud)</li>
              <li>Mumbai (Bandra West, Juhu)</li>
              <li>Bengaluru (Indiranagar, Koramangala)</li>
              <li>Delhi NCR (Hauz Khas)</li>
              <li>Goa (Anjuna, Assagao)</li>
            </ul>
          </div>

        </div>

        {/* Bottom copyright & attribution */}
        <div className="pt-8 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#787067]">
          <p>© {new Date().getFullYear()} JAMIT Technologies Inc. Designed with Apple & Instagram minimalist luxury principles.</p>
          <div className="flex items-center gap-4">
            <span className="hover:text-[#b5aba0] cursor-pointer">Privacy</span>
            <span>•</span>
            <span className="hover:text-[#b5aba0] cursor-pointer">Studio Terms</span>
            <span>•</span>
            <span className="hover:text-[#b5aba0] cursor-pointer">Acoustic Standards</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
