import React, { useState } from 'react';
import { 
  Eye, 
  EyeOff, 
  ArrowRight, 
  AlertCircle, 
  CheckCircle2,
  Radio
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import OtpInput from '../components/auth/OtpInput';

export default function LoginView({ onNavigate, onSuccess }) {
  const { loginWithPassword, requestOtp, verifyOtp } = useAuth();

  // Mode: 'password' or 'otp'
  const [authMode, setAuthMode] = useState('password'); 
  // For OTP flow: 'enter_identifier' or 'enter_otp'
  const [otpStep, setOtpStep] = useState('enter_identifier');

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // OTP State
  const [otpCode, setOtpCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(30);

  // Status
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // 1. Password Login Submit
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (!identifier.trim()) {
      setError('Please enter your email address or mobile number.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setIsLoading(true);
    try {
      const user = await loginWithPassword(identifier.trim(), password);
      if (onSuccess) {
        onSuccess(user, 'Welcome back to Jammit! 🎸');
      } else {
        onNavigate('home');
      }
    } catch (err) {
      setError(err.message || 'Invalid credentials. Please verify your details.');
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Request OTP for Passwordless Login
  const handleRequestOtp = async (e) => {
    if (e) e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (!identifier.trim()) {
      setError('Please enter your email address or mobile number.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await requestOtp(identifier.trim(), 'login');
      setResendCooldown(res.data?.resendIn || 30);
      setOtpStep('enter_otp');
      setSuccessMessage('A 6-digit login code has been dispatched.');
    } catch (err) {
      setError(err.message || 'Unable to generate login code. Please check your contact.');
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Verify OTP Submit
  const handleVerifyOtp = async (e) => {
    if (e) e.preventDefault();
    setError(null);

    if (!otpCode || otpCode.length !== 6) {
      setError('Please enter the full 6-digit verification code.');
      return;
    }

    setIsLoading(true);
    try {
      const user = await verifyOtp(identifier.trim(), otpCode, 'login');
      if (onSuccess) {
        onSuccess(user, 'Authenticated via one-time passcode! ⚡');
      } else {
        onNavigate('home');
      }
    } catch (err) {
      setError(err.message || 'Invalid or expired code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="pt-28 pb-20 max-w-md mx-auto px-4 text-left">
      {/* Brand Header */}
      <div className="text-center mb-8 space-y-2">
        <div className="inline-flex w-12 h-12 rounded-2xl bg-gradient-to-br from-[#dfa06e] via-[#c5935f] to-[#342419] p-0.5 shadow-xl shadow-[#dfa06e]/15 mb-2">
          <div className="w-full h-full bg-[#090807] rounded-[14px] flex items-center justify-center">
            <span className="font-extrabold text-xl text-[#dfa06e] font-serif">J</span>
          </div>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#f6f2ec] tracking-tight">
          Welcome to Jammit
        </h1>
        <p className="text-xs sm:text-sm text-[#b5aba0]">
          Connect with indie musicians, book recording rooms & find open jam sessions.
        </p>
      </div>

      {/* Main Glass Card */}
      <div className="rounded-3xl glass-card border border-white/10 p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        
        {/* Subtle Warm Highlight Glow */}
        <div className="absolute top-0 right-0 w-36 h-36 bg-[#dfa06e]/10 rounded-full blur-3xl pointer-events-none" />
        
        {/* Auth Mode Tabs */}
        <div className="flex items-center gap-1 bg-[#14110e] border border-white/8 rounded-2xl p-1 mb-6">
          <button
            type="button"
            onClick={() => {
              setAuthMode('password');
              setError(null);
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
              authMode === 'password'
                ? 'bg-[#261f19] text-[#f6f2ec] shadow-sm border border-[#dfa06e]/30'
                : 'text-[#787067] hover:text-[#b5aba0]'
            }`}
          >
            Password Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode('otp');
              setError(null);
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              authMode === 'otp'
                ? 'bg-[#261f19] text-[#f6f2ec] shadow-sm border border-[#dfa06e]/30'
                : 'text-[#787067] hover:text-[#b5aba0]'
            }`}
          >
            <Radio className="w-3 h-3 text-[#dfa06e]" />
            <span>Passwordless OTP</span>
          </button>
        </div>

        {/* Global Error Banner */}
        {error && (
          <div className="mb-5 p-3.5 rounded-2xl bg-red-950/30 border border-red-500/30 flex items-start gap-2.5 text-xs text-red-300 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
            <span className="leading-relaxed">{error}</span>
          </div>
        )}

        {/* Global Success Banner */}
        {successMessage && (
          <div className="mb-5 p-3.5 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 flex items-start gap-2.5 text-xs text-emerald-300 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
            <span className="leading-relaxed">{successMessage}</span>
          </div>
        )}

        {/* ================================================================ */}
        {/* A. PASSWORD LOGIN FORM */}
        {/* ================================================================ */}
        {authMode === 'password' && (
          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            
            {/* Identifier Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#b5aba0] flex items-center justify-between">
                <span>Email or Mobile Number</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="name@example.com or +919876543210"
                  className="w-full bg-[#14110e] border border-white/10 focus:border-[#dfa06e] focus:ring-2 focus:ring-[#dfa06e]/20 rounded-2xl px-4 py-3 text-sm text-[#f6f2ec] placeholder-[#787067] outline-none transition-all"
                  disabled={isLoading}
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[#b5aba0]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => onNavigate('forgot-password')}
                  className="text-xs text-[#dfa06e] hover:text-[#e8b082] transition-colors cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="••••••••••••"
                  className="w-full bg-[#14110e] border border-white/10 focus:border-[#dfa06e] focus:ring-2 focus:ring-[#dfa06e]/20 rounded-2xl px-4 py-3 pr-11 text-sm text-[#f6f2ec] placeholder-[#787067] outline-none transition-all"
                  disabled={isLoading}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#787067] hover:text-[#b5aba0] transition-colors p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="rememberMe"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded bg-[#14110e] border-white/10 text-[#dfa06e] focus:ring-0 focus:ring-offset-0 accent-[#dfa06e] cursor-pointer"
              />
              <label htmlFor="rememberMe" className="text-xs text-[#b5aba0] cursor-pointer select-none">
                Remember this device for 7 days
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm transition-all shadow-lg shadow-[#dfa06e]/15 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                <span>Signing In…</span>
              ) : (
                <>
                  <span>Sign In to Jammit</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

          </form>
        )}

        {/* ================================================================ */}
        {/* B. PASSWORDLESS OTP FLOW */}
        {/* ================================================================ */}
        {authMode === 'otp' && (
          <div>
            {otpStep === 'enter_identifier' ? (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#b5aba0]">
                    Registered Email or Mobile Number
                  </label>
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="name@example.com or +919876543210"
                    className="w-full bg-[#14110e] border border-white/10 focus:border-[#dfa06e] focus:ring-2 focus:ring-[#dfa06e]/20 rounded-2xl px-4 py-3 text-sm text-[#f6f2ec] placeholder-[#787067] outline-none transition-all"
                    disabled={isLoading}
                    autoFocus
                    required
                  />
                  <p className="text-[11px] text-[#787067]">
                    We'll deliver a secure 6-digit one-time code to authenticate your session instantly.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm transition-all shadow-lg shadow-[#dfa06e]/15 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? <span>Generating Code…</span> : <span>Send One-Time Code</span>}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-5">
                <div className="text-center space-y-1">
                  <span className="text-[11px] uppercase tracking-wider text-[#dfa06e] font-semibold">Verification Code</span>
                  <p className="text-xs text-[#b5aba0]">
                    Sent to: <strong className="text-[#f6f2ec]">{identifier}</strong>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpStep('enter_identifier');
                      setOtpCode('');
                      setError(null);
                    }}
                    className="text-[11px] text-[#dfa06e] hover:underline cursor-pointer"
                  >
                    Change contact
                  </button>
                </div>

                <OtpInput
                  length={6}
                  value={otpCode}
                  onChange={(val) => {
                    setOtpCode(val);
                    if (error) setError(null);
                  }}
                  onComplete={handleVerifyOtp}
                  resendCooldown={resendCooldown}
                  onResend={handleRequestOtp}
                  isLoading={isLoading}
                />

                <button
                  type="submit"
                  disabled={isLoading || otpCode.length !== 6}
                  className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm transition-all shadow-lg shadow-[#dfa06e]/15 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? <span>Verifying Code…</span> : <span>Verify & Launch Studio</span>}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Card Footer: Switch to Register */}
        <div className="mt-8 pt-6 border-t border-white/5 text-center">
          <p className="text-xs text-[#b5aba0]">
            Don't have a Jammit musician account?{' '}
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="font-bold text-[#dfa06e] hover:text-[#e8b082] transition-colors cursor-pointer"
            >
              Create Account
            </button>
          </p>
        </div>

      </div>
    </div>
  );
}
