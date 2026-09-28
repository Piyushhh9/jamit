import React, { useState } from 'react';
import { X, Sparkles, CheckCircle2, Music, Users, MapPin, Calendar } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function CreateJamModal({ isOpen, onClose, onCreateSuccess }) {
  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState('Indie Rock');
  const [lookingFor, setLookingFor] = useState(['Vocalist', 'Drummer']);
  const [venue, setVenue] = useState('Studio 101 Acoustic Lab');
  const [date, setDate] = useState('This Sunday, 7:00 PM');
  const [skillLevel, setSkillLevel] = useState('Intermediate');
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen) return null;

  const toggleInstrument = (inst) => {
    if (lookingFor.includes(inst)) {
      setLookingFor(lookingFor.filter(i => i !== inst));
    } else {
      setLookingFor([...lookingFor, inst]);
    }
  };

  const handlePostJam = (e) => {
    e.preventDefault();
    setIsSuccess(true);
    try {
      confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 }, colors: ['#dfa06e', '#f6f2ec'] });
    } catch (e) {}

    setTimeout(() => {
      onCreateSuccess?.({
        id: `jam-${Date.now()}`,
        title: title || 'Soulful Sunset Jam',
        host: {
          name: 'Piyush (You)',
          role: 'Lead Guitar / Host',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&auto=format&fit=crop',
          verified: true
        },
        location: 'Koregaon Park, Pune',
        venue: venue,
        date: date,
        genre: genre,
        lookingFor: lookingFor.map(inst => ({
          instrument: inst,
          icon: inst === 'Vocalist' ? '🎤' : inst === 'Drummer' ? '🥁' : inst === 'Bassist' ? '🎸' : '🎹',
          status: 'needed',
          count: 1
        })),
        currentSlots: 1,
        maxSlots: lookingFor.length + 1,
        skillLevel: skillLevel,
        description: 'New community jam hosted by Piyush. Looking for passionate musicians to collaborate and record ideas.',
        atmosphere: 'Creative • Friendly • Chill'
      });
      setIsSuccess(false);
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-xl glass-modal rounded-3xl overflow-hidden border border-white/10 shadow-2xl p-6 sm:p-8 text-left my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-[#261f19] border border-white/15 text-white flex items-center justify-center transition-all cursor-pointer shadow-lg"
        >
          <X className="w-5 h-5" />
        </button>

        {isSuccess ? (
          <div className="text-center py-8 space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#dfa06e] text-[#090807] flex items-center justify-center mx-auto shadow-xl">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-extrabold text-[#f6f2ec]">
              Jam Call Broadcasted!
            </h3>
            <p className="text-sm text-[#b5aba0] max-w-md mx-auto">
              Your jam session is now live in the community feed. Musicians nearby with matching instruments will receive a notification.
            </p>
          </div>
        ) : (
          <form onSubmit={handlePostJam} className="space-y-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#dfa06e] block">
                Host a Community Jam
              </span>
              <h2 className="text-2xl font-bold text-[#f6f2ec] mt-1">
                Find Musicians to Jam With
              </h2>
            </div>

            {/* Jam Title */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#787067] block mb-1.5">
                Jam Session Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Arctic Monkeys & Indie Covers Jam"
                className="w-full bg-[#14110e] border border-white/10 rounded-2xl px-4 py-2.5 text-sm text-[#f6f2ec] placeholder-[#787067] focus:outline-none focus:border-[#dfa06e]"
              />
            </div>

            {/* Genre & Skill Level */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[#787067] block mb-1.5">
                  Genre
                </label>
                <select
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  className="w-full bg-[#14110e] border border-white/10 rounded-2xl px-3 py-2.5 text-xs text-[#f6f2ec] focus:outline-none focus:border-[#dfa06e] cursor-pointer"
                >
                  <option value="Indie Rock">Indie / Alt-Rock</option>
                  <option value="Neo-Soul / Jazz">Neo-Soul / Jazz</option>
                  <option value="Bollywood Unplugged">Bollywood Unplugged</option>
                  <option value="Blues / Classic Rock">Blues / Classic Rock</option>
                  <option value="Prog-Metal">Prog-Metal / Djent</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[#787067] block mb-1.5">
                  Skill Level
                </label>
                <select
                  value={skillLevel}
                  onChange={(e) => setSkillLevel(e.target.value)}
                  className="w-full bg-[#14110e] border border-white/10 rounded-2xl px-3 py-2.5 text-xs text-[#f6f2ec] focus:outline-none focus:border-[#dfa06e] cursor-pointer"
                >
                  <option value="All Skill Levels Welcome">All Skill Levels Welcome</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced / Pro">Advanced / Pro</option>
                </select>
              </div>
            </div>

            {/* Looking For Instruments */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-[#787067] block mb-2">
                Who are you looking for? (Select instruments)
              </label>
              <div className="flex flex-wrap gap-2">
                {['Vocalist', 'Drummer', 'Bassist', 'Keyboardist', 'Saxophone', 'Violin', 'Rhythm Guitar'].map((inst) => {
                  const isSelected = lookingFor.includes(inst);
                  return (
                    <button
                      type="button"
                      key={inst}
                      onClick={() => toggleInstrument(inst)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#dfa06e] text-[#090807] border-[#dfa06e] font-bold'
                          : 'bg-[#14110e] text-[#b5aba0] border-white/10 hover:border-white/25'
                      }`}
                    >
                      {inst}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Venue & Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[#787067] block mb-1.5">
                  Venue / Studio
                </label>
                <input
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  className="w-full bg-[#14110e] border border-white/10 rounded-2xl px-3 py-2 text-xs text-[#f6f2ec] focus:outline-none focus:border-[#dfa06e]"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[#787067] block mb-1.5">
                  Date & Time
                </label>
                <input
                  type="text"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-[#14110e] border border-white/10 rounded-2xl px-3 py-2 text-xs text-[#f6f2ec] focus:outline-none focus:border-[#dfa06e]"
                />
              </div>
            </div>

            {/* Submit CTA */}
            <div className="pt-3">
              <button
                type="submit"
                className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm shadow-xl shadow-[#dfa06e]/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Publish Jam Listing</span>
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  );
}
