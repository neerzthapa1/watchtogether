import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Smartphone, Monitor } from 'lucide-react';

export type DevicePreference = 'mobile' | 'desktop';

const STORAGE_KEY = 'watchTogetherDevice';

export function getDevicePreference(): DevicePreference | null {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === 'mobile' || saved === 'desktop') return saved;
  return null;
}

export function setDevicePreference(device: DevicePreference) {
  localStorage.setItem(STORAGE_KEY, device);
}

export function clearDevicePreference() {
  localStorage.removeItem(STORAGE_KEY);
}

interface DeviceSelectionScreenProps {
  onSelect: (device: DevicePreference) => void;
}

export default function DeviceSelectionScreen({ onSelect }: DeviceSelectionScreenProps) {
  const [selected, setSelected] = useState<DevicePreference | null>(null);
  const [isExiting, setIsExiting] = useState(false);

  const handleSelect = (device: DevicePreference) => {
    if (isExiting) return;
    setSelected(device);
    setDevicePreference(device);
    // Brief pause to show the selected state before transitioning
    setTimeout(() => {
      setIsExiting(true);
    }, 400);
  };

  const devices = [
    {
      id: 'mobile' as DevicePreference,
      icon: Smartphone,
      name: 'Mobile',
      description: 'Optimized for phones and touch controls',
      gradient: 'from-violet-600 to-indigo-600',
      glowColor: 'shadow-violet-600/40',
      borderActive: 'border-violet-500',
      bgGlow: 'from-violet-600 to-indigo-500',
    },
    {
      id: 'desktop' as DevicePreference,
      icon: Monitor,
      name: 'PC / Desktop',
      description: 'Optimized for larger screens, keyboard and mouse',
      gradient: 'from-red-600 to-orange-600',
      glowColor: 'shadow-red-600/40',
      borderActive: 'border-red-500',
      bgGlow: 'from-red-600 to-orange-500',
    },
  ];

  return (
    <AnimatePresence onExitComplete={() => onSelect(selected!)}>
      {!isExiting && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{
            opacity: 0,
            scale: 1.03,
            filter: 'blur(10px)',
            transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
          }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#030305] text-white overflow-hidden font-sans"
        >
          {/* Ambient Background */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <motion.div
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 0.18, scale: 1 }}
              transition={{ duration: 1.5, ease: 'easeOut' }}
              className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-tr from-red-600 via-orange-500 to-amber-400 rounded-full blur-[160px]"
            />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.9)_100%)]" />
          </div>

          {/* Content */}
          <div className="relative z-10 flex flex-col items-center w-full max-w-2xl px-6">
            {/* Logo */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="mb-3"
            >
              <img
                src="/logo.jpg"
                alt="WatchTogether"
                className="w-14 h-14 rounded-2xl object-cover border border-white/15 shadow-lg shadow-red-600/30"
              />
            </motion.div>

            {/* Heading */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
              className="text-center mb-10"
            >
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white mb-2">
                Where are you watching?
              </h1>
              <p className="text-sm sm:text-base text-white/45 font-medium">
                Choose your viewing experience
              </p>
            </motion.div>

            {/* Device Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 w-full">
              {devices.map((device, index) => {
                const Icon = device.icon;
                const isSelected = selected === device.id;

                return (
                  <motion.button
                    key={device.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.5,
                      delay: 0.2 + index * 0.1,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    onClick={() => handleSelect(device.id)}
                    className={`
                      relative group rounded-2xl p-6 sm:p-8 text-left transition-all duration-300 cursor-pointer
                      border backdrop-blur-xl overflow-hidden
                      ${
                        isSelected
                          ? `bg-white/10 ${device.borderActive} border-2 shadow-2xl ${device.glowColor} scale-[1.02]`
                          : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.08] hover:border-white/20 hover:shadow-xl hover:shadow-black/30 hover:-translate-y-1'
                      }
                    `}
                  >
                    {/* Selection Glow Background */}
                    {isSelected && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 0.15, scale: 1.2 }}
                        transition={{ duration: 0.4 }}
                        className={`absolute inset-0 bg-gradient-to-tr ${device.bgGlow} blur-2xl rounded-2xl`}
                      />
                    )}

                    {/* Card Content */}
                    <div className="relative z-10 flex flex-col items-center text-center gap-4">
                      {/* Icon Container */}
                      <div
                        className={`
                          w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center transition-all duration-300
                          ${
                            isSelected
                              ? `bg-gradient-to-tr ${device.gradient} shadow-lg ${device.glowColor}`
                              : 'bg-white/[0.06] group-hover:bg-white/10'
                          }
                        `}
                      >
                        <Icon
                          className={`w-8 h-8 sm:w-10 sm:h-10 transition-colors duration-300 ${
                            isSelected ? 'text-white' : 'text-white/60 group-hover:text-white/80'
                          }`}
                          strokeWidth={1.5}
                        />
                      </div>

                      {/* Text */}
                      <div>
                        <h3
                          className={`text-lg sm:text-xl font-bold tracking-tight mb-1 transition-colors duration-300 ${
                            isSelected ? 'text-white' : 'text-white/85 group-hover:text-white'
                          }`}
                        >
                          {device.name}
                        </h3>
                        <p
                          className={`text-xs sm:text-sm leading-relaxed transition-colors duration-300 ${
                            isSelected ? 'text-white/70' : 'text-white/40 group-hover:text-white/55'
                          }`}
                        >
                          {device.description}
                        </p>
                      </div>

                      {/* Selected Check */}
                      {isSelected && (
                        <motion.div
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                          className={`w-7 h-7 rounded-full bg-gradient-to-tr ${device.gradient} flex items-center justify-center shadow-lg ${device.glowColor}`}
                        >
                          <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                          </svg>
                        </motion.div>
                      )}
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
