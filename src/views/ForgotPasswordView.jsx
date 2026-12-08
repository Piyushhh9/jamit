import React, { useState } from 'react';
import { 
  KeyRound, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  AlertCircle,
  ArrowLeft
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import OtpInput from '../components/auth/OtpInput';
import { maskEmail } from '../utils/maskEmail';

export default function ForgotPasswordView({ onNavigate, onSuccess }) {
  const { forgotPassword, resetPassword, resendOtp } = useAuth();

  // Steps: 'request' | 'verify_and_reset' | 'success'
  const [step, setStep] = useState('request');

  const [email, setEmail] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(30);
  const [resendTrigger, setResendTrigger] = useState(0);

  // Status
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [infoMessage, setInfoMessage] = useState(null);

  // 1. Request Reset Code (Email-Only)
  const handleRequestReset = async (e) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter your registered email address.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await forgotPassword(cleanEmail);
      setResendCooldown(res.data?.resendIn || 30);
      setMaskedEmail(res.data?.maskedEmail || maskEmail(cleanEmail));
      setResendTrigger((c) => c + 1);
      setStep('verify_and_reset');
      setInfoMessage(res.message || 'If an account exists with this email, a 6-digit recovery code has been sent.');
    } catch (err) {
      setError(err.message || 'Unable to process recovery request.');
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Submit OTP and New Password
  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!otpCode || otpCode.length !== 6) {
      setError('Please enter the 6-digit recovery code.');
      return;
    }

    if (newPassword.length < 8) {
      setError('New password must contain at least 8 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please verify.');
      return;
    }

    setIsLoading(true);
    try {
      const user = await resetPassword(email.trim().toLowerCase(), otpCode, newPassword, confirmPassword);
      setStep('success');
      if (onSuccess) {
        onSuccess(user, 'Password reset successful! You are signed in.');
      }
    } catch (err) {
      setError(err.message || 'Password reset failed. Please check the code.');
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Resend Reset Code
  const handleResend = async () => {
    setError(null);
    setInfoMessage(null);
    setIsLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const res = await resendOtp({ identifier: cleanEmail, email: cleanEmail, purpose: 'PASSWORD_RESET' });
      setResendCooldown(res.data?.resendIn || 30);
      setResendTrigger((c) => c + 1);
      setInfoMessage('A fresh 6-digit recovery code has been sent to your email.');
    } catch (err) {
      setError(err.message || 'Failed to resend recovery email.');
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
            <KeyRound className="w-5 h-5 text-[#dfa06e]" />
          </div>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#f6f2ec] tracking-tight">
          Reset Password
        </h1>
        <p className="text-xs sm:text-sm text-[#b5aba0]">
          Recover your Jammit account using a cryptographically secure one-time passcode.
        </p>
      </div>

      {/* Main Glass Card */}
      <div className="rounded-3xl glass-card border border-white/10 p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        
        {/* Subtle Warm Highlight Glow */}
        <div className="absolute top-0 right-0 w-36 h-36 bg-[#dfa06e]/10 rounded-full blur-3xl pointer-events-none" />

        {/* Global Error Banner */}
        {error && (
          <div className="mb-5 p-3.5 rounded-2xl bg-red-950/30 border border-red-500/30 flex items-start gap-2.5 text-xs text-red-300 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
            <span className="leading-relaxed">{error}</span>
          </div>
        )}

        {/* Info Banner */}
        {infoMessage && (
          <div className="mb-5 p-3.5 rounded-2xl bg-[#dfa06e]/10 border border-[#dfa06e]/25 flex items-start gap-2.5 text-xs text-[#e8b082] animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#dfa06e] mt-0.5" />
            <span className="leading-relaxed">{infoMessage}</span>
          </div>
        )}

        {/* Step 1: Request Reset Code */}
        {step === 'request' && (
          <form onSubmit={handleRequestReset} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="forgot-email" className="text-xs font-medium text-[#b5aba0] block">
                Registered Email Address
              </label>
              <input
                id="forgot-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="name@example.com"
                className="jammit-input"
                disabled={isLoading}
                autoFocus
                required
              />
              <p className="text-[11px] text-[#787067]">
                We will email a 6-digit verification code (valid for 5 minutes) to confirm account ownership.
              </p>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm transition-all shadow-lg shadow-[#dfa06e]/15 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? <span>Sending Recovery Email…</span> : <span>Send Recovery Email OTP</span>}
            </button>
          </form>
        )}

        {/* Step 2: OTP + New Password Form */}
        {step === 'verify_and_reset' && (
          <form onSubmit={handleResetSubmit} noValidate className="space-y-5">
            <div className="text-center space-y-1">
              <span className="text-[11px] uppercase tracking-wider text-[#dfa06e] font-semibold">Enter 6-Digit Email Code</span>
              <p className="text-xs text-[#b5aba0]">
                Sent to: <strong className="text-[#f6f2ec] font-mono">{maskedEmail || maskEmail(email)}</strong>
              </p>
            </div>

            {/* OTP 6-Digit Input */}
            <OtpInput
              length={6}
              value={otpCode}
              onChange={(val) => {
                setOtpCode(val);
                if (error) setError(null);
              }}
              resendCooldown={resendCooldown}
              resendTrigger={resendTrigger}
              onResend={handleResend}
              isLoading={isLoading}
            />

            {/* New Password Input */}
            <div className="space-y-1.5 pt-2">
              <label htmlFor="reset-new-password" className="text-xs font-medium text-[#b5aba0] block">
                New Password
              </label>
              <div className="relative">
                <input
                  id="reset-new-password"
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Min. 8 characters"
                  className="jammit-input pr-11"
                  disabled={isLoading}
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

            {/* Confirm New Password */}
            <div className="space-y-1.5">
              <label htmlFor="reset-confirm-password" className="text-xs font-medium text-[#b5aba0] block">
                Confirm New Password
              </label>
              <input
                id="reset-confirm-password"
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Repeat new password"
                className="jammit-input"
                disabled={isLoading}
                required
              />
            </div>

            <button
              type="submit"
              disabled={isLoading || otpCode.length !== 6 || !newPassword}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm transition-all shadow-lg shadow-[#dfa06e]/15 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? <span>Updating Password…</span> : <span>Reset Password & Sign In</span>}
            </button>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep('request');
                  setOtpCode('');
                  setError(null);
                }}
                className="text-xs text-[#787067] hover:text-[#b5aba0] transition-colors cursor-pointer"
              >
                ← Back to change email
              </button>
            </div>
          </form>
        )}

        {/* Step 3: Success Screen */}
        {step === 'success' && (
          <div className="text-center space-y-4 py-4 animate-in zoom-in-95">
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 mx-auto flex items-center justify-center shadow-lg shadow-emerald-500/10">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-[#f6f2ec]">Password Updated!</h2>
            <p className="text-xs text-[#b5aba0] max-w-xs mx-auto leading-relaxed">
              Your Jammit account credentials have been securely updated and all previous sessions revoked.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#e8b082] to-[#dfa06e] text-[#090807] font-bold text-sm shadow-lg shadow-[#dfa06e]/15 transition-all cursor-pointer"
            >
              Enter Jammit Studio
            </button>
          </div>
        )}

        {/* Card Footer: Return to Login */}
        {step !== 'success' && (
          <div className="mt-8 pt-6 border-t border-white/5 text-center">
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="text-xs text-[#b5aba0] hover:text-[#f6f2ec] font-medium transition-colors inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#dfa06e]" />
              <span>Return to Sign In</span>
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
