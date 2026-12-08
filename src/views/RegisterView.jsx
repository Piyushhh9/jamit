import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, ArrowRight, ShieldCheck, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/apiClient';
import OtpInput from '../components/auth/OtpInput';
import AvatarDisplay from '../components/AvatarDisplay';
import Checkbox from '../components/ui/Checkbox';
import { maskEmail } from '../utils/maskEmail';

export default function RegisterView({ onNavigate, onSuccess }) {
  const { register, verifyRegistrationOtp, resendOtp, referenceData, refreshReferenceData } = useAuth();

  const [step, setStep] = useState('form');

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState(null);
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [mobileNumber, setMobileNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');
  const [selectedCitySlug, setSelectedCitySlug] = useState('pune');
  const [avatarStyle, setAvatarStyle] = useState('masculine');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);

  // OTP Verification State (Email-Only)
  const [pendingRegistrationId, setPendingRegistrationId] = useState(null);
  const [otpCode, setOtpCode] = useState('');
  const [activeEmail, setActiveEmail] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [resendCooldown, setResendCooldown] = useState(30);
  const [resendCount, setResendCount] = useState(0);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [infoMessage, setInfoMessage] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const cities = referenceData?.cities || [];
  const selectedCityObj = cities.find((c) => c.slug === selectedCitySlug);

  useEffect(() => {
    if (!cities.length) {
      refreshReferenceData?.();
    }
  }, [cities.length, refreshReferenceData]);

  const cleanMobileDigits = mobileNumber.trim().replace(/^0+/, '');
  const fullMobile = cleanMobileDigits ? `${countryCode}${cleanMobileDigits}` : '';

  const clearFieldError = (field) => {
    if (error) setError(null);
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleUsernameBlur = async () => {
    const clean = username.trim().toLowerCase().replace(/^@/, '');
    if (!clean) {
      setUsernameStatus(null);
      return;
    }
    try {
      const res = await authApi.checkAvailability({ username: clean });
      setUsernameStatus(res.data?.username || null);
    } catch {
      setUsernameStatus(null);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    const errs = {};

    if (!fullName.trim() || fullName.trim().length < 2) {
      errs.fullName = 'Full name must be at least 2 characters.';
    }

    const cleanUser = username.trim().toLowerCase().replace(/^@/, '');
    if (!/^[a-z0-9_]{3,30}$/.test(cleanUser)) {
      errs.username = 'Username must be 3–30 characters (lowercase letters, numbers, or underscores).';
    } else if (usernameStatus && !usernameStatus.available) {
      errs.username = 'This username is already taken.';
    }

    if (!cleanMobileDigits || (countryCode === '+91' ? cleanMobileDigits.length !== 10 : cleanMobileDigits.length < 7)) {
      errs.mobileNumber = countryCode === '+91'
        ? 'Enter a valid 10-digit Indian mobile number.'
        : 'Enter a valid mobile number (7–15 digits).';
    }

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Please enter a valid email address for OTP verification.';
    }

    if (selectedCityObj && !selectedCityObj.isActive) {
      errs.city = `Jammit is currently operational only in Pune. ${selectedCityObj.name} is coming soon!`;
    }

    if (password.length < 8) {
      errs.password = 'Password must be at least 8 characters long.';
    }

    if (password !== confirmPassword) {
      errs.confirmPassword = 'Passwords do not match.';
    }

    if (!acceptTerms) {
      errs.acceptTerms = 'Please accept the Jammit Terms of Service and email OTP verification consent.';
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setError(Object.values(errs)[0]);
      return;
    }

    setFieldErrors({});
    setInfoMessage(null);
    setIsLoading(true);
    try {
      const payload = {
        fullName: fullName.trim(),
        username: cleanUser,
        email: email.trim().toLowerCase(),
        mobile: fullMobile,
        dateOfBirth: dateOfBirth || undefined,
        gender: gender || undefined,
        citySlug: selectedCitySlug,
        avatarStyle,
        password,
        confirmPassword,
        requireOtp: true,
      };

      const res = await register(payload);
      if (res.data?.requiresOtp) {
        const destEmail = res.data.identifier || email.trim().toLowerCase();
        setPendingRegistrationId(res.data.pendingRegistrationId);
        setActiveEmail(destEmail);
        setMaskedEmail(res.data.maskedEmail || maskEmail(destEmail));
        setResendCooldown(res.data.resendIn || 30);
        setResendCount((c) => c + 1);
        setOtpCode('');
        setInfoMessage('A 6-digit verification code has been emailed to your inbox.');
        setStep('verify_otp');
      }
    } catch (err) {
      setError(err.message || 'Unable to start registration. Please check your inputs.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtpSubmit = async (e) => {
    if (e) e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!otpCode || otpCode.length !== 6) {
      setError('Please enter the full 6-digit verification code.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await verifyRegistrationOtp({
        pendingRegistrationId,
        identifier: activeEmail,
        email: activeEmail,
        otp: otpCode,
      });

      if (result.completed && result.user) {
        if (onSuccess) {
          onSuccess(result.user, 'Email verified! Let’s complete your musician profile. 🎸', 'complete-profile');
        } else {
          onNavigate('complete-profile');
        }
      }
    } catch (err) {
      setError(err.message || 'Verification failed. Please check the code.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setInfoMessage(null);
    setIsLoading(true);
    try {
      const res = await resendOtp({
        identifier: activeEmail,
        email: activeEmail,
        purpose: 'EMAIL_VERIFICATION',
        pendingRegistrationId,
      });
      setResendCooldown(res.data?.resendIn || 30);
      setResendCount((c) => c + 1);
      setInfoMessage('A fresh 6-digit verification code has been sent to your email.');
    } catch (err) {
      setError(err.message || 'Failed to resend verification email.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="pt-28 pb-20 max-w-xl mx-auto px-4 text-left">
      <div className="text-center mb-8 space-y-2">
        <div className="inline-flex w-12 h-12 rounded-2xl bg-gradient-to-br from-[#dfa06e] via-[#c5935f] to-[#342419] p-0.5 shadow-xl shadow-[#dfa06e]/15 mb-2">
          <div className="w-full h-full bg-[#090807] rounded-[14px] flex items-center justify-center">
            <span className="font-extrabold text-xl text-[#dfa06e] font-serif">J</span>
          </div>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#f6f2ec] tracking-tight">
          Join Jammit Pune
        </h1>
        <p className="text-xs sm:text-sm text-[#b5aba0]">
          Your permanent musician account is created only after email OTP verification.
        </p>
      </div>

      <div className="rounded-3xl glass-card border border-white/10 p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-44 h-44 bg-[#dfa06e]/10 rounded-full blur-3xl pointer-events-none" />

        {error && (
          <div
            role="alert"
            className="mb-6 p-3.5 rounded-2xl bg-red-950/30 border border-red-500/40 flex items-start gap-2.5 text-xs text-red-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
            <span className="leading-relaxed">{error}</span>
          </div>
        )}

        {infoMessage && (
          <div className="mb-6 p-3.5 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 flex items-start gap-2.5 text-xs text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
            <span className="leading-relaxed">{infoMessage}</span>
          </div>
        )}

        {step === 'form' && (
          <form onSubmit={handleRegisterSubmit} noValidate className="space-y-4">
            {/* Avatar Style */}
            <div className="p-4 rounded-2xl bg-[#14110e] border border-white/8 flex flex-col sm:flex-row items-center gap-4">
              <AvatarDisplay
                avatarStyle={avatarStyle}
                name={fullName || 'Musician'}
                size="lg"
              />
              <div className="flex-1 space-y-2 text-center sm:text-left">
                <span className="text-xs font-semibold text-[#f6f2ec] block">
                  Default Animated Avatar Style
                </span>
                <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                  {['masculine', 'feminine'].map((style) => (
                    <button
                      type="button"
                      key={style}
                      onClick={() => setAvatarStyle(style)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border capitalize cursor-pointer transition-all ${
                        avatarStyle === style
                          ? 'bg-[#dfa06e] text-[#090807] border-[#dfa06e]'
                          : 'bg-[#1b1612] text-[#b5aba0] border-white/10 hover:text-white'
                      }`}
                    >
                      {style} Style
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-[#787067]">
                  Independent of gender. You can upload a profile photo on the next step after verifying your email.
                </p>
              </div>
            </div>

            {/* Full Name & Username */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="reg-fullname" className="text-xs font-medium text-[#b5aba0] block">
                  Full Name <span className="text-[#dfa06e]">*</span>
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    clearFieldError('fullName');
                  }}
                  aria-invalid={Boolean(fieldErrors.fullName)}
                  placeholder="e.g. Aarav Kulkarni"
                  className="jammit-input"
                  disabled={isLoading}
                  required
                />
                {fieldErrors.fullName && <p className="text-[11px] text-red-400">{fieldErrors.fullName}</p>}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-username" className="text-xs font-medium text-[#b5aba0] flex items-center justify-between">
                  <span>Username <span className="text-[#dfa06e]">*</span></span>
                  {usernameStatus && (
                    <span className={`text-[10px] font-semibold ${usernameStatus.available ? 'text-emerald-400' : 'text-red-400'}`}>
                      {!usernameStatus.validFormat ? 'Invalid format' : usernameStatus.available ? 'Available' : 'Taken'}
                    </span>
                  )}
                </label>
                <input
                  id="reg-username"
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''));
                    setUsernameStatus(null);
                    clearFieldError('username');
                  }}
                  onBlur={handleUsernameBlur}
                  aria-invalid={Boolean(fieldErrors.username)}
                  placeholder="aarav_strings"
                  className="jammit-input"
                  disabled={isLoading}
                  required
                />
                {fieldErrors.username && <p className="text-[11px] text-red-400">{fieldErrors.username}</p>}
              </div>
            </div>

            {/* Mobile Number (Contact) */}
            <div className="space-y-1.5">
              <label htmlFor="reg-mobile" className="text-xs font-medium text-[#b5aba0] block">
                Mobile Number <span className="text-[#dfa06e]">*</span>
              </label>
              <div className="flex gap-2">
                <select
                  aria-label="Country code"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="bg-[#14110e] border border-white/12 focus:border-[#dfa06e] rounded-2xl px-3 py-2.5 text-sm text-[#f6f2ec] outline-none cursor-pointer"
                  disabled={isLoading}
                >
                  <option value="+91">🇮🇳 +91</option>
                  <option value="+1">🇺🇸 +1</option>
                  <option value="+44">🇬🇧 +44</option>
                </select>
                <input
                  id="reg-mobile"
                  type="tel"
                  maxLength={15}
                  value={mobileNumber}
                  onChange={(e) => {
                    setMobileNumber(e.target.value.replace(/\D/g, ''));
                    clearFieldError('mobileNumber');
                  }}
                  aria-invalid={Boolean(fieldErrors.mobileNumber)}
                  placeholder="9876543210"
                  className="jammit-input flex-1"
                  disabled={isLoading}
                  required
                />
              </div>
              {fieldErrors.mobileNumber && <p className="text-[11px] text-red-400">{fieldErrors.mobileNumber}</p>}
            </div>

            {/* Email & City */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="reg-email" className="text-xs font-medium text-[#b5aba0] block">
                  Email Address (OTP Verified) <span className="text-[#dfa06e]">*</span>
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                  }}
                  aria-invalid={Boolean(fieldErrors.email)}
                  placeholder="musician@band.com"
                  className="jammit-input"
                  disabled={isLoading}
                  required
                />
                {fieldErrors.email && <p className="text-[11px] text-red-400">{fieldErrors.email}</p>}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-city" className="text-xs font-medium text-[#b5aba0] block">
                  City <span className="text-[#dfa06e]">*</span>
                </label>
                <select
                  id="reg-city"
                  value={selectedCitySlug}
                  onChange={(e) => {
                    setSelectedCitySlug(e.target.value);
                    clearFieldError('city');
                  }}
                  className="jammit-input cursor-pointer"
                  disabled={isLoading}
                >
                  {cities.map((c) => (
                    <option key={c.slug} value={c.slug} disabled={!c.isActive}>
                      {c.name} {c.isActive ? '(Live)' : '(Coming Soon)'}
                    </option>
                  ))}
                </select>
                {fieldErrors.city && <p className="text-[11px] text-red-400">{fieldErrors.city}</p>}
              </div>
            </div>

            {/* DOB & Gender */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="reg-dob" className="text-xs font-medium text-[#b5aba0] block">
                  Date of Birth <span className="text-[#787067]">(Optional)</span>
                </label>
                <input
                  id="reg-dob"
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="jammit-input"
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-gender" className="text-xs font-medium text-[#b5aba0] block">
                  Gender <span className="text-[#787067]">(Voluntary)</span>
                </label>
                <select
                  id="reg-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="jammit-input cursor-pointer"
                  disabled={isLoading}
                >
                  <option value="">Prefer not to specify</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="non_binary">Non-binary</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>
            </div>

            {/* Password Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1.5">
                <label htmlFor="reg-password" className="text-xs font-medium text-[#b5aba0] block">
                  Password <span className="text-[#dfa06e]">*</span>
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearFieldError('password');
                    }}
                    aria-invalid={Boolean(fieldErrors.password)}
                    placeholder="Min. 8 characters"
                    className="jammit-input pr-10"
                    disabled={isLoading}
                    required
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#787067] hover:text-[#b5aba0] p-1 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                {fieldErrors.password && <p className="text-[11px] text-red-400">{fieldErrors.password}</p>}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-confirm-password" className="text-xs font-medium text-[#b5aba0] block">
                  Confirm Password <span className="text-[#dfa06e]">*</span>
                </label>
                <input
                  id="reg-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    clearFieldError('confirmPassword');
                  }}
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  placeholder="Repeat password"
                  className="jammit-input"
                  disabled={isLoading}
                  required
                />
                {fieldErrors.confirmPassword && <p className="text-[11px] text-red-400">{fieldErrors.confirmPassword}</p>}
              </div>
            </div>

            {/* Required Consent Checkbox */}
            <div className="pt-2 space-y-1">
              <Checkbox
                id="acceptTerms"
                checked={acceptTerms}
                onChange={(checked) => {
                  setAcceptTerms(checked);
                  clearFieldError('acceptTerms');
                }}
                required
                error={Boolean(fieldErrors.acceptTerms)}
                label="I agree to the Jammit Terms of Service and consent to email OTP verification before account activation."
              />
              {fieldErrors.acceptTerms && <p className="text-[11px] text-red-400 pl-8">{fieldErrors.acceptTerms}</p>}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-3 py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm transition-all shadow-lg shadow-[#dfa06e]/15 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                <span>Sending Email OTP…</span>
              ) : (
                <>
                  <span>Send Email OTP &amp; Verify</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        {step === 'verify_otp' && (
          <form onSubmit={handleVerifyOtpSubmit} noValidate className="space-y-6">
            <div className="text-center space-y-1.5">
              <div className="inline-flex w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 items-center justify-center mb-1">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-[#f6f2ec]">Verify Your Email</h2>
              <p className="text-xs text-[#b5aba0]">
                Enter the 6-digit verification code sent to your email address (valid for 5 minutes):
              </p>
              <div className="inline-block px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-mono text-[#dfa06e]">
                {maskedEmail || maskEmail(activeEmail)}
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
              resendTrigger={resendCount}
              onResend={handleResend}
              isLoading={isLoading}
            />

            <button
              type="submit"
              disabled={isLoading || otpCode.length !== 6}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm transition-all shadow-lg shadow-[#dfa06e]/15 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? <span>Verifying…</span> : <span>Verify &amp; Activate Account</span>}
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setStep('form');
                  setOtpCode('');
                  setError(null);
                }}
                className="text-xs text-[#787067] hover:text-[#b5aba0] cursor-pointer"
              >
                ← Back to edit registration details
              </button>
            </div>
          </form>
        )}

        <div className="mt-8 pt-6 border-t border-white/5 text-center">
          <p className="text-xs text-[#b5aba0]">
            Already a verified Jammit musician?{' '}
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="font-bold text-[#dfa06e] hover:text-[#e8b082] cursor-pointer"
            >
              Sign In
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
