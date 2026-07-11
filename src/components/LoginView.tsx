import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, LogIn, ShieldCheck, Database, HelpCircle } from 'lucide-react';
import { getSupabaseClient } from '../lib/supabase';

interface LoginViewProps {
  onLoginSuccess: (email: string) => void;
}

export default function LoginView({ onLoginSuccess }: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setLoading(true);
    setError('');
    setInfoMessage('');

    const supabase = getSupabaseClient();
    if (!supabase) {
      setError('Database is not connected. Please configure your Supabase connection parameters.');
      setLoading(false);
      return;
    }

    try {
      // Authenticate via Supabase Auth
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (!authError && data?.user) {
        onLoginSuccess(data.user.email || email);
        return;
      }

      setError(authError?.message || 'Authentication failed. Please verify your email and password.');
    } catch (err: any) {
      setError(err.message || 'An error occurred during login.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 md:p-8 relative overflow-hidden select-none">
      {/* Background Decorative Blobs */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-600/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-600/10 blur-[120px] pointer-events-none" />

      {/* Main Container */}
      <div 
        className="w-full max-w-4xl bg-white rounded-[32px] shadow-2xl border border-slate-100 overflow-hidden grid grid-cols-1 md:grid-cols-2 min-h-[500px] animate-fade-in-up"
      >
        
        {/* Left Side: Brand Showcase */}
        <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-slate-950 p-8 md:p-12 flex flex-col justify-between items-center text-center relative text-white">
          {/* Subtle line background */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-25 pointer-events-none" />
          
          <div className="my-auto space-y-6 z-10">
            {/* Custom Shopping Bag + Phone Icon Container */}
            <div className="relative w-24 h-24 mx-auto flex items-center justify-center bg-blue-600/10 rounded-3xl border border-blue-500/20 shadow-inner">
              <div className="border-[3px] border-blue-500 w-16 h-18 rounded-2xl flex flex-col items-center justify-center relative p-1.5 shadow-lg shadow-blue-500/10">
                {/* Bag handle */}
                <div className="absolute top-[-10px] w-10 h-6 border-t-[3px] border-x-[3px] border-blue-500 rounded-t-full" />
                {/* Smartphone inside */}
                <div className="w-8 h-12 border-2 border-white rounded-lg flex flex-col justify-between p-0.5 bg-slate-950">
                  <div className="w-3 h-0.5 bg-white/40 rounded-full mx-auto" />
                  <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mx-auto" />
                </div>
                {/* Signal waves on side */}
                <div className="absolute right-1 top-3 flex flex-col gap-0.5">
                  <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-ping" />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h1 className="text-3xl font-extrabold tracking-wider bg-gradient-to-r from-white via-slate-200 to-blue-200 bg-clip-text text-transparent">
                SINTHIYA
              </h1>
              <p className="text-blue-400 font-semibold text-sm uppercase tracking-widest">
                Mobile Shop
              </p>
            </div>

            <div className="w-12 h-0.5 bg-blue-600/50 mx-auto rounded-full" />

            <div className="space-y-1">
              <h2 className="text-sm font-bold text-slate-300 uppercase tracking-widest">
                Admin Panel
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Secure Login Access
              </p>
            </div>
          </div>

          {/* Decorative Wave/Lines bottom */}
          <div className="absolute bottom-0 left-0 right-0 h-24 opacity-20 pointer-events-none">
            <svg viewBox="0 0 1440 320" className="w-full h-full">
              <path fill="#3b82f6" d="M0,192L48,197.3C96,203,192,213,288,192C384,171,480,117,576,112C672,107,768,149,864,165.3C960,181,1056,171,1152,149.3C1248,128,1344,96,1392,80L1440,64L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
            </svg>
          </div>
        </div>

        {/* Right Side: Login Form */}
        <div className="p-8 md:p-12 flex flex-col justify-between bg-white text-slate-800">
          <div className="my-auto space-y-6">
            <div className="space-y-1.5">
              <h3 className="text-2xl font-bold text-slate-900 tracking-tight">
                Admin Login
              </h3>
              <p className="text-xs text-slate-400 font-medium">
                Please sign in to access the admin panel
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              {/* Email Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4.5 h-4.5" />
                  </div>
                  <input
                    id="input_admin_email"
                    type="email"
                    placeholder="Enter admin email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none rounded-xl text-xs text-slate-700 font-medium transition"
                    required
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4.5 h-4.5" />
                  </div>
                  <input
                    id="input_admin_password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-3 bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none rounded-xl text-xs text-slate-700 font-medium transition"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition"
                  >
                    {showPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                  </button>
                </div>
              </div>

              {/* Error Alert */}
              {error && (
                <div className="p-3 text-xs bg-rose-50 border border-rose-100 text-rose-700 rounded-xl flex items-start gap-1.5 font-medium animate-shake">
                  <span className="font-bold shrink-0">⚠️ Error:</span>
                  <span>{error}</span>
                </div>
              )}

              {/* Info Alert */}
              {infoMessage && (
                <div className="p-3 text-xs bg-blue-50 border border-blue-100 text-blue-700 rounded-xl flex items-start gap-1.5 font-medium">
                  <span className="font-bold shrink-0">ℹ️ Info:</span>
                  <span>{infoMessage}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                id="btn_admin_login"
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-600/75 text-white font-bold py-3 px-4 rounded-xl text-xs transition shadow-lg shadow-blue-500/10 active:scale-[0.99]"
              >
                {loading ? (
                  <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span>Login</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Secure Footer */}
          <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-400 font-semibold border-t border-slate-100 pt-4">
            <Lock className="w-3 h-3 text-slate-400" />
            <span>Only authorized administrators can access.</span>
          </div>
        </div>

      </div>
    </div>
  );
}
