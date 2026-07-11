import React, { useState } from 'react';
import { Database, Copy, Check, Key, Link, AlertCircle } from 'lucide-react';
import { SUPABASE_SQL_SCHEMA, saveSessionCredentials } from '../lib/supabase';

interface SupabaseConnectGuideProps {
  onConnected: () => void;
}

export default function SupabaseConnectGuide({ onConnected }: SupabaseConnectGuideProps) {
  const [url, setUrl] = useState('');
  const [key, setKey] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const copySchema = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url || !key) {
      setError('Please provide both URL and Anon Key');
      return;
    }
    if (!url.startsWith('http')) {
      setError('Invalid Supabase Project URL');
      return;
    }
    setError('');
    saveSessionCredentials(url, key);
    onConnected();
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-4xl bg-slate-800 rounded-2xl shadow-2xl border border-slate-700/80 overflow-hidden">
        
        {/* Banner */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-8 text-center relative">
          <div className="absolute top-4 right-4 bg-white/10 text-white text-xs px-2.5 py-1 rounded-full backdrop-blur-md font-mono">
            Vercel Ready
          </div>
          <Database className="w-16 h-16 mx-auto mb-4 text-blue-200" />
          <h1 className="text-3xl font-bold tracking-tight text-white">Sinthiya Mobile Shop</h1>
          <p className="text-blue-100 mt-2 max-w-lg mx-auto">
            Connect your Supabase database to unlock full inventory tracking, purchasing, and sales analytics.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-700/60">
          
          {/* Step 1: SQL Editor Schema */}
          <div className="p-8 flex flex-col">
            <div className="flex items-center gap-2 mb-4">
              <span className="w-7 h-7 flex items-center justify-center bg-blue-500/20 text-blue-400 rounded-full font-bold text-sm font-mono">1</span>
              <h2 className="text-lg font-semibold text-white">Database Setup</h2>
            </div>
            
            <p className="text-slate-300 text-sm mb-5 leading-relaxed">
              Create the required PostgreSQL tables by pasting our custom-crafted schema script directly inside your Supabase <strong className="text-blue-400">SQL Editor</strong>.
            </p>

            <div className="bg-slate-950 rounded-xl p-4 font-mono text-xs text-slate-400 h-64 overflow-y-auto border border-slate-900 mb-4 select-all">
              <pre>{SUPABASE_SQL_SCHEMA}</pre>
            </div>

            <button
              id="btn_copy_schema"
              onClick={copySchema}
              className="mt-auto flex items-center justify-center gap-2 bg-slate-700 hover:bg-slate-600 active:scale-95 transition-all text-white font-medium py-3 px-4 rounded-xl text-sm"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span className="text-emerald-400">Schema Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy SQL Schema Script</span>
                </>
              )}
            </button>
          </div>

          {/* Step 2: Connection Credentials */}
          <div className="p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <span className="w-7 h-7 flex items-center justify-center bg-indigo-500/20 text-indigo-400 rounded-full font-bold text-sm font-mono">2</span>
                <h2 className="text-lg font-semibold text-white">Connect Database</h2>
              </div>

              <p className="text-slate-300 text-sm mb-5 leading-relaxed font-sans">
                Set up connection variables inside your <strong className="text-indigo-400">AI Studio Secrets</strong> or enter credentials below to begin testing immediately.
              </p>

              <form onSubmit={handleConnect} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Link className="w-3.5 h-3.5" /> Supabase URL
                  </label>
                  <input
                    id="input_supabase_url"
                    type="text"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://your-project.supabase.co"
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-4 py-3 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 placeholder-slate-600 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5" /> Supabase Anon Key
                  </label>
                  <input
                    id="input_supabase_key"
                    type="password"
                    value={key}
                    onChange={(e) => setKey(e.target.value)}
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-4 py-3 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 placeholder-slate-600 transition"
                  />
                </div>

                {error && (
                  <div className="flex items-start gap-2 text-rose-400 text-xs bg-rose-500/10 p-3 rounded-lg border border-rose-500/20 font-sans">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  id="btn_connect_db"
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-500 active:scale-95 transition-all text-white font-medium py-3 rounded-xl text-sm"
                >
                  Save and Initialize App
                </button>
              </form>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-700/40 text-center">
              <span className="text-xs text-slate-500 leading-snug">
                Credentials entered here are saved temporarily in memory. To persist permanently for deployment, define <strong>VITE_SUPABASE_URL</strong> and <strong>VITE_SUPABASE_ANON_KEY</strong> in your Vercel Environment variables or AI Studio panel.
              </span>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
