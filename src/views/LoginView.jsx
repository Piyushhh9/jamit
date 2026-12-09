import React, { useState } from 'react';
import { Eye, EyeOff, ArrowRight, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/apiClient';
import Checkbox from '../components/ui/Checkbox';

export default function LoginView({ onNavigate, onSuccess }) {
  const { loginWithPassword, refreshProfile, refreshNotifications, setUser } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [canReactivate, setCanReactivate] = useState(false);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setCanReactivate(false);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid registered email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setIsLoading(true);
    try {
      const user = await loginWithPassword(cleanEmail, password);
      if (onSuccess) {
        onSuccess(user, 'Welcome back to Jammit! 🎸');
      } else {
        onNavigate('home');
      }
    } catch (err) {
      if (err.code === 'ACCOUNT_DEACTIVATED') {
        setCanReactivate(true);
      }
      setError(err.message || 'Invalid email or password. Please verify your details.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReactivate = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await authApi.reactivate({ email: email.trim().toLowerCase(), password });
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
          Sign in with your email address and password to connect with Pune musicians.
        </p>
      </div>

      <div className="rounded-3xl glass-card border border-white/10 p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-36 h-36 bg-[#dfa06e]/10 rounded-full blur-3xl pointer-events-none" />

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

        <form onSubmit={handlePasswordSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="text-xs font-medium text-[#b5aba0] block">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              placeholder="musician@example.com"
              className="jammit-input"
              disabled={isLoading}
              autoComplete="email"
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
