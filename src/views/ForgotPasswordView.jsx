import React, { useState } from 'react';
import {
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ForgotPasswordView({ onNavigate, onSuccess }) {
  const { forgotPassword, resetPassword } = useAuth();

  // Steps: 'request' | 'reset' | 'success'
  const [step, setStep] = useState('request');

  const [email, setEmail] = useState('');
  const [verificationContact, setVerificationContact] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [infoMessage, setInfoMessage] = useState(null);

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter your registered email address.');
      return;
    }
    if (!verificationContact.trim()) {
      setError('Please enter your registered mobile number or username to verify ownership.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await forgotPassword({
        email: cleanEmail,
        verificationContact: verificationContact.trim(),
      });
      if (res.data?.resetToken) {
        setResetToken(res.data.resetToken);
        setStep('reset');
        setInfoMessage('Account verified. Set a new password below.');
      }
    } catch (err) {
      setError(err.message || 'Unable to verify account details.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setError(null);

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
      const user = await resetPassword({ resetToken, newPassword, confirmPassword });
      setStep('success');
      if (onSuccess) {
        onSuccess(user, 'Password reset successful! You are signed in.');
      }
    } catch (err) {
      setError(err.message || 'Password reset failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="pt-28 pb-20 max-w-md mx-auto px-4 text-left">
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
          Verify your registered email and account contact details to set a new password.
        </p>
      </div>

      <div className="rounded-3xl glass-card border border-white/10 p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-36 h-36 bg-[#dfa06e]/10 rounded-full blur-3xl pointer-events-none" />

        {error && (
          <div role="alert" className="mb-5 p-3.5 rounded-2xl bg-red-950/30 border border-red-500/30 flex items-start gap-2.5 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
            <span className="leading-relaxed">{error}</span>
          </div>
        )}

        {infoMessage && (
          <div className="mb-5 p-3.5 rounded-2xl bg-[#dfa06e]/10 border border-[#dfa06e]/25 flex items-start gap-2.5 text-xs text-[#e8b082]">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#dfa06e] mt-0.5" />
            <span className="leading-relaxed">{infoMessage}</span>
          </div>
        )}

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
            </div>

            <div className="space-y-1.5">
              <label htmlFor="forgot-contact" className="text-xs font-medium text-[#b5aba0] block">
                Registered Mobile Number or Username
              </label>
              <input
                id="forgot-contact"
                type="text"
                value={verificationContact}
                onChange={(e) => {
                  setVerificationContact(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="9876543210 or aarav_strings"
                className="jammit-input"
                disabled={isLoading}
                required
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm transition-all shadow-lg shadow-[#dfa06e]/15 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? <span>Verifying Account…</span> : <span>Verify &amp; Continue</span>}
            </button>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={handleResetSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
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
              disabled={isLoading || !newPassword}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#e8b082] to-[#dfa06e] hover:brightness-110 text-[#090807] font-bold text-sm transition-all shadow-lg shadow-[#dfa06e]/15 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? <span>Updating Password…</span> : <span>Reset Password &amp; Sign In</span>}
            </button>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep('request');
                  setResetToken('');
                  setError(null);
                  setInfoMessage(null);
                }}
                className="text-xs text-[#787067] hover:text-[#b5aba0] transition-colors cursor-pointer"
              >
                ← Back
              </button>
            </div>
          </form>
        )}

        {step === 'success' && (
          <div className="text-center space-y-4 py-4">
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 mx-auto flex items-center justify-center shadow-lg shadow-emerald-500/10">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-[#f6f2ec]">Password Updated!</h2>
            <p className="text-xs text-[#b5aba0] max-w-xs mx-auto leading-relaxed">
              Your Jammit password has been updated and all previous sessions revoked.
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
