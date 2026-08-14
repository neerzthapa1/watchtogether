import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Film, PlusCircle, LogIn, LogOut, User as UserIcon, Video, Sparkles, KeyRound, Monitor } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { clearDevicePreference, getDevicePreference } from './DeviceSelectionScreen';
import { useDevice } from '../context/DeviceContext';
import AuthModal from './AuthModal';
import CreateRoomModal from './CreateRoomModal';
import JoinRoomModal from './JoinRoomModal';

export default function Navbar() {
  const { currentUser, logout } = useAuth();
  const { device, isMobile } = useDevice();
  const navigate = useNavigate();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 bg-black/40 backdrop-blur-md border-b border-white/10 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <img
              src="/logo.jpg"
              alt="WatchTogether Logo"
              className="w-10 h-10 rounded-xl object-cover border border-white/20 shadow-lg shadow-red-600/30 group-hover:scale-105 transition-transform"
            />
            <span className="font-extrabold text-xl tracking-tight text-white">
              WATCH<span className="text-red-500">TOGETHER</span>
            </span>
          </Link>

          {/* Actions */}
          <div className="flex items-center gap-3">
            {currentUser ? (
              <>
                <button
                  onClick={() => setShowJoinModal(true)}
                  className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/90 border border-white/10 text-sm font-medium transition-all"
                >
                  <KeyRound className="w-4 h-4 text-red-400" />
                  Join Code
                </button>

                <button
                  onClick={() => setShowCreateModal(true)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white text-sm font-semibold shadow-lg shadow-red-600/25 transition-all hover:-translate-y-0.5 active:translate-y-0"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Create Room</span>
                </button>

                <Link
                  to="/my-videos"
                  className="hidden md:flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/80 hover:text-white border border-white/10 text-sm font-medium transition-all"
                >
                  <Video className="w-4 h-4 text-orange-400" />
                  My Videos
                </Link>

                {/* Profile Avatar Dropdown */}
                <div className="relative ml-1">
                  <button
                    onClick={() => setShowProfileMenu(!showProfileMenu)}
                    className="flex items-center gap-2 p-1 rounded-full hover:ring-2 hover:ring-red-500/50 transition-all"
                  >
                    <img
                      src={currentUser.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                      alt={currentUser.displayName}
                      className="w-9 h-9 rounded-full object-cover border border-white/20"
                    />
                  </button>

                  {showProfileMenu && (
                    <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-[#0a0a0d]/90 backdrop-blur-xl border border-white/10 shadow-2xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                      <div className="px-4 py-2.5 border-b border-white/10">
                        <p className="text-sm font-semibold text-white truncate">{currentUser.displayName}</p>
                        <p className="text-xs text-white/50 truncate">{currentUser.email}</p>
                      </div>

                      <Link
                        to="/dashboard"
                        onClick={() => setShowProfileMenu(false)}
                        className="flex items-center gap-2 px-4 py-2 text-sm text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                      >
                        <UserIcon className="w-4 h-4 text-white/50" />
                        Dashboard
                      </Link>

                      <Link
                        to="/my-videos"
                        onClick={() => setShowProfileMenu(false)}
                        className="flex items-center gap-2 px-4 py-2 text-sm text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                      >
                        <Video className="w-4 h-4 text-white/50" />
                        My Uploaded Videos
                      </Link>

                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          clearDevicePreference();
                          window.location.reload();
                        }}
                        className="w-full flex items-center justify-between px-4 py-2 text-sm text-white/80 hover:text-white hover:bg-white/10 text-left transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <Monitor className="w-4 h-4 text-white/50" />
                          <span>Change Device</span>
                        </div>
                        <span className="text-[10px] bg-red-500/20 text-red-400 border border-red-500/30 px-2 py-0.5 rounded-full font-bold uppercase">
                          {device}
                        </span>
                      </button>

                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          logout();
                          navigate('/');
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 hover:text-red-300 text-left transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white text-sm font-semibold shadow-lg shadow-red-600/25 transition-all"
              >
                <LogIn className="w-4 h-4" />
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Modals */}
      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}
      {showCreateModal && <CreateRoomModal onClose={() => setShowCreateModal(false)} />}
      {showJoinModal && <JoinRoomModal onClose={() => setShowJoinModal(false)} />}
    </>
  );
}
