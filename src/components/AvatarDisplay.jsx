import React from 'react';

export default function AvatarDisplay({
  photoUrl,
  avatarStyle = 'masculine',
  name = 'Musician',
  size = 'md',
  className = '',
}) {
  const sizeClasses = {
    xs: 'w-8 h-8',
    sm: 'w-9 h-9',
    md: 'w-12 h-12',
    lg: 'w-20 h-20',
    xl: 'w-28 h-28 sm:w-32 sm:h-32',
  }[size] || 'w-12 h-12';

  if (photoUrl) {
    return (
      <div className={`${sizeClasses} rounded-full overflow-hidden bg-[#14110e] shrink-0 ${className}`}>
        <img src={photoUrl} alt={name} className="w-full h-full object-cover" />
      </div>
    );
  }

  const isFeminine = avatarStyle === 'feminine';

  return (
    <div
      className={`${sizeClasses} rounded-full overflow-hidden bg-gradient-to-br from-[#261f19] via-[#1b1612] to-[#090807] border border-[#dfa06e]/30 flex items-center justify-center shrink-0 relative ${className}`}
      title={`${name} (${isFeminine ? 'Feminine' : 'Masculine'} Musician Avatar)`}
    >
      {/* Subtle animated acoustic halo */}
      <span className="absolute inset-1 rounded-full border border-[#dfa06e]/20 animate-pulse pointer-events-none" />

      {isFeminine ? (
        <svg viewBox="0 0 100 100" className="w-[88%] h-[88%]">
          <defs>
            <linearGradient id="jamFemBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#dfa06e" />
              <stop offset="100%" stopColor="#c5935f" />
            </linearGradient>
          </defs>
          {/* Long flowing hair silhouette */}
          <path
            d="M26 42 C24 22, 76 22, 74 42 L78 72 C70 76, 65 68, 63 58 L37 58 C35 68, 30 76, 22 72 Z"
            fill="#342419"
          />
          {/* Shoulders / outfit */}
          <path d="M22 92 C24 72, 76 72, 78 92 Z" fill="url(#jamFemBg)" opacity="0.9" />
          {/* Head */}
          <circle cx="50" cy="43" r="15" fill="#f6f2ec" />
          {/* Hair bangs */}
          <path d="M35 40 C38 26, 62 26, 65 40 C58 33, 42 33, 35 40 Z" fill="#342419" />
          {/* Headphones */}
          <path d="M33 43 A17 17 0 0 1 67 43" fill="none" stroke="#dfa06e" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="30" y="38" width="6" height="12" rx="3" fill="#dfa06e" />
          <rect x="64" y="38" width="6" height="12" rx="3" fill="#dfa06e" />
          {/* Subtle smile & eyes */}
          <circle cx="44" cy="44" r="1.7" fill="#221811" />
          <circle cx="56" cy="44" r="1.7" fill="#221811" />
          <path d="M46 50 Q50 53 54 50" fill="none" stroke="#c5935f" strokeWidth="1.8" strokeLinecap="round" />
          {/* Animated music note */}
          <g className="animate-bounce">
            <circle cx="80" cy="24" r="3" fill="#dfa06e" />
            <path d="M83 24 V13 L89 15" fill="none" stroke="#dfa06e" strokeWidth="2" strokeLinecap="round" />
          </g>
        </svg>
      ) : (
        <svg viewBox="0 0 100 100" className="w-[88%] h-[88%]">
          <defs>
            <linearGradient id="jamMascBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e8b082" />
              <stop offset="100%" stopColor="#c5935f" />
            </linearGradient>
          </defs>
          {/* Shoulders / jacket */}
          <path d="M20 92 C22 70, 78 70, 80 92 Z" fill="url(#jamMascBg)" opacity="0.9" />
          {/* Head */}
          <circle cx="50" cy="44" r="15" fill="#f6f2ec" />
          {/* Styled short hair */}
          <path d="M35 41 C34 25, 66 23, 65 41 C59 32, 41 32, 35 41 Z" fill="#221811" />
          {/* Studio headphones */}
          <path d="M33 44 A17 17 0 0 1 67 44" fill="none" stroke="#dfa06e" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="30" y="39" width="6" height="12" rx="3" fill="#dfa06e" />
          <rect x="64" y="39" width="6" height="12" rx="3" fill="#dfa06e" />
          {/* Eyes & smile */}
          <circle cx="44" cy="45" r="1.7" fill="#221811" />
          <circle cx="56" cy="45" r="1.7" fill="#221811" />
          <path d="M46 51 Q50 54 54 51" fill="none" stroke="#c5935f" strokeWidth="1.8" strokeLinecap="round" />
          {/* Guitar neck accent */}
          <g className="animate-pulse">
            <line x1="74" y1="78" x2="86" y2="62" stroke="#dfa06e" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="72" cy="80" r="4" fill="#342419" stroke="#dfa06e" strokeWidth="1.5" />
          </g>
        </svg>
      )}
    </div>
  );
}
