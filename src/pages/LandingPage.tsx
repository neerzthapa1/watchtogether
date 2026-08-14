import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Film, Play, KeyRound, Sparkles, Tv, MessageSquare, Heart, Shield, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [heroCode, setHeroCode] = useState('');

  const handleStartWatching = () => {
    if (currentUser) {
      navigate('/dashboard');
    } else {
      navigate('/auth');
    }
  };

  const handleHeroJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!heroCode.trim()) return;
    navigate(`/room/${heroCode.trim().toUpperCase()}`);
  };

  return (
    <div className="min-h-screen bg-[#050507] text-white flex flex-col justify-between overflow-x-hidden selection:bg-red-500 selection:text-white font-sans">
      {/* Background Decorative Ambient Glows */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-red-600/15 rounded-full blur-[140px]" />
        <div className="absolute top-1/3 -right-40 w-96 h-96 bg-orange-600/15 rounded-full blur-[140px]" />
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 w-3/4 h-64 bg-indigo-900/10 rounded-full blur-[160px]" />
      </div>

      <main className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-24 flex-1 flex flex-col justify-center">
        {/* Hero Section */}
        <div className="text-center max-w-3xl mx-auto flex flex-col items-center">
          <img
            src="/logo.jpg"
            alt="WatchTogether Logo"
            className="w-28 h-28 mb-6 rounded-3xl object-cover border-2 border-white/20 shadow-2xl shadow-red-600/40 hover:scale-105 transition-transform duration-300"
          />

          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 text-white/90 text-xs font-semibold uppercase tracking-wider mb-8 backdrop-blur-md shadow-lg">
            <Sparkles className="w-3.5 h-3.5 text-orange-400" />
            <span>Simultaneous Cinema Sync Engine</span>
          </div>

          <h1 className="text-5xl sm:text-7xl lg:text-8xl font-black tracking-tight text-white leading-[1.05] mb-8">
            WATCH TOGETHER.<br />
            <span className="bg-gradient-to-r from-red-500 via-orange-400 to-amber-300 bg-clip-text text-transparent">
              ANYWHERE.
            </span>
          </h1>

          <p className="text-lg sm:text-xl text-white/80 font-medium leading-relaxed mb-10 max-w-2xl mx-auto flex flex-col gap-2">
            <span>Enjoy with friends!</span>
            <span className="text-sm text-amber-400 bg-amber-500/10 border border-amber-500/20 px-4 py-2 rounded-2xl inline-block font-semibold shadow-lg">
              💡 Don't forget to enable "Desktop Site" mode on mobile!
            </span>
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-14">
            <button
              onClick={handleStartWatching}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white font-bold text-base shadow-xl shadow-red-600/30 transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-3"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>Start Watching Now</span>
            </button>

            <form onSubmit={handleHeroJoin} className="w-full sm:w-auto flex items-center bg-white/5 border border-white/10 rounded-2xl p-1.5 backdrop-blur-md shadow-xl focus-within:border-red-500/50 transition-all">
              <input
                type="text"
                placeholder="Enter Room Code (e.g. NW7K92)"
                value={heroCode}
                onChange={(e) => setHeroCode(e.target.value.toUpperCase())}
                className="bg-transparent px-4 py-2.5 text-sm text-white placeholder-white/40 uppercase font-mono tracking-wider focus:outline-none w-full sm:w-56"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shrink-0 transition-all flex items-center gap-1.5 shadow-md shadow-red-600/20"
              >
                <span>JOIN</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>

          {/* Feature Badges */}
          <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-medium text-white/60 border-t border-white/10 pt-8">
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-green-400" /> Real-time Socket Sync</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-red-400" /> Firebase Storage</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-orange-400" /> Auto Drift Correction</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-amber-400" /> Live Floating Reactions</span>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="mt-24 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-md hover:border-red-500/40 transition-all shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-red-600/10 border border-red-500/20 text-red-500 flex items-center justify-center mb-4">
              <Tv className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Synchronized Playback</h3>
            <p className="text-sm text-white/60 leading-relaxed">
              Host controls play, pause, and seek timeline. Smart drift correction keeps everyone strictly on the exact same second.
            </p>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-md hover:border-orange-500/40 transition-all shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-orange-600/10 border border-orange-500/20 text-orange-400 flex items-center justify-center mb-4">
              <MessageSquare className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Real-Time Chat</h3>
            <p className="text-sm text-white/60 leading-relaxed">
              Instant room chat with member avatars, timestamps, and notifications whenever friends join or leave.
            </p>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-md hover:border-red-500/40 transition-all shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-red-600/10 border border-red-500/20 text-red-400 flex items-center justify-center mb-4">
              <Shield className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Private Watch Rooms</h3>
            <p className="text-sm text-white/60 leading-relaxed">
              Create invite-only watch rooms secured with custom passwords and full host administration controls.
            </p>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-md hover:border-amber-500/40 transition-all shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-amber-600/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mb-4">
              <Heart className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Group Reactions</h3>
            <p className="text-sm text-white/60 leading-relaxed">
              Express emotions live with floating animated emojis over the video screen seen instantly by all room viewers.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-black/40 backdrop-blur-md py-8 text-center text-xs text-white/50">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-gradient-to-tr from-red-600 to-orange-500 flex items-center justify-center">
              <div className="w-0 h-0 border-t-[3px] border-t-transparent border-l-[6px] border-l-white border-b-[3px] border-b-transparent ml-0.5" />
            </div>
            <span className="font-bold text-white">WatchTogether</span>
            <span>• Synchronized Group Streaming Platform</span>
          </div>
          <p>© {new Date().getFullYear()} WatchTogether. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
