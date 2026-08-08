'use client';

import { useState } from 'react';
import Link from 'next/link';
import { 
  Link2, 
  Copy, 
  Check, 
  BarChart3, 
  ExternalLink, 
  ShieldAlert, 
  Database, 
  Zap, 
  ArrowRight,
  Sparkles 
} from 'lucide-react';

export default function HomePage() {
  const [longUrl, setLongUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

  const handleShorten = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);

    if (!longUrl.trim()) {
      setError('Please enter a valid URL.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/shorten`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ longUrl: longUrl.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to shorten URL.');
      }

      setResult(data.data);
      setLongUrl('');
    } catch (err) {
      setError(err.message || 'Server connection error.');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (!result) return;
    navigator.clipboard.writeText(result.shortUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen pb-16">
      {/* Header / Navbar */}
      <header className="border-b border-slate-800/80 glass-panel sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
              <Link2 className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">
              Trim<span className="gradient-text">Link</span>
            </span>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-xs font-mono px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              ● API Online (v1.0)
            </span>
          </div>
        </div>
      </header>

      {/* Hero & Shortener Section */}
      <main className="max-w-4xl mx-auto px-6 pt-16">
        <div className="text-center space-y-4 mb-10">
          <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full glass-panel border border-indigo-500/30 text-xs text-indigo-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Built for High-Scale Resume & Placement Interviews</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white">
            URL Shortener with <span className="gradient-text">Real-Time Analytics</span>
          </h1>
          <p className="text-slate-400 max-w-2xl mx-auto text-base md:text-lg">
            Convert long destination URLs into collision-free Base62 short links with aggregated click tracking and device analytics.
          </p>
        </div>

        {/* Shortener Card */}
        <div className="glass-panel p-8 rounded-2xl shadow-2xl border border-slate-700/50 mb-12">
          <form onSubmit={handleShorten} className="space-y-4">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <input
                  type="url"
                  placeholder="Paste long URL here (e.g. https://github.com/google/gemini-cli)..."
                  value={longUrl}
                  onChange={(e) => setLongUrl(e.target.value)}
                  className="w-full px-4 py-3.5 pl-11 rounded-xl bg-slate-900/80 border border-slate-700/80 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-sm transition-all"
                  required
                />
                <Link2 className="w-5 h-5 absolute left-3.5 top-4 text-slate-500" />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 hover:from-indigo-500 hover:to-sky-400 text-white font-semibold text-sm transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50 flex items-center justify-center space-x-2 min-w-[140px]"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Shorten URL</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Error Message */}
          {error && (
            <div className="mt-4 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center space-x-2">
              <ShieldAlert className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Result Box */}
          {result && (
            <div className="mt-6 p-6 rounded-xl bg-slate-900/90 border border-emerald-500/30 space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400 flex items-center space-x-1.5">
                  <Check className="w-4 h-4" />
                  <span>URL Shortened Successfully</span>
                </span>
                <span className="text-xs text-slate-500 font-mono">Code: {result.shortCode}</span>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 rounded-lg bg-slate-950/80 border border-slate-800">
                <a
                  href={result.shortUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-indigo-400 hover:text-indigo-300 text-base font-semibold truncate flex items-center space-x-1.5"
                >
                  <span>{result.shortUrl}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  onClick={copyToClipboard}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium flex items-center space-x-2 transition-all w-full sm:w-auto justify-center"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-400" />
                      <span>Copy Short Link</span>
                    </>
                  )}
                </button>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-slate-800 text-xs text-slate-400">
                <span className="truncate max-w-[280px]">Target: {result.longUrl}</span>
                <Link
                  href={`/analytics/${result.shortCode}`}
                  className="text-indigo-400 hover:text-indigo-300 font-semibold flex items-center space-x-1"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>View Real-Time Analytics Dashboard &rarr;</span>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* System Design / Interview Concept Cards */}
        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-white flex items-center space-x-2">
            <Zap className="w-5 h-5 text-indigo-400" />
            <span>Interview Design Decisions & CS Concepts</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="glass-card p-5 rounded-xl space-y-2">
              <div className="flex items-center space-x-2 text-indigo-400 font-semibold text-sm">
                <Database className="w-4 h-4" />
                <span>1. Base62 Encoding vs Random Hashes</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                By inserting into Postgres first to obtain a <code>BIGSERIAL</code> integer ID, converting <code>ID &rarr; Base62</code> provides guaranteed uniqueness with <strong>zero hash collisions</strong> and zero database retry loops.
              </p>
            </div>

            <div className="glass-card p-5 rounded-xl space-y-2">
              <div className="flex items-center space-x-2 text-sky-400 font-semibold text-sm">
                <ExternalLink className="w-4 h-4" />
                <span>2. HTTP 302 vs 301 Redirects</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                We use <strong>302 Temporary Redirects</strong> so browsers check our backend on every click. 301 Permanent Redirects are aggressively cached in browser memory, which destroys click analytics tracking.
              </p>
            </div>

            <div className="glass-card p-5 rounded-xl space-y-2">
              <div className="flex items-center space-x-2 text-purple-400 font-semibold text-sm">
                <BarChart3 className="w-4 h-4" />
                <span>3. Push Aggregations to SQL</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                We execute <code>GROUP BY</code> and <code>DATE_TRUNC</code> in PostgreSQL instead of pulling raw click rows into Node.js memory. Supported by composite B-Tree indexes on <code>(url_id, clicked_at)</code>.
              </p>
            </div>

            <div className="glass-card p-5 rounded-xl space-y-2">
              <div className="flex items-center space-x-2 text-emerald-400 font-semibold text-sm">
                <ShieldAlert className="w-4 h-4" />
                <span>4. Rate Limiting Middleware</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                <code>express-rate-limit</code> protects shorten routes (10 req/15m) against DB sequence exhaustion, and redirect routes (100 req/1m) against DoS and brute-force scans.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
