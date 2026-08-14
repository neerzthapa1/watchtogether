import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface SplashScreenProps {
  onFinish?: () => void;
  duration?: number;
}

export default function SplashScreen({ onFinish, duration = 2000 }: SplashScreenProps) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
    }, duration);

    return () => clearTimeout(timer);
  }, [duration]);

  return (
    <AnimatePresence onExitComplete={onFinish}>
      {isVisible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ 
            opacity: 0, 
            scale: 1.03,
            filter: 'blur(6px)',
            transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } 
          }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#030305] text-white overflow-hidden selection:bg-red-500 font-sans"
        >
          {/* Ambient Background Radial Glows */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <motion.div 
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 0.25, scale: 1 }}
              transition={{ duration: 1.2, ease: 'easeOut' }}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[450px] h-[450px] sm:w-[550px] sm:h-[550px] bg-gradient-to-tr from-red-600 via-orange-500 to-amber-400 rounded-full blur-[140px] opacity-25"
            />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.85)_100%)]" />
          </div>

          {/* Center Brand Container */}
          <div className="relative z-10 flex flex-col items-center justify-center p-6 text-center max-w-lg mx-auto">
            {/* Logo Wrapper with Glow */}
            <motion.div
              initial={{ scale: 0.85, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="relative mb-6 group"
            >
              {/* Backlight Pulse */}
              <div className="absolute -inset-2 rounded-3xl bg-gradient-to-tr from-red-600 to-orange-500 opacity-40 blur-xl group-hover:opacity-75 transition-opacity" />
              
              <img
                src="/logo.jpg"
                alt="WatchTogether Logo"
                className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-3xl object-cover border-2 border-white/20 shadow-2xl shadow-red-600/50"
              />
            </motion.div>

            {/* App Brand Name */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.15, ease: 'easeOut' }}
              className="space-y-2"
            >
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white drop-shadow-md">
                WATCH<span className="text-red-500">TOGETHER</span>
              </h1>
              <motion.p 
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.75 }}
                transition={{ duration: 0.6, delay: 0.3 }}
                className="text-xs sm:text-sm font-medium tracking-wider text-white/70"
              >
                Your movie. Your people. One perfect moment.
              </motion.p>
            </motion.div>

            {/* Minimal Smooth Progress Loader */}
            <motion.div
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: '160px' }}
              transition={{ duration: 0.4, delay: 0.35 }}
              className="mt-8 h-1 bg-white/10 rounded-full overflow-hidden relative shadow-inner"
            >
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '0%' }}
                transition={{ duration: 1.3, delay: 0.35, ease: [0.65, 0, 0.35, 1] }}
                className="h-full w-full bg-gradient-to-r from-red-600 via-orange-500 to-amber-400 rounded-full shadow-lg shadow-red-500/50"
              />
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
