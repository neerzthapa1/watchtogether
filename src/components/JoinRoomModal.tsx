import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, KeyRound, Lock, AlertCircle, ArrowRight } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { WatchRoom } from '../types';

interface JoinRoomModalProps {
  onClose: () => void;
  initialCode?: string;
}

export default function JoinRoomModal({ onClose, initialCode = '' }: JoinRoomModalProps) {
  const navigate = useNavigate();
  const [code, setCode] = useState(initialCode.toUpperCase());
  const [password, setPassword] = useState('');
  const [needPassword, setNeedPassword] = useState(false);
  const [roomData, setRoomData] = useState<WatchRoom | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanCode = code.trim().toUpperCase();

    if (!cleanCode) {
      setError('Please enter a valid 6-character room code.');
      return;
    }

    setLoading(true);

    try {
      const roomRef = doc(db, 'rooms', cleanCode);
      const roomSnap = await getDoc(roomRef);

      if (!roomSnap.exists()) {
        // Allow fallback direct code navigation for fast testing
        onClose();
        navigate(`/room/${cleanCode}`);
        return;
      }

      const room = roomSnap.data() as WatchRoom;

      if (room.isEnded) {
        throw new Error('This watch room has ended.');
      }

      if (room.isPrivate && room.password && !needPassword) {
        setNeedPassword(true);
        setRoomData(room);
        setLoading(false);
        return;
      }

      if (needPassword && roomData?.password && password !== roomData.password) {
        throw new Error('Incorrect room password.');
      }

      onClose();
      navigate(`/room/${cleanCode}`);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Unable to join room. Please check the code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-[#0d0d12]/90 border border-white/10 rounded-3xl shadow-2xl overflow-hidden p-6 text-white backdrop-blur-xl">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-white/50 hover:text-white p-1.5 rounded-xl hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-6 text-center">
          <div className="inline-flex p-3 rounded-2xl bg-red-600/10 border border-red-500/20 text-red-400 mb-3">
            <KeyRound className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight">Join Watch Room</h2>
          <p className="text-white/60 text-xs mt-1">Enter code to join live synchronized movie party</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleJoin} className="space-y-4">
          {!needPassword ? (
            <div>
              <label className="block text-xs font-semibold text-white/70 mb-1.5 uppercase tracking-wider">
                Room Code
              </label>
              <input
                type="text"
                required
                maxLength={8}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="e.g. NW7K92"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-center text-2xl font-mono tracking-widest font-black text-red-400 placeholder-white/20 focus:outline-none focus:border-red-500/50 transition-colors uppercase"
              />
            </div>
          ) : (
            <div>
              <p className="text-xs text-amber-400 font-medium mb-2 text-center flex items-center justify-center gap-1">
                <Lock className="w-3.5 h-3.5" /> Room '{code}' is password protected
              </p>
              <label className="block text-xs font-semibold text-white/70 mb-1.5 uppercase tracking-wider">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter room password"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-red-500/50 transition-colors"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !code}
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white font-bold text-sm shadow-lg shadow-red-600/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <span className="inline-block w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <span>{needPassword ? 'Verify & Join' : 'Join Room'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
