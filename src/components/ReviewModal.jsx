import React, { useState, useEffect } from 'react';
import { X, Star, AlertCircle, CheckCircle2 } from 'lucide-react';
import { reviewsApi } from '../services/apiClient';

export default function ReviewModal({
  isOpen,
  targetType,
  targetId,
  targetName,
  interactionType,
  interactionId,
  onClose,
  onSuccess,
}) {
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await reviewsApi.create({
        targetType,
        targetId,
        interactionType,
        interactionId,
        rating,
        reviewText,
      });
      onSuccess?.(res.data);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not submit review');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
    >
      <div
        className="relative w-full max-w-md glass-modal rounded-3xl p-6 border border-white/10 shadow-2xl text-left"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          aria-label="Close modal"
          onClick={onClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 text-[#b5aba0] hover:text-white flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <span className="text-[11px] font-bold uppercase tracking-wider text-[#dfa06e] block">
          Verified Interaction Review
        </span>
        <h3 className="text-xl font-bold text-[#f6f2ec] mt-1">Review {targetName}</h3>

        {error && (
          <div className="mt-4 p-3 rounded-2xl bg-red-950/30 border border-red-500/30 flex items-start gap-2 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="text-xs font-medium text-[#b5aba0] block mb-2">Rating</label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setRating(star)}
                  className="p-1.5 rounded-xl bg-[#14110e] border border-white/10 cursor-pointer"
                >
                  <Star
                    className={`w-6 h-6 ${
                      star <= rating ? 'fill-[#dfa06e] text-[#dfa06e]' : 'text-[#787067]'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-[#b5aba0] block mb-1.5">Your Review</label>
            <textarea
              rows={3}
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Share honest feedback about your completed session..."
              className="w-full bg-[#14110e] border border-white/10 rounded-2xl px-4 py-3 text-xs text-[#f6f2ec] placeholder-[#787067] focus:outline-none focus:border-[#dfa06e]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-full bg-gradient-to-r from-[#e8b082] to-[#dfa06e] text-[#090807] font-bold text-sm cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Submitting…' : 'Publish Verified Review'}
          </button>
        </form>
      </div>
    </div>
  );
}
