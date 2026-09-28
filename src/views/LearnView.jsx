import React, { useState } from 'react';
import { Search, GraduationCap, Star, Award, CheckCircle2, BookOpen } from 'lucide-react';
import TutorCard from '../components/TutorCard';
import { TUTORS } from '../data/mockData';

export default function LearnView({ onSelectTutor }) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = ['All', 'Guitar', 'Piano', 'Vocals', 'Drums', 'Bass', 'Music Production'];

  const filteredTutors = TUTORS.filter((tutor) => {
    const matchesCategory = selectedCategory === 'All' || tutor.category === selectedCategory;
    const matchesSearch = tutor.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tutor.instrument.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tutor.genres.some(g => g.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesCategory && matchesSearch;
  });

  return (
    <div className="pt-28 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-left">
      {/* Header */}
      <div className="mb-10">
        <span className="text-xs font-bold uppercase tracking-widest text-[#dfa06e] bg-[#dfa06e]/10 px-3 py-1 rounded-full border border-[#dfa06e]/20">
          Master Tutors & Mentorship
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-[#f6f2ec] tracking-tight mt-3">
          Learn from the Masters.
        </h1>
        <p className="text-sm sm:text-base text-[#b5aba0] mt-2 max-w-2xl font-normal">
          1-on-1 personalized mentorship in world-class acoustic spaces and online. Master technique, stage presence, and music production.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-card rounded-3xl p-5 mb-10 border border-white/10 shadow-xl space-y-4">
        {/* Search */}
        <div className="flex items-center gap-3 bg-[#14110e] border border-white/10 rounded-2xl px-4 py-2.5">
          <Search className="w-4 h-4 text-[#787067] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tutor by name, instrument, or genre (e.g., 'Fingerstyle', 'Vocals', 'Berklee')..."
            className="w-full bg-transparent text-xs sm:text-sm text-[#f6f2ec] placeholder-[#787067] focus:outline-none"
          />
        </div>

        {/* Categories Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pt-1 no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#dfa06e] text-[#090807] font-bold shadow-md shadow-[#dfa06e]/20'
                  : 'bg-[#14110e] text-[#b5aba0] hover:text-white border border-white/5'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Tutors Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTutors.map((tutor) => (
          <TutorCard
            key={tutor.id}
            tutor={tutor}
            onSelect={onSelectTutor}
          />
        ))}
      </div>

      {/* Masterclass Guarantee Banner */}
      <div className="mt-16 rounded-3xl glass-card p-6 sm:p-8 border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-[#f6f2ec]">Want to teach on JAMIT?</h3>
          <p className="text-xs text-[#b5aba0]">Join our certified network of studio tutors and reach passionate students in your city.</p>
        </div>
        <button className="px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-colors cursor-pointer shrink-0">
          Apply as Tutor
        </button>
      </div>

    </div>
  );
}
