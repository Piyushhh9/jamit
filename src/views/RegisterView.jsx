import React, { useState } from 'react';
import { 
  Eye, 
  EyeOff, 
  ArrowRight, 
  ShieldCheck, 
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import OtpInput from '../components/auth/OtpInput';

export default function RegisterView({ onNavigate, onSuccess }) {
  const { register, verifyRegistrationOtp, resendOtp } = useAuth();

  // Registration step: 'form' or 'verify_otp'
  const [step, setStep] = useState('form');

  // Form Fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);

  // OTP Verification state
  const [otpCode, setOtpCode] = useState('');
  const [activeIdentifier, setActiveIdentifier] = useState('');
  const [resendCooldown, setResendCooldown] = useState(30);

  // Status
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const fullMobile = mobileNumber.trim() ? `${countryCode}${mobileNumber.trim().replace(/^0+/, '')}` : '';

  // 1. Initial Registration Submit
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || fullName.trim().length < 2) {
      setError('Please provide your full musician name (minimum 2 characters).');
      return;
    }

    if (!email.trim() && !mobileNumber.trim()) {
      setError('Please provide at least an email address or mobile number.');
      return;
    }

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please verify both fields.');
      return;
    }

    if (!acceptTerms) {
      setError('Please review and accept the Jammit Musician Community Guidelines.');
      return;
    }

    setIsLoading(true);
    try {
      const payload = {
        fullName: fullName.trim(),
        email: email.trim() || undefined,
        mobile: fullMobile || undefined,
        password,
        confirmPassword,
        requireOtp: true,
      };

      const res = await register(payload);

      if (res.data?.requiresOtp) {
        setActiveIdentifier(res.data.identifier);
        setResendCooldown(res.data.resendIn || 30);
        setStep('verify_otp');
      } else if (res.data?.user) {
        if (onSuccess) {
          onSuccess(res.data.user, 'Welcome to Jammit! Your profile is live. 🎸');
        } else {
          onNavigate('home');
        }
      }
    } catch (err) {
      setError(err.message || 'Unable to create account. Please check your inputs.');
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Verify Registration OTP
  const handleVerifyOtpSubmit = async (e) => {
    if (e) e.preventDefault();
    setError(null);

    if (!otpCode || otpCode.length !== 6) {
      setError('Please enter the full 6-digit verification code.');
      return;
    }

    setIsLoading(true);
    try {
      const user = await verifyRegistrationOtp(activeIdentifier, otpCode);
      if (onSuccess) {
        onSuccess(user, 'Account verified! Welcome to Jammit! 🎸');
      } else {
        onNavigate('home');
      }
    } catch (err) {
      setError(err.message || 'Verification failed. Please check the code.');
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Resend Registration Code
  const handleResend = async () => {
    setError(null);
    setIsLoading(true);
    try {
      const res = await resendOtp(activeIdentifier, 'registration');
      setResendCooldown(res.data?.resendIn || 30);
    } catch (err) {
      setError(err.message || 'Failed to resend code.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="pt-28 pb-20 max-w-lg mx-auto px-4 text-left">
      {/* Brand Header */}
      <div className="text-center mb-8 space-y-2">
        <div className="inline-flex w-12 h-12 rounded-2xl bg-gradient-to-br from-[#dfa06e] via-[#c5935f] to-[#342419] p-0.5 shadow-xl shadow-[#dfa06e]/15 mb-2">
          <div className="w-full h-full bg-[#090807] rounded-[14px] flex items-center justify-center">
            <span className="font-extrabold text-xl text-[#dfa06e] font-serif">J</span>
          </div>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#f6f2ec] tracking-tight">
          Join the Jammit Network
        </h1>
        <p className="text-xs sm:text-sm text-[#b5aba0]">
          Create your verified musician identity to host jams, book studio slots & collaborate.
        </p>
      </div>

      {/* Main Glass Card */}
      <div className="rounded-3xl glass-card border border-white/10 p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        
        {/* Warm Glow Background Accent */}
        <div className="absolute top-0 right-0 w-44 h-44 bg-[#dfa06e]/10 rounded-full blur-3xl pointer-events-none" />

        {/* Global Error Banner */}
        {error && (
          <div className="mb-6 p-3.5 rounded-2xl bg-red-950/30 border border-red-500/30 flex items-start gap-2.5 text-xs text-red-300 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
            <span className="leading-relaxed">{error}</span>
          </div>
        )}

        {/* Step 1: Registration Form */}
        {step === 'form' && (
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            
            {/* Full Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#b5aba0]">
                Musician / Full Name <span className="text-[#dfa06e]">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="e.g. John Mayer or Maya Sharma"
                  className="w-full bg-[#14110e] border border-white/10 focus:border-[#dfa06e] focus:ring-2 focus:ring-[#dfa06e]/20 rounded-2xl px-4 py-3 text-sm text-[#f6f2ec] placeholder-[#787067] outline-none transition-all"
                  disabled={isLoading}
                  required
                />
              </div>
            </div>

            {/* Email Address */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#b5aba0]">
                Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="musician@band.com"
                  className="w-full bg-[#14110e] border border-white/10 focus:border-[#dfa06e] focus:ring-2 focus:ring-[#dfa06e]/20 rounded-2xl px-4 py-3 text-sm text-[#f6f2ec] placeholder-[#787067] outline-none transition-all"
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Mobile Number with Country Code */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#b5aba0]">
                Mobile Number
              </label>
              <div className="flex gap-2">
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="bg-[#14110e] border border-white/10 focus:border-[#dfa06e] rounded-2xl px-3 py-3 text-sm text-[#f6f2ec] outline-none cursor-pointer"
                  disabled={isLoading}
                >
                  <option value="+91">🇮🇳 +91 (IN)</option>
                  <option value="+1">🇺🇸 +1 (US)</option>
                  <option value="+44">🇬🇧 +44 (UK)</option>
                  <option value="+971">🇦🇪 +971 (AE)</option>
                  <option value="+65">🇸🇬 +65 (SG)</option>
                </select>
                <input
                  type="tel"
                  value={mobileNumber}
                  onChange={(e) => {
                    setMobileNumber(e.target.value.replace(/\D/g, ''));
                    if (error) setError(null);
                  }}
                  placeholder="9876543210"
                  className="flex-1 bg-[#14110e] border border-white/10 focus:border-[#dfa06e] focus:ring-2 focus:ring-[#dfa06e]/20 rounded-2xl px-4 py-3 text-sm text-[#f6f2ec] placeholder-[#787067] outline-none transition-all"
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Password Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#b5aba0]">
                  Password <span className="text-[#dfa06e]">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Min. 8 characters"
                    className="w-full bg-[#14110e] border border-white/10 focus:border-[#dfa06e] focus:ring-2 focus:ring-[#dfa06e]/20 rounded-2xl px-3.5 py-3 pr-10 text-sm text-[#f6f2ec] placeholder-[#787067] outline-none transition-all"
                    disabled={isLoading}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#787067] hover:text-[#b5aba0] p-1"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#b5aba0]">
                  Confirm Password <span className="text-[#dfa06e]">*</span>
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Repeat password"
                  className="w-full bg-[#14110e] border border-white/10 focus:border-[#dfa06e] focus:ring-2 focus:ring-[#dfa06e]/20 rounded-2xl px-3.5 py-3 text-sm text-[#f6f2ec] placeholder-[#787067] outline-none transition-all"
                  disabled={isLoading}
                  required
                />
              </div>
            </div>

            {/* Terms Checkbox */}
            <div className="flex items-start gap-2.5 pt-2">
              <input
                type="checkbox"
                id="acceptTerms"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded bg-[#14110e] border-white/10 text-[#dfa06e] focus:ring-0 focus:ring-offset-0 accent-[#dfa06e] cursor-pointer"
              />
              <label htmlFor="acceptTerms" className="text-xs text-[#b5aba0] leading-relaxed cursor-pointer select-none">
                I agree to the Jammit Terms of Service, Musician Conduct Code, and consent to account verification via secure one-time passcode.
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading || !acceptTerms}
              className="w-full mt-3 py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm transition-all shadow-lg shadow-[#dfa06e]/15 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                <span>Creating Account…</span>
              ) : (
                <>
                  <span>Verify Contact & Register</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

          </form>
        )}

        {/* Step 2: Verification Code */}
        {step === 'verify_otp' && (
          <form onSubmit={handleVerifyOtpSubmit} className="space-y-6">
            <div className="text-center space-y-1.5">
              <div className="inline-flex w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 items-center justify-center mb-1">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-[#f6f2ec]">Verify Your Account</h2>
              <p className="text-xs text-[#b5aba0]">
                We sent a 6-digit confirmation code to:
              </p>
              <div className="inline-block px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-[#dfa06e]">
                {activeIdentifier}
              </div>
            </div>

            <OtpInput
              length={6}
              value={otpCode}
              onChange={(val) => {
                setOtpCode(val);
                if (error) setError(null);
              }}
              onComplete={handleVerifyOtpSubmit}
              resendCooldown={resendCooldown}
              onResend={handleResend}
              isLoading={isLoading}
            />

            <button
              type="submit"
              disabled={isLoading || otpCode.length !== 6}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm transition-all shadow-lg shadow-[#dfa06e]/15 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? <span>Verifying…</span> : <span>Complete Registration</span>}
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setStep('form');
                  setOtpCode('');
                  setError(null);
                }}
                className="text-xs text-[#787067] hover:text-[#b5aba0] transition-colors cursor-pointer"
              >
                ← Back to edit registration details
              </button>
            </div>
          </form>
        )}

        {/* Card Footer: Switch to Login */}
        <div className="mt-8 pt-6 border-t border-white/5 text-center">
          <p className="text-xs text-[#b5aba0]">
            Already an active Jammit musician?{' '}
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="font-bold text-[#dfa06e] hover:text-[#e8b082] transition-colors cursor-pointer"
            >
              Sign In
            </button>
          </p>
        </div>

      </div>
    </div>
  );
}
