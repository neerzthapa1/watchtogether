import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Play, Pause, Volume2, VolumeX, Maximize, Copy, Check, Users, MessageSquare, 
  Settings, Power, AlertCircle, Share2, Sparkles, Send, ShieldAlert, KeyRound, Wifi, WifiOff, Video, RefreshCw,
  Tv, Monitor, Maximize2, Minimize2, PanelRightClose, PanelRightOpen, Smile, Clock, ChevronRight, Loader2
} from 'lucide-react';
import { doc, updateDoc, onSnapshot } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { 
  getSocket, joinRoomSocket, leaveRoomSocket, emitVideoPlay, emitVideoPause, 
  emitVideoSeek, requestSyncState, sendChatMessage, sendReaction, updateHostSettings, kickUser, endRoomSession 
} from '../services/socket';
import { WatchRoom, Participant, ChatMessage, ReactionEvent, RoomSettings, PlaybackState } from '../types';
import { SAMPLE_VIDEOS } from '../data/sampleVideos';
import { parseVideoSource } from '../utils/videoUrlParser';
import ReactionOverlay from '../components/ReactionOverlay';
import RoomSettingsModal from '../components/RoomSettingsModal';
import { useDevice } from '../context/DeviceContext';

export default function WatchRoomPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { device, isMobile } = useDevice();

  const videoRef = useRef<HTMLVideoElement>(null);
  const videoContainerRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const [room, setRoom] = useState<WatchRoom | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [reactions, setReactions] = useState<ReactionEvent[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [activeTab, setActiveTab] = useState<'chat' | 'people' | 'info'>('chat');
  const [mobileTab, setMobileTab] = useState<'watch' | 'chat' | 'people' | 'more'>('watch');

  // Screen sizing & chat sidebar states
  const [screenSize, setScreenSize] = useState<'compact' | 'standard' | 'theater'>('standard');
  const [chatCollapsed, setChatCollapsed] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Desktop auto-hide controls
  const [controlsVisible, setControlsVisible] = useState(true);
  const controlsHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showControlsTemporarily = () => {
    setControlsVisible(true);
    if (controlsHideTimerRef.current) clearTimeout(controlsHideTimerRef.current);
    controlsHideTimerRef.current = setTimeout(() => {
      setControlsVisible(false);
    }, 3000);
  };

  const chatCollapsedRef = useRef(chatCollapsed);
  useEffect(() => {
    chatCollapsedRef.current = chatCollapsed;
  }, [chatCollapsed]);

  const toggleChatPanel = () => {
    setChatCollapsed((prev) => {
      if (prev) setUnreadCount(0);
      return !prev;
    });
  };

  const formatMessageTime = (timestamp?: number) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'syncing' | 'disconnected'>('syncing');
  const [needInteraction, setNeedInteraction] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pendingPlayback, setPendingPlayback] = useState<PlaybackState | null>(null);
  const [initialPlaybackApplied, setInitialPlaybackApplied] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const hasJoinedRoomRef = useRef(false);
  const [roomEnded, setRoomEnded] = useState(false);

  useEffect(() => {
    // Ensure we have pending playback, the video element, and the video source is loaded
    if (!pendingPlayback || initialPlaybackApplied || !videoRef.current || !room?.videoUrl) return;

    const video = videoRef.current;
    const applyPlayback = () => {
      const playback = pendingPlayback;
      if (!playback) return;

      video.playbackRate = playback.playbackRate ?? 1;
      if (Math.abs(video.currentTime - playback.currentTime) > 0.5) {
        video.currentTime = playback.currentTime;
      }

      if (playback.isPlaying) {
        video.play().catch(() => setNeedInteraction(true));
      } else {
        video.pause();
      }

      setIsPlaying(playback.isPlaying);
      setSyncStatus('synced');
      setInitialPlaybackApplied(true);
    };

    if (video.readyState >= 1) {
      applyPlayback();
      return;
    }

    video.addEventListener('loadedmetadata', applyPlayback, { once: true });
    return () => {
      video.removeEventListener('loadedmetadata', applyPlayback);
    };
  }, [pendingPlayback, initialPlaybackApplied, room?.videoUrl]);
  const [kickedMessage, setKickedMessage] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [customInputUrl, setCustomInputUrl] = useState('');
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  const isHost = currentUser?.uid === room?.hostId;
  const canControl = isHost || (room?.settings.everyoneCanControl ?? false);

  const toggleFullscreen = () => {
    if (!videoContainerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      videoContainerRef.current.requestFullscreen().catch(() => {});
    }
  };

  const handleUpdateVideoUrl = async (newUrl: string, newTitle?: string) => {
    if (!newUrl || !newUrl.trim()) return;
    setVideoError(false);
    const parsed = parseVideoSource(newUrl.trim());
    let updatedTitle = newTitle;
    if (!updatedTitle || updatedTitle === 'Custom Movie Stream') {
      if (parsed.type === 'youtube') updatedTitle = 'YouTube Stream';
      else if (parsed.type === 'vimeo') updatedTitle = 'Vimeo Stream';
      else if (parsed.type === 'gdrive') updatedTitle = 'Google Drive Stream';
      else updatedTitle = 'Custom Stream';
    }

    if (room) {
      const updatedRoom = {
        ...room,
        videoUrl: newUrl.trim(),
        videoTitle: updatedTitle,
      };
      setRoom(updatedRoom);

      // Save to Firestore
      try {
        await updateDoc(doc(db, 'rooms', room.roomId), {
          videoUrl: newUrl.trim(),
          videoTitle: updatedTitle,
        });
      } catch (err) {
        console.warn('Error updating video URL in Firestore:', err);
      }

      // Broadcast via socket
      const socket = getSocket();
      socket.emit('video:change-source', {
        roomId: room.roomId,
        videoUrl: newUrl.trim(),
        videoTitle: updatedTitle,
      });
    }
  };

  const handleUseSampleVideo = (url?: string, title?: string) => {
    const sampleUrl = url || 'https://vjs.zencdn.net/v/oceans.mp4';
    const sampleTitle = title || 'Oceans HD';
    handleUpdateVideoUrl(sampleUrl, sampleTitle);
  };

  // Automatically reset video error when room videoUrl updates
  useEffect(() => {
    if (room?.videoUrl) {
      setVideoError(false);
    }
  }, [room?.videoUrl]);

  // Load room data in real-time from Firestore
  useEffect(() => {
    if (!roomId) return;

    const roomRef = doc(db, 'rooms', roomId.toUpperCase());
    const unsubscribe = onSnapshot(
      roomRef,
      (snap) => {
        if (snap.exists()) {
          const roomData = snap.data() as WatchRoom;
          setRoom((prev) => {
            if (!prev) return roomData;
            return {
              ...prev,
              ...roomData,
              // Retain current socket playback/videoUrl if already populated
              videoUrl: roomData.videoUrl || prev.videoUrl,
              videoTitle: roomData.videoTitle || prev.videoTitle,
            };
          });
          if (roomData.videoUrl) {
            setVideoError(false);
          }
        } else {
          // Fallback room object if direct code used or not in DB
          setRoom((prev) => prev || {
            roomId: roomId.toUpperCase(),
            name: `Watch Room ${roomId.toUpperCase()}`,
            hostId: currentUser?.uid || 'guest',
            hostDisplayName: currentUser?.displayName || 'Host',
            videoId: 'demo',
            videoUrl: '',
            videoTitle: 'Waiting for Host Video...',
            isPrivate: false,
            playback: { isPlaying: false, currentTime: 0, playbackRate: 1, updatedAt: Date.now() },
            settings: { chatEnabled: true, reactionsEnabled: true, everyoneCanControl: false },
            createdAt: Date.now(),
          });
        }
      },
      (err) => {
        console.warn('Firestore room snapshot listener error:', err);
      }
    );

    return () => unsubscribe();
  }, [roomId, currentUser]);

  // Connect Socket.IO
  useEffect(() => {
    if (!roomId || !currentUser) return;

    const socket = getSocket();

    socket.on('room:initial-state', (data) => {
      console.log('[WATCHROOM CLIENT] Received room:initial-state:', data);
      setParticipants(data.participants || []);

      if (data.chatHistory && Array.isArray(data.chatHistory) && data.chatHistory.length > 0) {
        setMessages(data.chatHistory);
      }

      if (data.settings) {
        setRoom((prev) => (prev ? { ...prev, settings: data.settings } : prev));
      }

      setRoom((prev) =>
        prev
          ? {
              ...prev,
              hostId: data.hostId || prev.hostId,
              videoUrl: data.videoUrl !== undefined ? data.videoUrl : prev.videoUrl,
              videoTitle: data.videoTitle || prev.videoTitle,
              playback: data.playback || prev.playback,
            }
          : {
              roomId: roomId.toUpperCase(),
              name: `Watch Room ${roomId.toUpperCase()}`,
              hostId: data.hostId,
              hostDisplayName: currentUser?.displayName || 'Host',
              videoId: 'unknown',
              videoUrl: data.videoUrl || '',
              videoTitle: data.videoTitle || 'Video Stream',
              isPrivate: false,
              playback: data.playback || { isPlaying: false, currentTime: 0, playbackRate: 1, updatedAt: Date.now() },
              settings: data.settings || { chatEnabled: true, reactionsEnabled: true, everyoneCanControl: false },
              createdAt: Date.now(),
            }
      );
      setVideoError(false);

      if (data.playback) {
        setPendingPlayback(data.playback);
        setInitialPlaybackApplied(false);
      }

      setSyncStatus('synced');
    });

    socket.on('presence:update', (updatedParticipants: Participant[]) => {
      console.log('[WATCHROOM CLIENT] presence:update received:', updatedParticipants);
      setParticipants(updatedParticipants || []);
    });

    socket.on('video:play', ({ currentTime: targetTime, playbackRate = 1 }) => {
      console.log('[WATCHROOM CLIENT] Received video:play:', targetTime);
      if (videoRef.current) {
        videoRef.current.playbackRate = playbackRate;
        if (Math.abs(videoRef.current.currentTime - targetTime) > 0.5) {
          videoRef.current.currentTime = targetTime;
        }
        videoRef.current.play().catch(() => {
          if (videoRef.current) {
            videoRef.current.muted = true;
            setIsMuted(true);
            videoRef.current.play().catch(() => setNeedInteraction(true));
          } else {
            setNeedInteraction(true);
          }
        });
      }
      setIsPlaying(true);
      setSyncStatus('synced');
    });

    socket.on('video:pause', ({ currentTime: targetTime, playbackRate = 1 }) => {
      console.log('[WATCHROOM CLIENT] Received video:pause:', targetTime);
      if (videoRef.current) {
        videoRef.current.playbackRate = playbackRate;
        if (Math.abs(videoRef.current.currentTime - targetTime) > 0.5) {
          videoRef.current.currentTime = targetTime;
        }
        videoRef.current.pause();
      }
      setIsPlaying(false);
      setSyncStatus('synced');
    });

    socket.on('video:seek', ({ currentTime: targetTime, playbackRate = 1 }) => {
      console.log('[WATCHROOM CLIENT] Received video:seek:', targetTime);
      if (videoRef.current) {
        videoRef.current.playbackRate = playbackRate;
        videoRef.current.currentTime = targetTime;
      }
      setCurrentTime(targetTime);
      setSyncStatus('synced');
    });

    socket.on('video:sync-response', ({ currentTime: targetTime, isPlaying: hostIsPlaying, playbackRate = 1 }) => {
      if (videoRef.current) {
        videoRef.current.playbackRate = playbackRate;
        const drift = Math.abs(videoRef.current.currentTime - targetTime);
        if (drift > 0.5) {
          videoRef.current.currentTime = targetTime;
        }
        if (hostIsPlaying && videoRef.current.paused) {
          videoRef.current.play().catch(() => {
            if (videoRef.current) {
              videoRef.current.muted = true;
              setIsMuted(true);
              videoRef.current.play().catch(() => setNeedInteraction(true));
            } else {
              setNeedInteraction(true);
            }
          });
        } else if (!hostIsPlaying && !videoRef.current.paused) {
          videoRef.current.pause();
        }
      }
      setIsPlaying(hostIsPlaying);
      setSyncStatus('synced');
    });

    socket.on('chat:message', (chatMsg: ChatMessage) => {
      console.log('[WATCHROOM CLIENT] Received chat:message:', chatMsg);
      setMessages((prev) => {
        if (prev.some((m) => m.messageId === chatMsg.messageId)) return prev;
        return [...prev, chatMsg];
      });
      if (chatCollapsedRef.current) {
        setUnreadCount((prev) => prev + 1);
      }
    });

    socket.on('chat:system-message', (sysMsg) => {
      setMessages((prev) => {
        if (prev.some((m) => m.messageId === sysMsg.messageId)) return prev;
        return [...prev, { ...sysMsg, userId: 'system', displayName: 'System', isSystem: true, roomId: roomId.toUpperCase() }];
      });
    });

    socket.on('reaction', (reactEvt: ReactionEvent) => {
      setReactions((prev) => [...prev, reactEvt]);
      setTimeout(() => {
        setReactions((prev) => prev.filter((r) => r.id !== reactEvt.id));
      }, 2800);
    });

    socket.on('room:settings-changed', (newSettings: RoomSettings) => {
      setRoom((prev) => (prev ? { ...prev, settings: newSettings } : prev));
    });

    socket.on('video:source-changed', ({ videoUrl, videoTitle }) => {
      console.log('[WATCHROOM CLIENT] Received video:source-changed:', videoUrl, videoTitle);
      setRoom((prev) => (prev ? { ...prev, videoUrl, videoTitle } : prev));
      setVideoError(false);
      setInitialPlaybackApplied(false);
      requestSyncState(roomId.toUpperCase());
    });

    socket.on('room:kicked', (msg) => {
      setKickedMessage(msg || 'You were kicked from this room.');
    });

    socket.on('room:ended', () => {
      setRoomEnded(true);
    });

    socket.on('disconnect', () => {
      setSyncStatus('disconnected');
      setSocketConnected(false);
      hasJoinedRoomRef.current = false;
    });

    socket.on('connect', () => {
      console.log('⚡ Socket connected/reconnected inside WatchRoomPage');
      setSyncStatus('synced');
      setSocketConnected(true);
      hasJoinedRoomRef.current = false;
    });

    // Mark initial socket connection state
    if (socket.connected) {
      setSocketConnected(true);
    }

    // Periodic Drift Correction Sync check every 4 seconds
    const interval = setInterval(() => {
      if (roomId) requestSyncState(roomId.toUpperCase());
    }, 4000);

    return () => {
      clearInterval(interval);
      leaveRoomSocket(roomId.toUpperCase());
      socket.off('room:initial-state');
      socket.off('presence:update');
      socket.off('video:play');
      socket.off('video:pause');
      socket.off('video:seek');
      socket.off('video:sync-response');
      socket.off('chat:message');
      socket.off('chat:system-message');
      socket.off('reaction');
      socket.off('room:settings-changed');
      socket.off('room:kicked');
      socket.off('room:ended');
    };
  }, [roomId, currentUser]);

  useEffect(() => {
    if (!roomId || !currentUser || !socketConnected) return;
    if (hasJoinedRoomRef.current) return;

    console.log('[WATCHROOM CLIENT] Emitting join-room socket event for:', roomId.toUpperCase());
    joinRoomSocket(
      roomId.toUpperCase(),
      {
        uid: currentUser.uid,
        displayName: currentUser.displayName || 'Guest',
        photoURL: currentUser.photoURL,
      },
      room?.videoUrl,
      room?.videoTitle
    );
    hasJoinedRoomRef.current = true;
  }, [roomId, currentUser, socketConnected, room?.videoUrl, room?.videoTitle]);

  // Scroll chat to bottom on new messages
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  // Video Element Control Handlers
  const togglePlay = async () => {
    if (!videoRef.current || !canControl || !roomId) return;

    if (videoRef.current.paused) {
      const cur = videoRef.current.currentTime;
      const rate = videoRef.current.playbackRate || 1;
      videoRef.current.play().catch(() => {});
      setIsPlaying(true);
      emitVideoPlay(roomId.toUpperCase(), cur, rate);
      try {
        await updateDoc(doc(db, 'rooms', roomId.toUpperCase()), {
          'playback.isPlaying': true,
          'playback.currentTime': cur,
          'playback.playbackRate': rate,
          'playback.updatedAt': Date.now(),
        });
      } catch (err) {
        /* ignore */
      }
    } else {
      const cur = videoRef.current.currentTime;
      const rate = videoRef.current.playbackRate || 1;
      videoRef.current.pause();
      setIsPlaying(false);
      emitVideoPause(roomId.toUpperCase(), cur, rate);
      try {
        await updateDoc(doc(db, 'rooms', roomId.toUpperCase()), {
          'playback.isPlaying': false,
          'playback.currentTime': cur,
          'playback.playbackRate': rate,
          'playback.updatedAt': Date.now(),
        });
      } catch (err) {
        /* ignore */
      }
    }
  };

  const handleSeek = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!videoRef.current || !canControl || !roomId) return;
    const seekTime = parseFloat(e.target.value);
    const rate = videoRef.current.playbackRate || 1;
    videoRef.current.currentTime = seekTime;
    setCurrentTime(seekTime);
    emitVideoSeek(roomId.toUpperCase(), seekTime, rate);
    try {
      await updateDoc(doc(db, 'rooms', roomId.toUpperCase()), {
        'playback.currentTime': seekTime,
        'playback.playbackRate': rate,
        'playback.updatedAt': Date.now(),
      });
    } catch (err) {
      /* ignore */
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !currentUser || !roomId) return;
    sendChatMessage(roomId.toUpperCase(), chatInput.trim(), {
      uid: currentUser.uid,
      displayName: currentUser.displayName,
      photoURL: currentUser.photoURL,
    });
    setChatInput('');
  };

  const handleSendEmoji = (emoji: string) => {
    if (!currentUser || !roomId) return;
    sendReaction(roomId.toUpperCase(), emoji, {
      uid: currentUser.uid,
      displayName: currentUser.displayName,
    });
  };

  const copyShareLink = () => {
    const link = `${window.location.origin}/room/${roomId?.toUpperCase()}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (kickedMessage || roomEnded) {
    return (
      <div className="min-h-screen bg-[#050507] flex items-center justify-center p-4 text-white">
        <div className="max-w-md w-full bg-white/5 border border-white/10 backdrop-blur-xl rounded-3xl p-8 text-center shadow-2xl">
          <div className="w-16 h-16 rounded-full bg-red-600/10 border border-red-500/20 text-red-500 flex items-center justify-center mx-auto mb-4">
            <Power className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold mb-2">
            {kickedMessage ? 'Kicked from Room' : 'Watch Party Ended'}
          </h2>
          <p className="text-white/60 text-sm mb-6">
            {kickedMessage || 'The host has closed this watch room.'}
          </p>
          <button
            onClick={() => navigate('/dashboard')}
            className="w-full py-3 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm shadow-lg shadow-red-600/30 transition-all"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050507] text-white flex flex-col h-[100dvh] max-h-[100dvh] overflow-hidden font-sans select-none relative">
      {/* Background Ambient Gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-[#050507] to-indigo-950/30 pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(220,38,38,0.08),transparent_60%)] pointer-events-none" />

      {/* ════════════════════════════════════════════
           DESKTOP HEADER (Premium Cinematic)
          ════════════════════════════════════════════ */}
      {!isMobile ? (
        <header className="h-[60px] px-5 flex items-center justify-between border-b border-white/8 bg-black/70 backdrop-blur-2xl z-50 shrink-0 shadow-lg shadow-black/40">
          {/* Left: back + logo + room info */}
          <div className="flex items-center gap-4 min-w-0">
            <button
              onClick={() => navigate('/dashboard')}
              className="group flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/8 text-white/70 hover:text-white text-xs font-semibold transition-all"
              title="Leave Room"
            >
              <span className="text-base leading-none group-hover:-translate-x-0.5 transition-transform">←</span>
              <span className="hidden sm:inline">Leave</span>
            </button>

            <div className="w-px h-5 bg-white/15" />

            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/logo.jpg"
                alt="WatchTogether"
                className="w-8 h-8 rounded-xl object-cover border border-white/20 shadow-lg shadow-red-600/20 shrink-0"
              />
              <div className="min-w-0">
                <span className="text-sm font-bold tracking-tight text-white block truncate max-w-[160px] xl:max-w-sm">
                  {room?.name || 'Watch Room'}
                </span>
                <span className="text-[10px] text-white/40 font-mono uppercase tracking-wider">
                  Room · {roomId}
                </span>
              </div>
            </div>

            {/* Sync Status Pill */}
            <div className={`hidden md:flex items-center gap-2 px-3 py-1 rounded-full border text-[11px] font-semibold transition-all ${
              syncStatus === 'synced'
                ? 'bg-green-500/10 border-green-500/30 text-green-400'
                : syncStatus === 'syncing'
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                : 'bg-red-500/10 border-red-500/30 text-red-400'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${
                syncStatus === 'synced' ? 'bg-green-500 animate-pulse' : syncStatus === 'syncing' ? 'bg-amber-400 animate-pulse' : 'bg-red-500'
              }`} />
              {syncStatus === 'synced' ? 'Synced' : syncStatus === 'syncing' ? 'Syncing…' : 'Disconnected'}
            </div>
          </div>

          {/* Center: Participant Avatars */}
          <div className="hidden md:flex items-center gap-2 absolute left-1/2 -translate-x-1/2">
            <div className="flex -space-x-2">
              {participants.slice(0, 5).map((p, i) => (
                <div
                  key={p.userId}
                  className="relative group"
                  style={{ zIndex: 10 - i }}
                >
                  <img
                    src={p.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(p.displayName)}&background=random&color=fff&size=48`}
                    alt={p.displayName}
                    className="w-7 h-7 rounded-full border-2 border-[#050507] object-cover shadow-sm"
                  />
                  {p.isHost && (
                    <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-red-500 rounded-full border border-[#050507] flex items-center justify-center" title="Host">
                      <span className="text-[5px] text-white font-bold">H</span>
                    </span>
                  )}
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-0.5 bg-black/90 border border-white/10 rounded-lg text-[10px] text-white whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                    {p.displayName}{p.userId === currentUser?.uid ? ' (You)' : ''}
                  </div>
                </div>
              ))}
              {participants.length > 5 && (
                <div className="w-7 h-7 rounded-full bg-white/10 border-2 border-[#050507] flex items-center justify-center text-[10px] font-bold text-white/70">
                  +{participants.length - 5}
                </div>
              )}
            </div>
            <span className="text-[11px] text-white/40 font-medium">
              {participants.length} watching
            </span>
          </div>

          {/* Right: actions */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Theater / Chat toggles */}
            <div className="hidden lg:flex items-center gap-1 bg-white/5 border border-white/8 rounded-xl p-1">
              {(['compact', 'standard', 'theater'] as const).map((size) => (
                <button
                  key={size}
                  onClick={() => setScreenSize(size)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all capitalize ${
                    screenSize === size
                      ? 'bg-red-600 text-white shadow-md shadow-red-600/30'
                      : 'text-white/50 hover:text-white hover:bg-white/8'
                  }`}
                >
                  {size === 'compact' ? 'S' : size === 'standard' ? 'M' : 'XL'}
                </button>
              ))}
            </div>

            <button
              onClick={toggleChatPanel}
              className={`hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                !chatCollapsed
                  ? 'bg-indigo-600/15 text-indigo-300 border-indigo-500/30 hover:bg-indigo-600/25'
                  : 'bg-white/5 text-white/60 border-white/8 hover:bg-white/10 hover:text-white'
              }`}
            >
              {chatCollapsed ? <PanelRightOpen className="w-3.5 h-3.5" /> : <PanelRightClose className="w-3.5 h-3.5" />}
              <span>{chatCollapsed ? 'Chat' : 'Hide'}</span>
              {!chatCollapsed && unreadCount > 0 && (
                <span className="bg-red-600 text-white text-[9px] font-extrabold px-1.5 rounded-full">{unreadCount}</span>
              )}
            </button>

            <button
              onClick={copyShareLink}
              className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 border border-white/8 px-3 py-1.5 rounded-xl text-xs font-semibold text-white/80 hover:text-white transition-all"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Share2 className="w-3.5 h-3.5" />}
              <span className="font-mono uppercase">{copied ? 'Copied!' : roomId}</span>
            </button>

            <button
              onClick={() => setShowSettings(true)}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/8 text-white/70 hover:text-white transition-all"
              title="Room Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>
      ) : (
        /* ── MOBILE HEADER ── */
        <header className="h-12 px-3 flex items-center justify-between border-b border-white/10 bg-black/60 backdrop-blur-xl z-50 shrink-0">
          <div className="flex items-center space-x-2 min-w-0">
            <button
              onClick={() => navigate('/dashboard')}
              className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/80 text-xs font-semibold flex items-center gap-1 transition-colors shrink-0"
            >
              <span>←</span>
            </button>
            <div className="flex items-center space-x-2 min-w-0">
              <img src="/logo.jpg" alt="WatchTogether" className="w-7 h-7 rounded-xl object-cover border border-white/20 shadow-lg shadow-red-600/30 shrink-0" />
              <span className="text-xs font-bold tracking-tight text-white block truncate max-w-[130px]">
                {room?.name || 'Watch Room'}
              </span>
            </div>
          </div>
          <div className="flex items-center space-x-1.5 shrink-0">
            <button
              onClick={copyShareLink}
              className="flex items-center gap-1 bg-white/5 hover:bg-white/10 text-white/90 border border-white/10 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all"
            >
              {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3 text-white/70" />}
              <span className="font-mono uppercase text-white">{roomId}</span>
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 hover:text-white transition-all"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>
      )}

      {/* Main Content Area */}
      <main className="flex flex-col lg:flex-row flex-1 overflow-hidden relative">
        {/* Video Player & Media Section */}
        <div className={`flex-1 flex flex-col ${isMobile ? 'p-0 space-y-0' : 'p-4 space-y-3'} overflow-y-auto min-w-0`}>

          {/* Desktop: Video Container (cinematic) */}
          {!isMobile ? (
            <div
              ref={videoContainerRef}
              onMouseMove={showControlsTemporarily}
              onMouseEnter={showControlsTemporarily}
              onMouseLeave={() => setControlsVisible(false)}
              className={`relative bg-black overflow-hidden shadow-2xl flex flex-col justify-center transition-all duration-500 group ${
                screenSize === 'compact'
                  ? 'min-h-[300px] lg:min-h-[400px] max-w-4xl mx-auto w-full rounded-2xl border border-white/10 flex-1'
                  : screenSize === 'theater'
                  ? 'min-h-[500px] lg:min-h-[78vh] w-full rounded-2xl border border-white/10 flex-1'
                  : 'min-h-[360px] lg:min-h-[55vh] xl:min-h-[62vh] w-full rounded-2xl border border-white/10 flex-1'
              }`}
            >
              {/* Video or embed */}
              {!room ? (
                <div className="flex flex-col items-center justify-center p-8 text-center text-white h-full">
                  <Loader2 className="w-10 h-10 text-red-500 animate-spin mb-3" />
                  <p className="text-sm text-slate-400 font-medium">Connecting to watch party...</p>
                </div>
              ) : videoError ? (
                <div className="flex flex-col items-center justify-center p-6 text-center text-white bg-slate-950/95 inset-0 absolute z-30">
                  <div className="w-12 h-12 bg-red-500/10 border border-red-500/30 rounded-2xl flex items-center justify-center mb-3">
                    <AlertCircle className="w-6 h-6 text-red-500 animate-pulse" />
                  </div>
                  <h3 className="text-lg font-bold mb-1">Video Stream Unavailable</h3>
                  <button onClick={() => setVideoError(false)} className="text-xs text-slate-400 hover:text-white underline mt-2">
                    Retry Source
                  </button>
                </div>
              ) : (() => {
                const parsedSource = parseVideoSource(room.videoUrl || '');
                if (parsedSource.type !== 'direct' && parsedSource.embedUrl) {
                  return (
                    <div className="w-full h-full flex items-center justify-center bg-black">
                      <iframe
                        key={parsedSource.embedUrl}
                        src={parsedSource.embedUrl}
                        title={room.videoTitle}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                        allowFullScreen
                      />
                    </div>
                  );
                }
                return (
                  <video
                    key={parsedSource.directUrl || room.videoUrl}
                    ref={videoRef}
                    src={parsedSource.directUrl || room.videoUrl}
                    playsInline
                    preload="metadata"
                    onTimeUpdate={() => { if (videoRef.current) setCurrentTime(videoRef.current.currentTime); }}
                    onLoadedMetadata={() => { if (videoRef.current) { setDuration(videoRef.current.duration); setVideoError(false); } }}
                    onError={() => { if (room?.videoUrl && room.videoUrl.trim() !== '') setVideoError(true); }}
                    onClick={togglePlay}
                    className="w-full h-full object-contain cursor-pointer"
                  />
                );
              })()}

              {/* Floating Reactions */}
              <ReactionOverlay reactions={reactions} />

              {/* Need Interaction Prompt */}
              {needInteraction && (
                <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 backdrop-blur-sm">
                  <button
                    onClick={() => {
                      videoRef.current?.play().catch(() => {});
                      setNeedInteraction(false);
                    }}
                    className="flex flex-col items-center gap-3 px-8 py-6 bg-white/10 border border-white/20 rounded-2xl backdrop-blur-xl hover:bg-white/15 transition-all shadow-2xl"
                  >
                    <div className="w-16 h-16 rounded-full bg-red-600/20 border border-red-500/40 flex items-center justify-center">
                      <Play className="w-7 h-7 text-red-400" />
                    </div>
                    <span className="text-sm font-semibold text-white">Click to Resume Playback</span>
                    <span className="text-xs text-white/40">Browser requires interaction</span>
                  </button>
                </div>
              )}

              {/* Desktop Center Big Play Button (visible on hover when paused) */}
              {!needInteraction && !isPlaying && room && (
                <div
                  onClick={canControl ? togglePlay : undefined}
                  className={`absolute inset-0 z-20 flex items-center justify-center transition-opacity duration-300 ${
                    controlsVisible ? 'opacity-100' : 'opacity-0'
                  } ${canControl ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  <div className="w-20 h-20 rounded-full bg-black/60 backdrop-blur-xl border border-white/20 flex items-center justify-center text-white shadow-2xl hover:scale-110 transition-transform">
                    <Play className="w-9 h-9 fill-current ml-1" />
                  </div>
                </div>
              )}

              {/* Desktop Cinematic Control Bar (auto-hide) */}
              <div className={`absolute bottom-0 left-0 right-0 z-20 transition-all duration-300 ${
                controlsVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
              }`}>
                {/* Title overlay (top of controls) */}
                <div className="absolute top-0 left-0 right-0 -translate-y-full pb-3 px-5 flex items-center justify-between pointer-events-none">
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase tracking-widest text-white/40 font-bold">Now Playing</span>
                    <span className="text-sm font-semibold text-white/90 truncate max-w-sm">
                      {room?.videoTitle || 'Watch Party Stream'}
                    </span>
                  </div>
                  {room?.settings.reactionsEnabled && (
                    <div className="flex items-center gap-1.5 pointer-events-auto">
                      {['❤️', '😂', '😮', '🔥', '👏'].map((emoji) => (
                        <button
                          key={emoji}
                          onClick={() => handleSendEmoji(emoji)}
                          className="w-9 h-9 rounded-full flex items-center justify-center bg-black/50 backdrop-blur-sm border border-white/15 text-base hover:scale-125 active:scale-90 transition-transform shadow-lg"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Control bar gradient */}
                <div className="bg-gradient-to-t from-black via-black/80 to-transparent px-5 pb-4 pt-8">
                  {/* Seekbar */}
                  <div className="relative h-1.5 w-full bg-white/20 rounded-full overflow-hidden cursor-pointer mb-3 group/seek hover:h-2.5 transition-all">
                    <div
                      className="absolute h-full bg-red-500 rounded-full transition-all"
                      style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
                    />
                    <input
                      type="range"
                      min={0}
                      max={duration || 100}
                      step={0.1}
                      value={currentTime}
                      disabled={!canControl}
                      onChange={handleSeek}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                    />
                  </div>

                  {/* Controls row */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {/* Play/Pause */}
                      <button
                        onClick={togglePlay}
                        disabled={!canControl}
                        className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-white transition-all disabled:opacity-40 hover:scale-105"
                      >
                        {isPlaying
                          ? <Pause className="w-5 h-5 fill-current" />
                          : <Play className="w-5 h-5 fill-current" />}
                      </button>

                      {/* Volume */}
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => { if (videoRef.current) { videoRef.current.muted = !isMuted; setIsMuted(!isMuted); } }}
                          className="text-white/70 hover:text-white transition-colors"
                        >
                          {isMuted ? <VolumeX className="w-5 h-5 text-red-400" /> : <Volume2 className="w-5 h-5" />}
                        </button>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={isMuted ? 0 : volume}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            setVolume(v);
                            if (videoRef.current) {
                              videoRef.current.volume = v;
                              videoRef.current.muted = v === 0;
                              setIsMuted(v === 0);
                            }
                          }}
                          className="w-20 h-1 accent-red-500 cursor-pointer"
                        />
                      </div>

                      {/* Time */}
                      <span className="text-xs font-mono text-white/70">
                        {formatTime(currentTime)} / {formatTime(duration)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Chat toggle (quick) */}
                      <button
                        onClick={toggleChatPanel}
                        className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-white/70 hover:text-white transition-all"
                        title={chatCollapsed ? 'Show Chat' : 'Hide Chat'}
                      >
                        {chatCollapsed ? <PanelRightOpen className="w-4 h-4" /> : <PanelRightClose className="w-4 h-4" />}
                      </button>
                      {/* Fullscreen */}
                      <button
                        onClick={toggleFullscreen}
                        className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-white transition-all"
                        title="Toggle Fullscreen"
                      >
                        <Maximize className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* ── MOBILE Video Container ── */
            <div
              ref={videoContainerRef}
              className="relative bg-black overflow-hidden shadow-2xl w-full aspect-video max-h-[38vh] rounded-none shrink-0 border-b border-white/10"
            >
              <div className="relative w-full h-full flex items-center justify-center bg-black">
                {/* Mobile Status Badge */}
                <div className="absolute top-2.5 left-2.5 z-30 flex items-center gap-2 bg-black/70 backdrop-blur-xl border border-white/15 px-3 py-1 rounded-full text-[10px] font-medium text-white shadow-xl pointer-events-none">
                  <span className="flex items-center gap-1 text-green-400 font-bold uppercase tracking-wider">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                    LIVE
                  </span>
                  <span className="text-white/30">•</span>
                  <span className="text-white/90 flex items-center gap-1 font-semibold"><Users className="w-3 h-3 text-red-400" /> {participants.length}</span>
                </div>

                {!room ? (
                  <div className="flex flex-col items-center justify-center p-8 text-center text-white">
                    <div className="w-10 h-10 border-2 border-red-500 border-t-transparent rounded-full animate-spin mb-3" />
                    <p className="text-xs text-slate-400 font-semibold">Connecting...</p>
                  </div>
                ) : videoError ? (
                  <div className="flex flex-col items-center justify-center p-6 text-center text-white bg-slate-950/95 inset-0 absolute z-30">
                    <AlertCircle className="w-6 h-6 text-red-500 animate-pulse mb-2" />
                    <h3 className="text-sm font-bold mb-1">Stream Unavailable</h3>
                    <button onClick={() => setVideoError(false)} className="text-xs text-slate-400 underline">Retry</button>
                  </div>
                ) : (() => {
                  const parsedSource = parseVideoSource(room.videoUrl || '');
                  if (parsedSource.type !== 'direct' && parsedSource.embedUrl) {
                    return (
                      <div className="w-full h-full flex items-center justify-center bg-black p-1">
                        <iframe
                          key={parsedSource.embedUrl}
                          src={parsedSource.embedUrl}
                          title={room.videoTitle}
                          className="w-full h-full border-0 shadow-2xl"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                          allowFullScreen
                        />
                      </div>
                    );
                  }
                  return (
                    <video
                      key={parsedSource.directUrl || room.videoUrl}
                      ref={videoRef}
                      src={parsedSource.directUrl || room.videoUrl}
                      playsInline
                      preload="metadata"
                      onTimeUpdate={() => { if (videoRef.current) setCurrentTime(videoRef.current.currentTime); }}
                      onLoadedMetadata={() => { if (videoRef.current) { setDuration(videoRef.current.duration); setVideoError(false); } }}
                      onError={() => { if (room?.videoUrl && room.videoUrl.trim() !== '') setVideoError(true); }}
                      onClick={togglePlay}
                      className="w-full h-full object-contain max-h-[70vh] cursor-pointer"
                    />
                  );
                })()}

                <ReactionOverlay reactions={reactions} />

                {/* Mobile center play button */}
                <div
                  onClick={togglePlay}
                  className="absolute inset-0 z-20 flex items-center justify-center cursor-pointer bg-black/10 hover:bg-black/20 transition-colors"
                >
                  <div className="w-14 h-14 rounded-full bg-black/60 backdrop-blur-md border border-white/20 flex items-center justify-center text-white shadow-2xl transition-transform active:scale-90">
                    {isPlaying ? (
                      <Pause className="w-6 h-6 fill-current" />
                    ) : (
                      <div className="w-0 h-0 border-t-[10px] border-t-transparent border-l-[16px] border-l-white border-b-[10px] border-b-transparent ml-1" />
                    )}
                  </div>
                </div>
              </div>

              {/* Mobile seekbar at bottom */}
              <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/95 via-black/80 to-transparent z-20">
                <div className="flex flex-col space-y-1">
                  <div className="relative h-1.5 w-full bg-white/20 rounded-full overflow-hidden">
                    <div className="absolute h-full bg-red-600 rounded-full" style={{ width: `${(currentTime / (duration || 1)) * 100}%` }} />
                    <input type="range" min={0} max={duration || 100} step={0.1} value={currentTime} disabled={!canControl} onChange={handleSeek} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-white/80">{formatTime(currentTime)} / {formatTime(duration)}</span>
                    <div className="flex items-center gap-1">
                      <button onClick={() => { if (videoRef.current) { videoRef.current.muted = !isMuted; setIsMuted(!isMuted); } }} className="p-1.5 rounded-lg bg-white/10 text-white">
                        {isMuted ? <VolumeX className="w-3 h-3 text-red-400" /> : <Volume2 className="w-3 h-3" />}
                      </button>
                      <button onClick={toggleFullscreen} className="p-1.5 rounded-lg bg-white/10 text-white">
                        <Maximize className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Under Video Content (Mobile Mode) */}
          {isMobile && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-20">
              {room?.settings.reactionsEnabled && (
                <div className="bg-white/5 border border-white/10 rounded-2xl p-3 shadow-lg">
                  <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider mb-2 block text-center">Tap Floating Reaction</span>
                  <div className="flex items-center justify-around gap-2">
                    {['❤️', '😂', '😮', '🔥', '👏'].map((emoji) => (
                      <button key={emoji} onClick={() => handleSendEmoji(emoji)} className="w-11 h-11 rounded-full flex items-center justify-center bg-white/10 border border-white/20 text-xl hover:scale-125 active:scale-90 transition-transform shadow-md">
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 shadow-lg">
                <span className="text-[10px] uppercase font-bold text-red-400 tracking-widest block mb-1">Now Streaming</span>
                <h3 className="text-base font-bold text-white truncate">{room?.videoTitle || 'Group Watch Stream'}</h3>
                <p className="text-xs text-white/50 mt-1">Host: <span className="text-white/80 font-medium">{room?.hostDisplayName}</span></p>
              </div>
            </div>
          )}
        </div>

        {/* ═══════════════════════════════════
             DESKTOP SIDEBAR (Premium)
            ═══════════════════════════════════ */}
        {!isMobile && !chatCollapsed && (
          <aside className="w-[340px] xl:w-[380px] h-full flex flex-col bg-[#0a0a0f]/90 backdrop-blur-2xl border-l border-white/8 shrink-0 transition-all duration-300 relative z-20 overflow-hidden">

            {/* Sidebar Header */}
            <div className="flex items-center justify-between border-b border-white/8 px-4 py-3 bg-white/3 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                <span className="text-xs font-bold tracking-wider uppercase text-white/90">Watch Room</span>
                <span className="text-[10px] bg-white/8 border border-white/10 text-white/50 px-2 py-0.5 rounded-full font-mono">{roomId}</span>
              </div>
              <button
                onClick={toggleChatPanel}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-white transition-colors"
              >
                <PanelRightClose className="w-4 h-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-white/8 bg-black/20 shrink-0">
              <button
                onClick={() => setActiveTab('chat')}
                className={`flex-1 py-2.5 text-[11px] font-bold tracking-wider transition-all border-b-2 flex items-center justify-center gap-1.5 ${
                  activeTab === 'chat'
                    ? 'border-red-500 text-white'
                    : 'border-transparent text-white/35 hover:text-white/70'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                CHAT
                {messages.length > 0 && (
                  <span className="text-[9px] bg-red-600/80 text-white px-1.5 py-0.5 rounded-full font-mono">
                    {messages.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab('people')}
                className={`flex-1 py-2.5 text-[11px] font-bold tracking-wider transition-all border-b-2 flex items-center justify-center gap-1.5 ${
                  activeTab === 'people'
                    ? 'border-red-500 text-white'
                    : 'border-transparent text-white/35 hover:text-white/70'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                PEOPLE · {participants.length}
              </button>
            </div>

            {/* CHAT TAB */}
            {activeTab === 'chat' && (
              <div className="flex-1 overflow-hidden flex flex-col min-h-0">
                {/* Messages */}
                <div ref={chatContainerRef} className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
                  {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-center py-8">
                      <MessageSquare className="w-10 h-10 text-white/10 mb-3" />
                      <p className="text-xs text-white/30 font-medium">No messages yet.</p>
                      <p className="text-[10px] text-white/20 mt-1">Be the first to say something!</p>
                    </div>
                  )}
                  {messages.map((msg) =>
                    msg.isSystem ? (
                      <div key={msg.messageId} className="text-center my-2">
                        <span className="inline-flex items-center gap-1.5 text-[10px] text-slate-300/70 bg-white/4 px-3 py-1 rounded-full border border-white/8">
                          <Sparkles className="w-3 h-3 text-amber-400" />
                          {msg.message}
                        </span>
                      </div>
                    ) : (
                      <div key={msg.messageId} className={`flex gap-2.5 ${msg.userId === currentUser?.uid ? 'flex-row-reverse' : 'flex-row'}`}>
                        <img
                          src={msg.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(msg.displayName)}&background=random&color=fff&size=48`}
                          alt={msg.displayName}
                          className="w-7 h-7 rounded-full object-cover shrink-0 border border-white/15 mt-0.5 shadow-sm"
                        />
                        <div className={`flex flex-col max-w-[80%] ${msg.userId === currentUser?.uid ? 'items-end' : 'items-start'}`}>
                          <div className="flex items-center gap-1.5 mb-0.5 px-0.5">
                            <span className="text-[11px] font-semibold text-white/70">
                              {msg.userId === currentUser?.uid ? 'You' : msg.displayName}
                            </span>
                            {/* Host badge */}
                            {participants.find((p) => p.userId === msg.userId)?.isHost && (
                              <span className="text-[8px] bg-red-600/30 border border-red-500/40 text-red-400 px-1.5 py-0.5 rounded font-bold uppercase tracking-wide">HOST</span>
                            )}
                            <span className="text-[9px] text-white/25">{formatMessageTime(msg.createdAt)}</span>
                          </div>
                          <div className={`px-3.5 py-2 rounded-2xl text-xs leading-relaxed break-words shadow-md ${
                            msg.userId === currentUser?.uid
                              ? 'bg-gradient-to-br from-red-600 to-rose-700 text-white rounded-tr-none'
                              : 'bg-white/8 border border-white/10 text-white/90 rounded-tl-none'
                          }`}>
                            {msg.message}
                          </div>
                        </div>
                      </div>
                    )
                  )}
                </div>

                {/* Emoji quick bar */}
                {room?.settings.reactionsEnabled && (
                  <div className="px-3 py-2 border-t border-white/8 bg-black/20 flex items-center gap-1.5 shrink-0">
                    <span className="text-[10px] text-white/30 font-semibold mr-1 shrink-0">React:</span>
                    {['❤️', '😂', '😮', '🔥', '👏', '🎉', '🍿'].map((emoji) => (
                      <button
                        key={emoji}
                        onClick={() => handleSendEmoji(emoji)}
                        className="text-base hover:scale-125 active:scale-90 transition-transform p-0.5"
                        title={`Send ${emoji}`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}

                {/* Chat input */}
                <div className="p-3 border-t border-white/8 bg-black/30 shrink-0">
                  <form onSubmit={handleSendChat} className="relative flex items-center">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Say something…"
                      maxLength={500}
                      className="w-full bg-white/6 border border-white/10 rounded-xl px-4 py-2.5 pr-16 text-xs text-white placeholder-white/30 focus:outline-none focus:border-red-500/60 transition-colors"
                    />
                    <button
                      type="submit"
                      disabled={!chatInput.trim()}
                      className="absolute right-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-bold transition-all disabled:opacity-30 flex items-center gap-1"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* PEOPLE TAB */}
            {activeTab === 'people' && (
              <div className="flex-1 p-4 overflow-y-auto space-y-2">
                {participants.map((p) => (
                  <div key={p.userId} className="flex items-center justify-between p-3 rounded-xl bg-white/4 border border-white/8 hover:bg-white/7 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="relative shrink-0">
                        <img
                          src={p.photoURL || `https://ui-avatars.com/api/?name=${encodeURIComponent(p.displayName)}&background=random&color=fff&size=48`}
                          alt={p.displayName}
                          className="w-9 h-9 rounded-full object-cover border border-white/15"
                        />
                        <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-[#0a0a0f]" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-white">
                          {p.displayName} {p.userId === currentUser?.uid && <span className="text-white/40">(You)</span>}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          {p.isHost && (
                            <span className="text-[8px] bg-red-600/25 border border-red-500/40 text-red-400 px-1.5 py-0.5 rounded font-bold uppercase tracking-wide">HOST</span>
                          )}
                          <span className="text-[10px] text-green-500 font-medium">Watching</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Share invite section */}
                <div className="mt-4 p-3 rounded-xl bg-white/4 border border-white/8">
                  <p className="text-[10px] uppercase tracking-wider text-white/40 font-bold mb-2">Invite Friends</p>
                  <button
                    onClick={copyShareLink}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-white/6 hover:bg-white/10 border border-white/10 transition-all"
                  >
                    <span className="text-xs text-white/70">Room Code: <span className="font-mono text-white font-bold">{roomId}</span></span>
                    {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5 text-white/40" />}
                  </button>
                </div>
              </div>
            )}
          </aside>
        )}

        {/* Mobile Drawers (Bottom Sheets) */}
        {isMobile && mobileTab === 'chat' && (
          <div className="fixed inset-x-0 bottom-14 top-[calc(38vh+48px)] z-40 bg-[#08080d]/95 backdrop-blur-2xl border-t border-white/10 rounded-t-3xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-white/5">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-red-500" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">Live Chat ({messages.length})</span>
              </div>
              <button onClick={() => setMobileTab('watch')} className="p-1 rounded-lg text-white/60 hover:text-white">✕</button>
            </div>

            <div ref={chatContainerRef} className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
              {messages.map((msg) =>
                msg.isSystem ? (
                  <div key={msg.messageId} className="text-center my-1.5">
                    <span className="inline-flex items-center gap-1 text-[10px] text-slate-300 bg-white/5 px-2.5 py-0.5 rounded-full border border-white/10">
                      <Sparkles className="w-3 h-3 text-amber-400" />
                      {msg.message}
                    </span>
                  </div>
                ) : (
                  <div key={msg.messageId} className={`flex gap-2 ${msg.userId === currentUser?.uid ? 'flex-row-reverse' : 'flex-row'}`}>
                    <img src={msg.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'} alt={msg.displayName} className="w-6 h-6 rounded-full object-cover shrink-0 mt-1" />
                    <div className={`flex flex-col max-w-[85%] ${msg.userId === currentUser?.uid ? 'items-end' : 'items-start'}`}>
                      <span className="text-[10px] text-slate-400 mb-0.5">{msg.userId === currentUser?.uid ? 'You' : msg.displayName}</span>
                      <div className={`px-3 py-2 rounded-2xl text-xs leading-relaxed break-words shadow-md ${msg.userId === currentUser?.uid ? 'bg-red-600 text-white rounded-tr-none' : 'bg-slate-800 border border-slate-700 text-slate-100 rounded-tl-none'}`}>
                        {msg.message}
                      </div>
                    </div>
                  </div>
                )
              )}
            </div>

            <div className="p-3 border-t border-white/10 bg-black/40 space-y-2">
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
                {['👍', '❤️', '🔥', '😂', '👏', '🎉', '🍿', '😮', '💯'].map((emoji) => (
                  <button key={emoji} type="button" onClick={() => setChatInput((prev) => (prev + ' ' + emoji).trim())} className="px-2.5 py-1 bg-white/5 hover:bg-white/15 border border-white/10 rounded-lg text-xs text-white shrink-0">
                    {emoji}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSendChat} className="relative flex items-center">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Type a message..."
                  maxLength={500}
                  className="w-full bg-slate-900 border border-white/15 rounded-xl px-3.5 py-2.5 pr-14 text-xs text-white placeholder-white/40 focus:outline-none focus:border-red-500"
                />
                <button type="submit" disabled={!chatInput.trim()} className="absolute right-1 px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-bold disabled:opacity-30">
                  Send
                </button>
              </form>
            </div>
          </div>
        )}

        {isMobile && mobileTab === 'people' && (
          <div className="fixed inset-x-0 bottom-14 top-[calc(38vh+48px)] z-40 bg-[#08080d]/95 backdrop-blur-2xl border-t border-white/10 rounded-t-3xl shadow-2xl flex flex-col p-4 overflow-y-auto animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-red-500" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">Room Participants ({participants.length})</span>
              </div>
              <button onClick={() => setMobileTab('watch')} className="p-1 rounded-lg text-white/60 hover:text-white">✕</button>
            </div>

            <div className="space-y-2">
              {participants.map((p) => (
                <div key={p.userId} className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10">
                  <div className="flex items-center space-x-3">
                    <img src={p.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'} alt={p.displayName} className="w-8 h-8 rounded-full object-cover border border-white/10" />
                    <div>
                      <p className="text-xs font-semibold text-white">{p.displayName} {p.userId === currentUser?.uid && '(You)'}</p>
                      {p.isHost && <span className="text-[9px] text-red-400 font-bold uppercase">Host</span>}
                    </div>
                  </div>
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                </div>
              ))}
            </div>
          </div>
        )}

        {isMobile && mobileTab === 'more' && (
          <div className="fixed inset-x-0 bottom-14 top-[calc(38vh+48px)] z-40 bg-[#08080d]/95 backdrop-blur-2xl border-t border-white/10 rounded-t-3xl shadow-2xl flex flex-col p-4 overflow-y-auto space-y-3 animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <span className="text-xs font-bold text-white uppercase tracking-wider">Room Options</span>
              <button onClick={() => setMobileTab('watch')} className="p-1 rounded-lg text-white/60 hover:text-white">✕</button>
            </div>

            <button
              onClick={() => {
                setShowSettings(true);
                setMobileTab('watch');
              }}
              className="w-full p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-left text-xs font-semibold text-white flex items-center justify-between"
            >
              <span>⚙️ Room Settings & Video Stream</span>
              <span>→</span>
            </button>

            <button
              onClick={copyShareLink}
              className="w-full p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-left text-xs font-semibold text-white flex items-center justify-between"
            >
              <span>📋 Copy Shareable Room Code</span>
              <span className="font-mono text-red-400">{roomId}</span>
            </button>

            <button
              onClick={() => navigate('/dashboard')}
              className="w-full p-3 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 text-left text-xs font-bold text-red-400 flex items-center justify-between"
            >
              <span>🚪 Leave Watch Room</span>
              <span>Exit</span>
            </button>
          </div>
        )}
      </main>

      {/* Mobile Sticky Bottom Navigation */}
      {isMobile && (
        <nav className="h-14 bg-[#08080d]/95 backdrop-blur-2xl border-t border-white/10 flex items-center justify-around z-50 shrink-0 select-none">
          <button
            onClick={() => setMobileTab('watch')}
            className={`flex flex-col items-center gap-0.5 text-[11px] font-bold transition-all ${
              mobileTab === 'watch' ? 'text-red-500' : 'text-white/50 hover:text-white'
            }`}
          >
            <Tv className="w-5 h-5" />
            <span>Watch</span>
          </button>

          <button
            onClick={() => {
              setMobileTab('chat');
              setUnreadCount(0);
            }}
            className={`relative flex flex-col items-center gap-0.5 text-[11px] font-bold transition-all ${
              mobileTab === 'chat' ? 'text-red-500' : 'text-white/50 hover:text-white'
            }`}
          >
            <MessageSquare className="w-5 h-5" />
            <span>Chat</span>
            {unreadCount > 0 && (
              <span className="absolute -top-1 right-2 bg-red-600 text-white text-[9px] font-extrabold px-1.5 py-0.2 rounded-full animate-bounce">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setMobileTab('people')}
            className={`flex flex-col items-center gap-0.5 text-[11px] font-bold transition-all ${
              mobileTab === 'people' ? 'text-red-500' : 'text-white/50 hover:text-white'
            }`}
          >
            <Users className="w-5 h-5" />
            <span>People ({participants.length})</span>
          </button>

          <button
            onClick={() => setMobileTab('more')}
            className={`flex flex-col items-center gap-0.5 text-[11px] font-bold transition-all ${
              mobileTab === 'more' ? 'text-red-500' : 'text-white/50 hover:text-white'
            }`}
          >
            <Settings className="w-5 h-5" />
            <span>More</span>
          </button>
        </nav>
      )}

      {/* Room Settings Modal */}
      {showSettings && (
        <RoomSettingsModal
          onClose={() => setShowSettings(false)}
          settings={room?.settings || { chatEnabled: true, reactionsEnabled: true, everyoneCanControl: false }}
          participants={participants}
          currentUserId={currentUser?.uid || ''}
          isHost={isHost}
          currentVideoUrl={room?.videoUrl}
          currentVideoTitle={room?.videoTitle}
          onUpdateVideoUrl={handleUpdateVideoUrl}
          onUpdateSettings={(newS) => {
            if (roomId) updateHostSettings(roomId.toUpperCase(), newS);
          }}
          onKickParticipant={(targetId) => {
            if (roomId) kickUser(roomId.toUpperCase(), targetId);
          }}
          onEndRoom={() => {
            if (roomId) endRoomSession(roomId.toUpperCase());
          }}
        />
      )}
    </div>
  );
}
