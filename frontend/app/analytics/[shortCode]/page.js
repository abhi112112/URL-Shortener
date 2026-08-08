'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import ClicksChart from '../../components/ClicksChart';
import DeviceChart from '../../components/DeviceChart';
import { 
  BarChart3, 
  ArrowLeft, 
  ExternalLink, 
  Copy, 
  Check, 
  MousePointerClick, 
  Globe, 
  Smartphone, 
  Info,
  Calendar
} from 'lucide-react';

export default function AnalyticsPage({ params }) {
  const unwrappedParams = use(params);
  const { shortCode } = unwrappedParams;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

  useEffect(() => {
    async function fetchAnalytics() {
      try {
        setLoading(true);
        const res = await fetch(`${API_BASE_URL}/api/analytics/${shortCode}`);
        const result = await res.json();

        if (!res.ok) {
          throw new Error(result.message || 'Failed to fetch analytics.');
        }

        setData(result.data);
      } catch (err) {
        setError(err.message || 'Could not connect to backend server.');
      } finally {
        setLoading(false);
      }
    }

    if (shortCode) {
      fetchAnalytics();
    }
  }, [shortCode, API_BASE_URL]);

  const copyToClipboard = () => {
    if (!shortCode) return;
    const shortUrl = `${API_BASE_URL}/${shortCode}`;
    navigator.clipboard.writeText(shortUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
          <span className="text-sm font-medium text-slate-400">Loading URL Analytics...</span>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="glass-panel p-8 rounded-2xl max-w-md text-center space-y-4 border border-rose-500/30">
          <h2 className="text-xl font-bold text-rose-400">Analytics Load Error</h2>
          <p className="text-slate-300 text-sm">{error || 'Short code not found.'}</p>
          <Link
            href="/"
            className="inline-flex items-center space-x-2 text-indigo-400 hover:text-indigo-300 font-semibold text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Shortener Home</span>
          </Link>
        </div>
      </div>
    );
  }

  const { longUrl, createdAt, analytics } = data;
  const shortUrl = `${API_BASE_URL}/${shortCode}`;

  return (
    <div className="min-h-screen pb-16">
      {/* Navbar */}
      <header className="border-b border-slate-800/80 glass-panel sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-2 text-slate-300 hover:text-white transition-colors text-sm font-medium">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to URL Shortener</span>
          </Link>
          <div className="flex items-center space-x-2">
            <BarChart3 className="w-5 h-5 text-indigo-400" />
            <span className="text-sm font-bold text-white">Analytics Dashboard</span>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 pt-10 space-y-8">
        {/* URL Header Card */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-700/50 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center space-x-3">
                <span className="px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono text-xs font-semibold">
                  /{shortCode}
                </span>
                <span className="text-xs text-slate-400 flex items-center space-x-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Created: {new Date(createdAt).toLocaleDateString()}</span>
                </span>
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-white truncate max-w-2xl">
                {longUrl}
              </h1>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={copyToClipboard}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center space-x-2 transition-all border border-slate-700"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                    <span>Copy Short URL</span>
                  </>
                )}
              </button>

              <a
                href={shortUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center space-x-2 transition-all shadow-lg shadow-indigo-600/20"
              >
                <span>Test Link</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Top Stat Metric */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-card p-6 rounded-2xl flex items-center space-x-4 border-l-4 border-l-indigo-500">
            <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400">
              <MousePointerClick className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Total Clicks</span>
              <div className="text-3xl font-extrabold text-white mt-0.5">{analytics.totalClicks}</div>
            </div>
          </div>

          <div className="glass-card p-6 rounded-2xl flex items-center space-x-4 border-l-4 border-l-sky-500">
            <div className="p-3 rounded-xl bg-sky-500/10 text-sky-400">
              <Globe className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Top Referrer</span>
              <div className="text-xl font-bold text-white mt-0.5 truncate max-w-[180px]">
                {analytics.topReferrers[0]?.referrer || 'Direct'}
              </div>
            </div>
          </div>

          <div className="glass-card p-6 rounded-2xl flex items-center space-x-4 border-l-4 border-l-purple-500">
            <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400">
              <Smartphone className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Primary Device</span>
              <div className="text-xl font-bold text-white mt-0.5">
                {analytics.deviceBreakdown[0]?.device || 'Desktop'}
              </div>
            </div>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Clicks Over Time (2 cols) */}
          <div className="lg:col-span-2 glass-panel p-6 rounded-2xl border border-slate-700/50 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">Clicks Over Time</h2>
              <span className="text-xs text-slate-400">Time-Series Aggregation</span>
            </div>
            <ClicksChart data={analytics.clicksOverTime} />
          </div>

          {/* Device Type Breakdown (1 col) */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-700/50 space-y-4">
            <h2 className="text-base font-bold text-white">Device Type Breakdown</h2>
            <DeviceChart data={analytics.deviceBreakdown} />
          </div>
        </div>

        {/* Referrers Table */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-700/50 space-y-4">
          <h2 className="text-base font-bold text-white">Top Referrers Breakdown</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase bg-slate-900/60 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Referrer Domain</th>
                  <th className="py-3 px-4 text-right">Click Count</th>
                  <th className="py-3 px-4 text-right">Traffic Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {analytics.topReferrers.map((row, idx) => {
                  const percentage = analytics.totalClicks > 0 
                    ? ((row.count / analytics.totalClicks) * 100).toFixed(1) 
                    : 0;

                  return (
                    <tr key={idx} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-4 font-medium text-slate-200">{row.referrer}</td>
                      <td className="py-3 px-4 text-right font-mono text-indigo-400">{row.count}</td>
                      <td className="py-3 px-4 text-right text-slate-400">{percentage}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Interview Prep Explanation Box */}
        <div className="glass-panel p-6 rounded-2xl border border-indigo-500/30 bg-indigo-950/20 space-y-3">
          <div className="flex items-center space-x-2 text-indigo-400 font-bold text-sm">
            <Info className="w-4 h-4" />
            <span>Interview Question: "Why Next.js here vs traditional React SPA?"</span>
          </div>
          <ul className="text-xs text-slate-300 space-y-1.5 list-disc list-inside leading-relaxed">
            <li>
              <strong>Server Component Capabilities & SEO Meta Tags:</strong> In Next.js, we can render dynamic meta tags (OpenGraph title, image preview) on the shortened link pages so social media previews (Twitter, WhatsApp) work seamlessly.
            </li>
            <li>
              <strong>Unified API & Fast Client Routing:</strong> Next.js client-side navigation allows instant dashboard tab switches without full page reloads.
            </li>
          </ul>
        </div>
      </main>
    </div>
  );
}
