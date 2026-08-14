import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Film, Lock, Globe, KeyRound, Copy, Check, Sparkles, Video, Link, Play, XCircle, Zap } from 'lucide-react';
import { collection, doc, setDoc, getDocs, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { VideoItem, WatchRoom } from '../types';
import { SAMPLE_VIDEOS } from '../data/sampleVideos';
import { parseVideoSource } from '../utils/videoUrlParser';
import { useFirebaseUpload, formatBytes } from '../hooks/useFirebaseUpload';

interface CreateRoomModalProps {
  onClose: () => void;
  preselectedVideo?: VideoItem;
}

export default function CreateRoomModal({ onClose, preselectedVideo }: CreateRoomModalProps) {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const [userVideos, setUserVideos] = useState<VideoItem[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(preselectedVideo || null);
  const [sourceTab, setSourceTab] = useState<'library' | 'customUrl' | 'upload'>('library');
  const [pastedUrl, setPastedUrl] = useState('');
  const [pastedTitle, setPastedTitle] = useState('');
  const [deviceFile, setDeviceFile] = useState<File | null>(null);
  const [deviceTitle, setDeviceTitle] = useState('');
  const [roomName, setRoomName] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [deviceFileError, setDeviceFileError] = useState<string | null>(null);
  const [createdRoom, setCreatedRoom] = useState<WatchRoom | null>(null);
  const [copied, setCopied] = useState(false);
  const { startUpload, cancelUpload, status: uploadStatus, progress: uploadProgress, error: uploadError, reset: resetUpload } = useFirebaseUpload();
  const isUploading = uploadStatus === 'uploading';

  useEffect(() => {
    async function fetchUserVideos() {
      if (!currentUser) return;
      try {
        const q = query(collection(db, 'videos'), where('ownerId', '==', currentUser.uid));
        const snap = await getDocs(q);
        const list: VideoItem[] = [];
        snap.forEach((d) => list.push(d.data() as VideoItem));
        setUserVideos(list);
        if (!selectedVideo && list.length > 0) {
          setSelectedVideo(list[0]);
        } else if (!selectedVideo) {
          setSelectedVideo(SAMPLE_VIDEOS[0]);
        }
      } catch (err) {
        console.warn('Error fetching videos:', err);
        if (!selectedVideo) setSelectedVideo(SAMPLE_VIDEOS[0]);
      }
    }
    fetchUserVideos();
  }, [currentUser]);

  useEffect(() => {
    if (selectedVideo && !roomName) {
      setRoomName(`${selectedVideo.title} Watch Room`);
    }
  }, [selectedVideo]);

  // Generate random 6-character room code (e.g. NW7K92)
  const generateRoomCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    setLoading(true);

    let finalVideoUrl = '';
    let finalVideoTitle = '';
    let finalVideoId = '';

    if (sourceTab === 'customUrl') {
      if (!pastedUrl.trim()) {
        setLoading(false);
        return;
      }
      const parsed = parseVideoSource(pastedUrl.trim());
      finalVideoUrl = pastedUrl.trim();
      finalVideoTitle = pastedTitle.trim() || (parsed.type === 'youtube' ? 'YouTube Stream' : 'Custom Video');
      finalVideoId = `custom_${Date.now()}`;
    } else if (sourceTab === 'upload') {
      if (!deviceFile || deviceFileError) {
        setLoading(false);
        return;
      }
      finalVideoTitle = deviceTitle.trim() || deviceFile.name;
      const fileSlug = deviceFile.name.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 40);
      finalVideoId = `device_${currentUser.uid.slice(0, 8)}_${fileSlug}_${deviceFile.size}`;

      try {
        const storagePath = `videos/${currentUser.uid}/${finalVideoId}`;
        const { downloadURL } = await startUpload(deviceFile, storagePath);
        finalVideoUrl = downloadURL;
      } catch (err: any) {
        if (err?.message === 'CANCELLED') {
          setLoading(false);
          return;
        }
        // Do NOT fall back to blob URL — it only works locally
        setLoading(false);
        return;
      }
    } else {
      if (!selectedVideo) {
        setLoading(false);
        return;
      }
      finalVideoUrl = selectedVideo.downloadURL || 'https://vjs.zencdn.net/v/oceans.mp4';
      finalVideoTitle = selectedVideo.title || 'Untitled Video';
      finalVideoId = selectedVideo.videoId;
    }
    const roomId = generateRoomCode();

    const firestoreRoomData: WatchRoom = {
      roomId,
      name: roomName || `${finalVideoTitle} Room`,
      hostId: currentUser.uid,
      hostDisplayName: currentUser.displayName || 'Anonymous Host',
      videoId: finalVideoId,
      videoUrl: finalVideoUrl,
      videoTitle: finalVideoTitle,
      isPrivate: Boolean(isPrivate),
      ...(isPrivate && password ? { password } : {}),
      playback: {
        isPlaying: false,
        currentTime: 0,
        playbackRate: 1,
        updatedAt: Date.now(),
      },
      settings: {
        chatEnabled: true,
        reactionsEnabled: true,
        everyoneCanControl: false,
      },
      createdAt: Date.now(),
    };

    try {
      await setDoc(doc(db, 'rooms', roomId), firestoreRoomData);
      console.log('📝 [UPLOAD DIAGNOSTIC] FIRESTORE UPDATED: Room created in Firestore with roomId =', roomId);
      setCreatedRoom(firestoreRoomData);
    } catch (err: any) {
      console.error('🔥 [UPLOAD DIAGNOSTIC ERROR] Error creating room in Firestore:', err);
      setCreatedRoom(firestoreRoomData);
    } finally {
      setLoading(false);
    }
  };

  const copyShareLink = () => {
    if (!createdRoom) return;
    const shareUrl = `${window.location.origin}/room/${createdRoom.roomId}`;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const allAvailableVideos = [...userVideos, ...SAMPLE_VIDEOS];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-[#0d0d12]/90 border border-white/10 rounded-3xl shadow-2xl overflow-hidden p-6 text-white backdrop-blur-xl max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-white/50 hover:text-white p-1.5 rounded-xl hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {createdRoom ? (
          /* Created Success Screen */
          <div className="text-center py-4">
            <div className="inline-flex p-3 rounded-2xl bg-red-600/10 border border-red-500/20 text-red-400 mb-3">
              <Sparkles className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white mb-1">Your Watch Room is Ready!</h2>
            <p className="text-white/60 text-xs mb-6">Share the code or link with friends to watch simultaneously.</p>

            {/* Room Code Banner */}
            <div className="bg-white/5 border border-red-500/30 rounded-2xl p-4 mb-6 shadow-inner">
              <p className="text-xs uppercase font-semibold text-white/50 mb-1">Room Code</p>
              <div className="font-mono text-3xl font-black tracking-widest text-red-400 my-1">
                {createdRoom.roomId}
              </div>
              <p className="text-[11px] text-white/50">Video: {createdRoom.videoTitle}</p>
            </div>

            {/* Copy Button */}
            <button
              onClick={copyShareLink}
              className="w-full py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/10 font-semibold text-sm mb-4 flex items-center justify-center gap-2 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-green-400" />
                  <span className="text-green-400">Invite Link Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-red-400" />
                  <span>Copy Invite Link</span>
                </>
              )}
            </button>

            <button
              onClick={() => {
                onClose();
                navigate(`/room/${createdRoom.roomId}`);
              }}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white font-bold text-sm shadow-lg shadow-red-600/30 transition-all flex items-center justify-center gap-2"
            >
              Enter Watch Room
            </button>
          </div>
        ) : (
          /* Form Screen */
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="mb-4">
              <div className="flex items-center gap-2 text-red-400 font-semibold text-xs uppercase tracking-wider mb-1">
                <Film className="w-4 h-4" />
                <span>CREATE PRIVATE ROOM</span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight">Setup Watch Room</h2>
            </div>

            {/* Video Selector */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-white/70 uppercase tracking-wider">
                  Video Source
                </label>
                <div className="flex bg-white/5 border border-white/10 rounded-lg p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setSourceTab('library')}
                    className={`px-2 py-1 rounded-md transition-all ${
                      sourceTab === 'library'
                        ? 'bg-red-600 text-white font-bold shadow'
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    Library
                  </button>
                  <button
                    type="button"
                    onClick={() => setSourceTab('upload')}
                    className={`px-2 py-1 rounded-md transition-all flex items-center gap-1 ${
                      sourceTab === 'upload'
                        ? 'bg-red-600 text-white font-bold shadow'
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    <Video className="w-3 h-3" />
                    Device File
                  </button>
                  <button
                    type="button"
                    onClick={() => setSourceTab('customUrl')}
                    className={`px-2 py-1 rounded-md transition-all flex items-center gap-1 ${
                      sourceTab === 'customUrl'
                        ? 'bg-red-600 text-white font-bold shadow'
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    <Link className="w-3 h-3" />
                    Paste Link
                  </button>
                </div>
              </div>

              {sourceTab === 'library' && (
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {allAvailableVideos.map((vid) => (
                    <button
                      key={vid.videoId}
                      type="button"
                      onClick={() => setSelectedVideo(vid)}
                      className={`w-full flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all ${
                        selectedVideo?.videoId === vid.videoId
                          ? 'bg-red-600/20 border-red-500 ring-1 ring-red-500'
                          : 'bg-white/5 border-white/10 hover:border-white/20'
                      }`}
                    >
                      <img
                        src={vid.thumbnail}
                        alt={vid.title}
                        className="w-12 h-10 rounded-lg object-cover shrink-0 border border-white/10"
                      />
                      <div className="overflow-hidden flex-1">
                        <p className="text-xs font-semibold text-white truncate">{vid.title}</p>
                        <p className="text-[10px] text-white/50">
                          {vid.isSample ? 'Demo Video' : 'My Video'} • {Math.floor((vid.duration || 0) / 60)}m
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {sourceTab === 'upload' && (
                <div className="space-y-3 bg-white/5 p-3 rounded-2xl border border-white/10">
                  {deviceFileError && (
                    <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 px-2.5 py-1.5 rounded-lg">{deviceFileError}</p>
                  )}
                  {uploadError && (
                    <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 px-2.5 py-1.5 rounded-lg">{uploadError}</p>
                  )}

                  {!deviceFile ? (
                    <div className="text-center py-4">
                      <input
                        type="file"
                        accept="video/*,.mp4,.webm,.mov,.mkv,.avi"
                        disabled={isUploading}
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            const f = e.target.files[0];
                            setDeviceFileError(null);
                            resetUpload();
                            const MAX_BYTES = 12 * 1024 * 1024 * 1024;
                            const isVideo = f.type.startsWith('video/') || /\.(mp4|webm|mov|mkv|avi|m4v)$/i.test(f.name);
                            if (!isVideo) { setDeviceFileError('Unsupported format. Please select MP4, WebM, or MOV.'); return; }
                            if (f.size > MAX_BYTES) { setDeviceFileError(`File too large (${formatBytes(f.size)}). Max limit is 12 GB.`); return; }
                            setDeviceFile(f);
                            const clean = f.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
                            const titleStr = clean.charAt(0).toUpperCase() + clean.slice(1);
                            setDeviceTitle(titleStr);
                            if (!roomName) setRoomName(`${titleStr} Watch Room`);
                          }
                        }}
                        className="hidden"
                        id="create-room-file-input"
                      />
                      <label
                        htmlFor="create-room-file-input"
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white font-bold text-xs shadow-md cursor-pointer transition-all hover:scale-105"
                      >
                        <Video className="w-4 h-4" />
                        Choose Video from Device
                      </label>
                      <p className="text-[10px] text-white/40 mt-2">MP4 • WebM • MOV (Max 12 GB)</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-white truncate max-w-[200px]">{deviceFile.name}</span>
                        <span className="text-[10px] text-white/50">{formatBytes(deviceFile.size)}</span>
                      </div>

                      {isUploading && (
                        <div className="space-y-1.5 bg-black/40 p-2.5 rounded-xl border border-white/5">
                          <div className="flex justify-between text-[11px] font-mono">
                            <span className="text-white/60 flex items-center gap-1">
                              <Zap className="w-3 h-3 text-amber-400 animate-pulse" /> Uploading directly to Firebase...
                            </span>
                            <span className="text-red-400 font-bold">{uploadProgress.percent}%</span>
                          </div>
                          <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-red-600 to-orange-500 rounded-full transition-all duration-300"
                              style={{ width: `${uploadProgress.percent}%` }}
                            />
                          </div>
                          <div className="flex justify-between text-[10px] font-mono text-white/50">
                            <span>{formatBytes(uploadProgress.bytesTransferred)} / {formatBytes(uploadProgress.totalBytes)}</span>
                            <span>{uploadProgress.speedBytesPerSec > 0 ? `${formatBytes(uploadProgress.speedBytesPerSec)}/s` : ''}</span>
                          </div>
                          <button
                            type="button"
                            onClick={cancelUpload}
                            className="w-full py-1 rounded bg-white/5 hover:bg-red-500/20 text-red-400 text-[10px] font-semibold flex items-center justify-center gap-1 transition-all"
                          >
                            <XCircle className="w-3 h-3" /> Cancel Upload
                          </button>
                        </div>
                      )}

                      {!isUploading && (
                        <button
                          type="button"
                          onClick={() => { setDeviceFile(null); resetUpload(); }}
                          className="text-[10px] text-red-400 hover:underline"
                        >
                          Change Video File
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {sourceTab === 'customUrl' && (
                <div className="space-y-2 bg-white/5 p-3 rounded-2xl border border-white/10">
                  <p className="text-[11px] text-slate-300">
                    Paste any YouTube, Vimeo, Google Drive, or direct MP4/WebM video stream URL:
                  </p>
                  <input
                    type="url"
                    value={pastedUrl}
                    onChange={(e) => setPastedUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=... or direct .mp4"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
                  />
                  <input
                    type="text"
                    value={pastedTitle}
                    onChange={(e) => setPastedTitle(e.target.value)}
                    placeholder="Video Title (Optional)"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
                  />
                </div>
              )}
            </div>

            {/* Room Name */}
            <div>
              <label className="block text-xs font-semibold text-white/70 mb-1.5 uppercase tracking-wider">
                Room Name
              </label>
              <input
                type="text"
                required
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="e.g. Friday Movie Night"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-red-500/50 transition-colors"
              />
            </div>

            {/* Privacy Toggle */}
            <div className="bg-white/5 p-3.5 rounded-xl border border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                {isPrivate ? <Lock className="w-4 h-4 text-amber-400" /> : <Globe className="w-4 h-4 text-green-400" />}
                <div>
                  <p className="text-xs font-semibold text-white">
                    {isPrivate ? 'Password Protected Room' : 'Public / Code Only'}
                  </p>
                  <p className="text-[10px] text-white/50">
                    {isPrivate ? 'Guests require password to join' : 'Anyone with code can join'}
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
                className="w-4 h-4 accent-red-600 rounded cursor-pointer"
              />
            </div>

            {/* Password input if private */}
            {isPrivate && (
              <div>
                <label className="block text-xs font-semibold text-white/70 mb-1.5 uppercase tracking-wider">
                  Room Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 absolute left-3.5 top-3 text-white/40" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter room password"
                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-red-500/50 transition-colors"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || isUploading || (sourceTab === 'library' ? !selectedVideo : sourceTab === 'upload' ? !deviceFile || !!deviceFileError : !pastedUrl.trim())}
              className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white font-bold text-sm shadow-lg shadow-red-600/30 transition-all disabled:opacity-50"
            >
              {isUploading ? `Uploading… ${uploadProgress.percent}%` : loading ? 'Generating Room…' : 'Create Watch Party'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
