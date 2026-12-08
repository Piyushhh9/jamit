import React, { useState, useRef, useEffect } from 'react';
import { RefreshCw, AlertCircle } from 'lucide-react';

export default function OtpInput({
  length = 6,
  value = '',
  onChange,
  onComplete,
  resendCooldown = 30,
  resendTrigger = 0,
  onResend,
  isLoading = false,
  error = null,
}) {
  const [digits, setDigits] = useState(Array(length).fill(''));
  const [countdown, setCountdown] = useState(resendCooldown);
  const inputRefs = useRef([]);

  // Sync internal digits if controlled value changes
  useEffect(() => {
    if (value) {
      const chars = value.slice(0, length).split('');
      const padded = [...chars, ...Array(Math.max(0, length - chars.length)).fill('')];
      setDigits(padded);
    } else {
      setDigits(Array(length).fill(''));
    }
  }, [value, length]);

  // Resend Countdown Timer
  useEffect(() => {
    setCountdown(resendCooldown);
  }, [resendCooldown, resendTrigger]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const handleChange = (index, char) => {
    // Only accept numeric input
    const clean = char.replace(/\D/g, '');
    if (!clean && char !== '') return;

    const newDigits = [...digits];
    newDigits[index] = clean ? clean.slice(-1) : '';
    setDigits(newDigits);

    const combined = newDigits.join('');
    if (onChange) onChange(combined);

    // Auto-advance focus to next field if typed a digit
    if (clean && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-trigger completion if all filled
    if (combined.length === length && onComplete) {
      onComplete(combined);
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        // Move to previous box on backspace if current is empty
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;

    const chars = pasted.split('');
    const newDigits = [...digits];
    chars.forEach((char, i) => {
      newDigits[i] = char;
    });
    setDigits(newDigits);

    const combined = newDigits.join('');
    if (onChange) onChange(combined);

    // Focus last filled or next input
    const nextIndex = Math.min(chars.length, length - 1);
    inputRefs.current[nextIndex]?.focus();

    if (combined.length === length && onComplete) {
      onComplete(combined);
    }
  };

  return (
    <div className="space-y-4">
      {/* 6-box input layout */}
      <div className="flex items-center justify-center gap-2 sm:gap-3" onPaste={handlePaste}>
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => (inputRefs.current[index] = el)}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={1}
            aria-label={`Verification digit ${index + 1} of ${length}`}
            value={digit}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            disabled={isLoading}
            className={`w-11 h-14 sm:w-12 sm:h-16 text-center text-xl sm:text-2xl font-bold rounded-2xl bg-[#14110e] border transition-all duration-200 outline-none text-[#f6f2ec] shadow-inner ${
              error
                ? 'border-red-500/50 bg-red-950/10 text-red-200 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
                : digit
                ? 'border-[#dfa06e]/60 bg-[#261f19] text-[#e8b082] ring-1 ring-[#dfa06e]/30'
                : 'border-white/10 hover:border-white/20 focus:border-[#dfa06e] focus:ring-2 focus:ring-[#dfa06e]/20'
            }`}
          />
        ))}
      </div>

      {/* Error alert */}
      {error && (
        <div className="flex items-center justify-center gap-1.5 text-xs text-red-400 font-medium animate-in fade-in">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Resend Cooldown and Action */}
      <div className="flex items-center justify-between text-xs text-[#787067] px-1 pt-1">
        <span>Didn't receive the code?</span>
        {countdown > 0 ? (
          <span className="text-[#b5aba0] font-medium flex items-center gap-1">
            Resend code in <strong className="text-[#dfa06e] font-mono">{countdown}s</strong>
          </span>
        ) : (
          <button
            type="button"
            onClick={onResend}
            disabled={isLoading}
            className="text-[#dfa06e] hover:text-[#e8b082] font-semibold transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Resend Code</span>
          </button>
        )}
      </div>
    </div>
  );
}
