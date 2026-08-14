import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useAnimation } from 'framer-motion';
import { Mail, Lock, User as UserIcon, Eye, EyeOff, AlertCircle, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
];

export default function CinematicAuthPage() {
  const navigate = useNavigate();
  const { loginWithEmail, registerWithEmail } = useAuth();
  
  // Form state
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(PRESET_AVATARS[0]);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // UI state
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [introFinished, setIntroFinished] = useState(false);
  
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const logoControls = useAnimation();
  const projectorControls = useAnimation();
  const cardControls = useAnimation();

  useEffect(() => {
    const runIntro = async () => {
      // Start Dark
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Projector turns on
      await projectorControls.start({
        opacity: [0, 0.4, 0.25],
        scale: [0.8, 1.1, 1],
        transition: { duration: 2, ease: "easeOut" }
      });

      // Logo reveal with letter-spacing
      await logoControls.start({
        opacity: 1,
        letterSpacing: "0.2em",
        transition: { duration: 1.5, ease: "easeOut" }
      });

      // Card emerges
      await cardControls.start({
        y: 0,
        opacity: 1,
        filter: "blur(0px)",
        transition: { duration: 1.2, ease: "circOut" }
      });

      setIntroFinished(true);
    };

    if (!prefersReducedMotion) {
      runIntro();
    } else {
      setIntroFinished(true);
    }
  }, [projectorControls, logoControls, cardControls, prefersReducedMotion]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        if (!email || !password) throw new Error('Please enter credentials.');
        await loginWithEmail(email, password);
      } else {
        if (!email || !password || !displayName) throw new Error('Fill all fields.');
        if (password !== confirmPassword) throw new Error('Passwords mismatch.');
        await registerWithEmail(email, password, displayName, selectedAvatar);
      }
      
      setIsSuccess(true);
      // Cinematic exit
      await cardControls.start({
        scale: 0.95,
        opacity: 0,
        filter: "blur(20px)",
        transition: { duration: 0.8, ease: "circIn" }
      });
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Auth failed.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020204] text-white overflow-hidden relative font-sans">
      {/* 1. Cinematic Background Layer */}
      <div className="fixed inset-0 pointer-events-none z-0">
        {/* Subtle Projector Beam */}
        <motion.div
          animate={projectorControls}
          initial={{ opacity: 0, scale: 0.8 }}
          className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[120%] h-[120%] bg-gradient-radial from-white/10 via-transparent to-transparent blur-[120px]"
        />

        {/* Ambient Dark Vignette */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.8)_100%)]" />

        {/* Floating Dust & Film Grain */}
        <div className="absolute inset-0 opacity-[0.05] pointer-events-none mix-blend-screen" style={{
          backgroundImage: 'url("https://www.transparenttextures.com/patterns/stardust.png")',
        }} />
      </div>

      <main className="relative z-10 min-h-screen flex flex-col items-center justify-center p-6">
        {/* 2. Logo Branding Reveal */}
        <motion.div 
          className="mb-12 text-center flex flex-col items-center justify-center"
          initial={{ opacity: 0, letterSpacing: "0.5em" }}
          animate={logoControls}
        >
          <img
            src="/logo.jpg"
            alt="WatchTogether Logo"
            className="w-24 h-24 mb-4 rounded-3xl object-cover border-2 border-white/20 shadow-2xl shadow-red-600/40"
          />
          <h1 className="text-4xl md:text-6xl font-black tracking-tighter text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]">
            WATCHTOGETHER
          </h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={introFinished ? { opacity: 0.5 } : {}}
            className="mt-2 text-xs md:text-sm font-medium tracking-[0.3em] uppercase text-white/70"
          >
            Press play. Stay together.
          </motion.p>
        </motion.div>

        {/* 3. Glass Login Card */}
        <motion.div
          animate={cardControls}
          initial={{ y: 50, opacity: 0, filter: "blur(12px)" }}
          className="w-full max-w-md relative group"
        >
          {/* Breathing Float Motion (only after intro) */}
          <motion.div
            animate={introFinished && !loading ? {
              y: [0, -8, 0],
            } : {}}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            className="relative"
          >
            {/* Card Outer Glow */}
            <div className="absolute -inset-0.5 bg-gradient-to-b from-white/10 to-transparent rounded-[2rem] blur opacity-20 group-hover:opacity-40 transition-opacity duration-700" />
            
            <div className="relative bg-[#0d0d12]/40 backdrop-blur-[32px] border border-white/10 rounded-[2rem] p-8 md:p-10 shadow-2xl overflow-hidden">
              {/* Internal Reflection */}
              <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
              
              <AnimatePresence mode="wait">
                <motion.div
                  key={mode}
                  initial={{ opacity: 0, x: mode === 'login' ? -20 : 20, filter: "blur(10px)" }}
                  animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, x: mode === 'login' ? 20 : -20, filter: "blur(10px)" }}
                  transition={{ duration: 0.6, ease: "circOut" }}
                >
                  <header className="mb-8 text-center">
                    <h2 className="text-2xl font-bold tracking-tight mb-2">
                      {mode === 'login' ? 'Welcome back.' : 'Join the room.'}
                    </h2>
                    <p className="text-sm text-white/40 font-medium">
                      {mode === 'login' ? 'Your next watch is waiting.' : 'Create your account to start hosting.'}
                    </p>
                  </header>

                  {error && (
                    <motion.div 
                      initial={{ scale: 0.9, opacity: 0 }} 
                      animate={{ scale: 1, opacity: 1 }}
                      className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 text-red-400 text-sm"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      {error}
                    </motion.div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-5">
                    {mode === 'register' && (
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] ml-1">Display Name</label>
                        <div className="relative flex items-center">
                          <UserIcon className="absolute left-4 w-4 h-4 text-white/20" />
                          <input
                            type="text"
                            required
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            className="w-full bg-white/[0.03] border border-white/10 rounded-2xl py-3.5 pl-12 pr-4 text-sm focus:outline-none focus:border-red-500/50 focus:bg-white/[0.06] transition-all"
                            placeholder="Alex Cinema"
                          />
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] ml-1">Email</label>
                      <div className="relative flex items-center">
                        <Mail className="absolute left-4 w-4 h-4 text-white/20" />
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full bg-white/[0.03] border border-white/10 rounded-2xl py-3.5 pl-12 pr-4 text-sm focus:outline-none focus:border-red-500/50 focus:bg-white/[0.06] transition-all"
                          placeholder="you@email.com"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] ml-1">Password</label>
                      <div className="relative flex items-center">
                        <Lock className="absolute left-4 w-4 h-4 text-white/20" />
                        <input
                          type={showPassword ? "text" : "password"}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full bg-white/[0.03] border border-white/10 rounded-2xl py-3.5 pl-12 pr-12 text-sm focus:outline-none focus:border-red-500/50 focus:bg-white/[0.06] transition-all"
                          placeholder="••••••••"
                        />
                        <button 
                          type="button" 
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-4 text-white/20 hover:text-white/50 transition-colors"
                        >
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>

                    {mode === 'register' && (
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] ml-1">Confirm Password</label>
                        <input
                          type="password"
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="w-full bg-white/[0.03] border border-white/10 rounded-2xl py-3.5 px-4 text-sm focus:outline-none focus:border-red-500/50 focus:bg-white/[0.06] transition-all"
                          placeholder="••••••••"
                        />
                      </div>
                    )}

                    <motion.button
                      whileHover={{ scale: 1.02, boxShadow: "0 0 20px rgba(239, 68, 68, 0.4)" }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      disabled={loading}
                      className="w-full relative overflow-hidden group/btn bg-gradient-to-br from-red-600 to-orange-600 py-4 rounded-2xl font-bold text-xs tracking-[0.2em] uppercase shadow-lg transition-all"
                    >
                      <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover/btn:translate-x-[100%] transition-transform duration-1000 ease-in-out pointer-events-none" />
                      {loading ? (
                        <span className="flex items-center justify-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Entering...
                        </span>
                      ) : (
                        <span>{mode === 'login' ? 'Enter WatchTogether →' : 'Create Account'}</span>
                      )}
                    </motion.button>
                  </form>

                  <footer className="mt-8 text-center">
                    <button 
                      onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
                      className="text-xs font-semibold text-white/40 hover:text-red-400 transition-colors tracking-wide"
                    >
                      {mode === 'login' ? "Don't have an account? Join the room" : "Already in the room? Sign in"}
                    </button>
                  </footer>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      </main>
    </div>
  );
}
