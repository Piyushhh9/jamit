import React, { useState } from 'react';
import { 
  X, 
  Star, 
  MapPin, 
  Volume2, 
  Check, 
  Calendar, 
  Clock, 
  Sparkles, 
  ShieldCheck, 
  Music, 
  Coffee,
  ChevronRight
} from 'lucide-react';
import confetti from 'canvas-confetti';

export default function StudioDetailModal({ studio, onClose, onPlaySample, onBookingSuccess }) {
  if (!studio) return null;

  const [selectedDuration, setSelectedDuration] = useState(2);
  const [selectedDate, setSelectedDate] = useState('Tomorrow');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState('5:00 PM - 7:00 PM');
  const [activeImage, setActiveImage] = useState(studio.image);
  const [isBooked, setIsBooked] = useState(false);


  const totalAmount = studio.pricePerHour * selectedDuration;

  const handleBookNow = () => {
    setIsBooked(true);
    try {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#dfa06e', '#f6f2ec', '#c5935f', '#342419']
      });
    } catch (e) {
      console.log('Confetti triggered');
    }

    setTimeout(() => {
      onBookingSuccess?.({
        studioName: studio.name,
        date: selectedDate,
        time: selectedTimeSlot,
        duration: `${selectedDuration} Hours`,
        amount: `₹${totalAmount.toLocaleString('en-IN')}`,
        location: studio.location,
        image: studio.image
      });
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-4xl glass-modal rounded-3xl overflow-hidden border border-white/10 shadow-2xl animate-in zoom-in-95 duration-200 text-left my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-[#261f19] border border-white/15 text-white flex items-center justify-center transition-all cursor-pointer shadow-lg"
        >
          <X className="w-5 h-5" />
        </button>

        {isBooked ? (
          /* Booking Success State */
          <div className="p-8 sm:p-12 text-center flex flex-col items-center justify-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#dfa06e] to-[#c5935f] text-[#090807] flex items-center justify-center shadow-xl shadow-[#dfa06e]/20 animate-bounce">
              <Check className="w-8 h-8 stroke-[3]" />
            </div>

            <h3 className="text-2xl sm:text-3xl font-extrabold text-[#f6f2ec]">
              Studio Session Reserved!
            </h3>

            <p className="text-sm text-[#b5aba0] max-w-md">
              Your rehearsal slot at <strong className="text-white">{studio.name}</strong> has been locked in. We have sent the confirmation & studio door access code to your profile.
            </p>

            <div className="bg-[#14110e] border border-[#dfa06e]/30 rounded-2xl p-4 w-full max-w-sm text-left text-xs space-y-2 mt-4">
              <div className="flex justify-between">
                <span className="text-[#787067]">Date & Time:</span>
                <span className="text-[#f6f2ec] font-medium">{selectedDate}, {selectedTimeSlot}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#787067]">Duration:</span>
                <span className="text-[#f6f2ec] font-medium">{selectedDuration} Hours</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-white/10">
                <span className="text-[#787067]">Total Amount:</span>
                <span className="text-[#dfa06e] font-bold text-sm">₹{totalAmount.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <button
              onClick={onClose}
              className="mt-6 px-8 py-3 rounded-full bg-[#dfa06e] text-[#090807] font-semibold text-sm hover:bg-[#e8b082] transition-colors cursor-pointer"
            >
              Done & Return
            </button>
          </div>
        ) : (
          /* Main Studio Details Layout */
          <div className="grid grid-cols-1 md:grid-cols-12 max-h-[85vh] overflow-y-auto custom-scrollbar">
            
            {/* Left Column: Imagery & Acoustic Info */}
            <div className="md:col-span-7 p-6 sm:p-8 space-y-6 border-b md:border-b-0 md:border-r border-white/10">
              
              {/* Main Image */}
              <div className="relative aspect-[16/10] rounded-2xl overflow-hidden bg-[#14110e] border border-white/10">
                <img
                  src={activeImage}
                  alt={studio.name}
                  className="w-full h-full object-cover"
                />
                
                <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold text-[#dfa06e] border border-[#dfa06e]/30">
                  {studio.type}
                </div>

                {studio.audioTitle && onPlaySample && (
                  <button
                    onClick={() => onPlaySample({
                      title: studio.audioTitle,
                      artist: studio.name,
                      type: 'Studio Acoustic Profile'
                    })}
                    className="absolute bottom-3 right-3 flex items-center gap-2 bg-[#dfa06e] text-[#090807] hover:bg-[#e8b082] font-semibold px-3 py-1.5 rounded-full text-xs shadow-lg transition-transform hover:scale-105 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Play Acoustic Test</span>
                  </button>
                )}
              </div>

              {/* Gallery Thumbnails */}
              {studio.gallery && studio.gallery.length > 1 && (
                <div className="flex gap-2">
                  {studio.gallery.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveImage(img)}
                      className={`relative w-20 h-14 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                        activeImage === img ? 'border-[#dfa06e]' : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt="Thumbnail" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              {/* Acoustic Specs & Sound Profile */}
              <div className="p-4 rounded-2xl bg-[#14110e] border border-white/5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#dfa06e]">
                  <Music className="w-4 h-4" />
                  <span>Acoustic Profile & Isolation</span>
                </div>
                <p className="text-xs text-[#b5aba0] leading-relaxed">
                  {studio.soundProfile}
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs text-[#b5aba0] pt-2 border-t border-white/5">
                  <div>
                    <span className="text-[#787067] block text-[10px] uppercase">Available Amps & Kits:</span>
                    <span className="font-medium text-[#f6f2ec]">{studio.instruments.slice(0, 2).join(', ')}</span>
                  </div>
                  <div>
                    <span className="text-[#787067] block text-[10px] uppercase">Desk & Microphones:</span>
                    <span className="font-medium text-[#f6f2ec]">{studio.amenities.slice(0, 2).join(', ')}</span>
                  </div>
                </div>
              </div>

              {/* Studio Amenities */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#787067] mb-3">
                  Studio Amenities & Features
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  {studio.amenities.map((amenity, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs text-[#b5aba0]">
                      <Check className="w-3.5 h-3.5 text-[#dfa06e] shrink-0" />
                      <span>{amenity}</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Right Column: Booking Controls */}
            <div className="md:col-span-5 p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div>
                {/* Title & Rating */}
                <div className="flex items-center gap-1.5 text-xs text-[#b5aba0]">
                  <MapPin className="w-3.5 h-3.5 text-[#dfa06e]" />
                  <span>{studio.location}</span>
                </div>

                <h2 className="text-2xl font-bold text-[#f6f2ec] mt-1">
                  {studio.name}
                </h2>

                <div className="flex items-center gap-2 mt-2">
                  <div className="flex items-center gap-1 bg-[#1b1612] px-2.5 py-0.5 rounded-full text-xs font-semibold text-[#f6f2ec] border border-white/10">
                    <Star className="w-3.5 h-3.5 fill-[#dfa06e] text-[#dfa06e]" />
                    <span>{studio.rating}</span>
                  </div>
                  <span className="text-xs text-[#787067]">({studio.reviewCount} verified musicians)</span>
                </div>

                {/* Duration Picker */}
                <div className="mt-6">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#787067] block mb-2">
                    Select Jam Duration
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[1, 2, 3, 4].map((hrs) => (
                      <button
                        key={hrs}
                        onClick={() => setSelectedDuration(hrs)}
                        className={`py-2 rounded-xl text-xs font-semibold transition-all border cursor-pointer ${
                          selectedDuration === hrs
                            ? 'bg-[#dfa06e] text-[#090807] border-[#dfa06e] shadow-md shadow-[#dfa06e]/20'
                            : 'bg-[#14110e] text-[#b5aba0] border-white/10 hover:border-white/20'
                        }`}
                      >
                        {hrs} {hrs === 1 ? 'Hour' : 'Hours'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Date Selection */}
                <div className="mt-4">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#787067] block mb-2">
                    Date
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {['Today', 'Tomorrow', 'This Weekend'].map((date) => (
                      <button
                        key={date}
                        onClick={() => setSelectedDate(date)}
                        className={`py-2 rounded-xl text-xs font-medium transition-all border cursor-pointer ${
                          selectedDate === date
                            ? 'bg-[#261f19] text-[#dfa06e] border-[#dfa06e]/50'
                            : 'bg-[#14110e] text-[#b5aba0] border-white/10'
                        }`}
                      >
                        {date}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Time Slots */}
                <div className="mt-4">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#787067] block mb-2">
                    Available Time Slot
                  </label>
                  <div className="space-y-2">
                    {[
                      '2:00 PM - 4:00 PM',
                      '5:00 PM - 7:00 PM',
                      '8:00 PM - 10:00 PM (Popular)'
                    ].map((slot) => (
                      <button
                        key={slot}
                        onClick={() => setSelectedTimeSlot(slot)}
                        className={`w-full py-2.5 px-3 rounded-xl text-xs text-left font-medium transition-all border flex items-center justify-between cursor-pointer ${
                          selectedTimeSlot === slot
                            ? 'bg-[#261f19] text-[#f6f2ec] border-[#dfa06e]'
                            : 'bg-[#14110e] text-[#b5aba0] border-white/5 hover:bg-white/5'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-[#dfa06e]" />
                          <span>{slot}</span>
                        </div>
                        {selectedTimeSlot === slot && <Check className="w-3.5 h-3.5 text-[#dfa06e]" />}
                      </button>
                    ))}
                  </div>
                </div>

              </div>

              {/* Total & Checkout Button */}
              <div className="pt-4 border-t border-white/10">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <span className="text-xs text-[#787067] block">Estimated Total</span>
                    <span className="text-2xl font-extrabold text-[#dfa06e]">
                      ₹{totalAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <span className="text-xs text-[#b5aba0]">
                    (₹{studio.pricePerHour}/hr × {selectedDuration} hrs)
                  </span>
                </div>

                <button
                  onClick={handleBookNow}
                  className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm transition-all shadow-xl shadow-[#dfa06e]/20 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Reserve Studio Slot</span>
                </button>
                <p className="text-[11px] text-[#787067] text-center mt-2">
                  No instant charge • Pay at studio or via app
                </p>
              </div>

            </div>

          </div>
        )}

      </div>
    </div>
  );
}
