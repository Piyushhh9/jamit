import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, X, Disc3 } from 'lucide-react';

export default function AudioPlayerBar({ currentTrack, onClose }) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(30);
  const audioRef = useRef(null);

  useEffect(() => {
    if (currentTrack) {
      setIsPlaying(true);
      setProgress(0);
    }
  }, [currentTrack]);

  useEffect(() => {
    let interval;
    if (isPlaying) {
      interval = setInterval(() => {
        setProgress((prev) => (prev >= 100 ? 0 : prev + 1.2));
      }, 300);
    }
    return () => clearInterval(interval);
  }, [isPlaying]);

  if (!currentTrack) return null;

  return (
    <div className="fixed bottom-6 right-6 left-6 md:left-auto md:w-[460px] z-50 animate-in fade-in slide-in-from-bottom-5 duration-300">
      <div className="glass-modal rounded-2xl p-4 border border-[#dfa06e]/30 shadow-2xl shadow-black/80 flex items-center gap-4 relative overflow-hidden backdrop-blur-2xl">
        {/* Subtle background glow */}
        <div className="absolute -right-10 -bottom-10 w-32 h-32 bg-[#dfa06e]/15 rounded-full blur-2xl pointer-events-none" />
        
        {/* Vinyl / Disc icon with spinning animation */}
        <div className="relative shrink-0">
          <div className={`w-12 h-12 rounded-xl bg-[#231914] border border-[#dfa06e]/40 flex items-center justify-center text-[#dfa06e] shadow-md ${isPlaying ? 'animate-spin-slow' : ''}`}>
            <Disc3 className="w-7 h-7" />
          </div>
          {isPlaying && (
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#dfa06e] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-[#dfa06e]"></span>
            </span>
          )}
        </div>

        {/* Track details & soundwave */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-semibold tracking-wider text-[#dfa06e] bg-[#dfa06e]/10 px-2 py-0.5 rounded-full border border-[#dfa06e]/20">
              {currentTrack.type || 'Acoustic Sample'}
            </span>
            <div className="flex items-center gap-0.5 h-3">
              <span className={`w-0.5 bg-[#dfa06e] rounded-full ${isPlaying ? 'soundwave-bar-1' : 'h-1'}`} />
              <span className={`w-0.5 bg-[#dfa06e] rounded-full ${isPlaying ? 'soundwave-bar-2' : 'h-2'}`} />
              <span className={`w-0.5 bg-[#dfa06e] rounded-full ${isPlaying ? 'soundwave-bar-3' : 'h-1'}`} />
              <span className={`w-0.5 bg-[#dfa06e] rounded-full ${isPlaying ? 'soundwave-bar-4' : 'h-2'}`} />
            </div>
          </div>
          
          <h4 className="text-sm font-medium text-[#f6f2ec] truncate mt-1">
            {currentTrack.title || 'Studio Acoustic Profile Demo'}
          </h4>
          <p className="text-xs text-[#b5aba0] truncate">
            {currentTrack.artist || currentTrack.name || 'Live Room Session'}
          </p>

          {/* Progress bar */}
          <div className="w-full bg-white/10 h-1 rounded-full mt-2 overflow-hidden">
            <div 
              className="bg-gradient-to-r from-[#c5935f] to-[#dfa06e] h-full rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="w-9 h-9 rounded-full bg-[#dfa06e] text-[#090807] hover:bg-[#e8b082] transition-colors flex items-center justify-center cursor-pointer shadow-md font-bold"
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
          </button>

          <button
            onClick={() => setIsMuted(!isMuted)}
            className="p-2 text-[#b5aba0] hover:text-white transition-colors cursor-pointer"
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            onClick={onClose}
            className="p-2 text-[#787067] hover:text-white transition-colors cursor-pointer"
            title="Close Preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
