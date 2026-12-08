import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Radio,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/apiClient';
import OtpInput from '../components/auth/OtpInput';
import Checkbox from '../components/ui/Checkbox';
import { maskEmail } from '../utils/maskEmail';

export default function LoginView({ onNavigate, onSuccess }) {
  const { loginWithPassword, requestOtp, verifyOtp, resendOtp, refreshProfile, refreshNotifications, setUser } = useAuth();

  const [authMode, setAuthMode] = useState('password');
  const [otpStep, setOtpStep] = useState('enter_identifier');

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [otpEmail, setOtpEmail] = useState('');
  const [maskedOtpEmail, setMaskedOtpEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(30);
  const [resendTrigger, setResendTrigger] = useState(0);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [canReactivate, setCanReactivate] = useState(false);
  const [successMessage, setSuccessMessage] = useState(null);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setCanReactivate(false);
    setSuccessMessage(null);

    if (!identifier.trim()) {
      setError('Please enter your username, email address, or mobile number.');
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
      if (err.code === 'ACCOUNT_DEACTIVATED') {
        setCanReactivate(true);
      }
      setError(err.message || 'Invalid credentials. Please verify your details.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReactivate = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await authApi.reactivate({ identifier: identifier.trim(), password });
      if (res.data?.user) {
        setUser(res.data.user);
        await Promise.all([refreshProfile(), refreshNotifications()]);
        onSuccess?.(res.data.user, 'Account reactivated! Welcome back. 🎸');
      }
    } catch (err) {
      setError(err.message || 'Could not reactivate account.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestOtp = async (e) => {
    if (e) e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const cleanEmail = otpEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid registered email address.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await requestOtp(cleanEmail, 'LOGIN');
      setResendCooldown(res.data?.resendIn || 30);
      setMaskedOtpEmail(res.data?.maskedEmail || maskEmail(cleanEmail));
      setResendTrigger((c) => c + 1);
      setOtpStep('enter_otp');
      setSuccessMessage('A 6-digit login code has been sent to your email address.');
    } catch (err) {
      setError(err.message || 'Unable to send login code. Please check your email address.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendLoginOtp = async () => {
    setError(null);
    setSuccessMessage(null);
    setIsLoading(true);
    try {
      const cleanEmail = otpEmail.trim().toLowerCase();
      const res = await resendOtp({ identifier: cleanEmail, email: cleanEmail, purpose: 'LOGIN' });
      setResendCooldown(res.data?.resendIn || 30);
      setResendTrigger((c) => c + 1);
      setSuccessMessage('A fresh login code has been sent to your email.');
    } catch (err) {
      setError(err.message || 'Could not resend login code.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    if (e) e.preventDefault();
    setError(null);

    if (!otpCode || otpCode.length !== 6) {
      setError('Please enter the full 6-digit verification code.');
      return;
    }

    setIsLoading(true);
    try {
      const user = await verifyOtp(otpEmail.trim().toLowerCase(), otpCode, 'LOGIN');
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
          Connect with Pune musicians, book recording rooms &amp; find open jam sessions.
        </p>
      </div>

      <div className="rounded-3xl glass-card border border-white/10 p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-36 h-36 bg-[#dfa06e]/10 rounded-full blur-3xl pointer-events-none" />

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

        {error && (
          <div role="alert" className="mb-5 p-3.5 rounded-2xl bg-red-950/30 border border-red-500/30 space-y-2 text-xs text-red-300">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
            {canReactivate && (
              <button
                type="button"
                onClick={handleReactivate}
                className="px-4 py-1.5 rounded-full bg-[#dfa06e] text-[#090807] font-bold text-xs cursor-pointer"
              >
                Reactivate Account &amp; Sign In
              </button>
            )}
          </div>
        )}

        {successMessage && (
          <div className="mb-5 p-3.5 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 flex items-start gap-2.5 text-xs text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
            <span className="leading-relaxed">{successMessage}</span>
          </div>
        )}

        {authMode === 'password' && (
          <form onSubmit={handlePasswordSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-identifier" className="text-xs font-medium text-[#b5aba0] block">
                Username, Email, or Mobile Number
              </label>
              <input
                id="login-identifier"
                type="text"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="aarav_strings, name@example.com, or 9876543210"
                className="jammit-input"
                disabled={isLoading}
                autoComplete="username"
                required
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="text-xs font-medium text-[#b5aba0]">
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
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="••••••••••••"
                  className="jammit-input pr-11"
                  disabled={isLoading}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#787067] hover:text-[#b5aba0] p-1 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="pt-1">
              <Checkbox
                id="rememberMe"
                checked={rememberMe}
                onChange={setRememberMe}
                label="Remember this device for 7 days"
              />
            </div>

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

        {authMode === 'otp' && (
          <div>
            {otpStep === 'enter_identifier' ? (
              <form onSubmit={handleRequestOtp} noValidate className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="otp-identifier" className="text-xs font-medium text-[#b5aba0] block">
                    Registered Email Address
                  </label>
                  <input
                    id="otp-identifier"
                    type="email"
                    value={otpEmail}
                    onChange={(e) => {
                      setOtpEmail(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="musician@example.com"
                    className="jammit-input"
                    disabled={isLoading}
                    autoFocus
                    required
                  />
                  <p className="text-[11px] text-[#787067]">
                    We&apos;ll email a 6-digit one-time passcode to authenticate your session.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm transition-all shadow-lg shadow-[#dfa06e]/15 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? <span>Sending Email Code…</span> : <span>Send Email OTP</span>}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} noValidate className="space-y-5">
                <div className="text-center space-y-1">
                  <span className="text-[11px] uppercase tracking-wider text-[#dfa06e] font-semibold">Email Verification Code</span>
                  <p className="text-xs text-[#b5aba0]">
                    Sent to: <strong className="text-[#f6f2ec] font-mono">{maskedOtpEmail || maskEmail(otpEmail)}</strong>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpStep('enter_identifier');
                      setOtpCode('');
                      setError(null);
                      setSuccessMessage(null);
                    }}
                    className="text-[11px] text-[#dfa06e] hover:underline cursor-pointer"
                  >
                    Change email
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
                  resendTrigger={resendTrigger}
                  onResend={handleResendLoginOtp}
                  isLoading={isLoading}
                />

                <button
                  type="submit"
                  disabled={isLoading || otpCode.length !== 6}
                  className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm transition-all shadow-lg shadow-[#dfa06e]/15 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? <span>Verifying Code…</span> : <span>Verify &amp; Launch Studio</span>}
                </button>
              </form>
            )}
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-white/5 text-center">
          <p className="text-xs text-[#b5aba0]">
            Don&apos;t have a Jammit musician account?{' '}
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
