import React, { useState } from 'react';
import { X, Settings, MessageSquare, Heart, Shield, UserX, Power, Video, Check, Loader2, XCircle, Zap } from 'lucide-react';
import { Participant, RoomSettings } from '../types';
import { SAMPLE_VIDEOS } from '../data/sampleVideos';
import { useFirebaseUpload, formatBytes } from '../hooks/useFirebaseUpload';

interface RoomSettingsModalProps {
  onClose: () => void;
  settings: RoomSettings;
  participants: Participant[];
  currentUserId: string;
  isHost: boolean;
  currentVideoUrl?: string;
  currentVideoTitle?: string;
  onUpdateSettings: (newSettings: Partial<RoomSettings>) => void;
  onKickParticipant: (targetUserId: string) => void;
  onEndRoom: () => void;
  onUpdateVideoUrl?: (newUrl: string, newTitle?: string) => void;
}

export default function RoomSettingsModal({
  onClose,
  settings,
  participants,
  currentUserId,
  isHost,
  currentVideoUrl = '',
  currentVideoTitle = '',
  onUpdateSettings,
  onKickParticipant,
  onEndRoom,
  onUpdateVideoUrl,
}: RoomSettingsModalProps) {
  const [customUrl, setCustomUrl] = useState(currentVideoUrl);
  const [customTitle, setCustomTitle] = useState(currentVideoTitle);
  const [urlUpdated, setUrlUpdated] = useState(false);
  const [fileValidationError, setFileValidationError] = useState<string | null>(null);
  const { startUpload, cancelUpload, status: uploadStatus, progress: uploadProgress, error: uploadError, reset: resetUpload } = useFirebaseUpload();
  const isUploading = uploadStatus === 'uploading';

  const handleApplyCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl.trim() || !onUpdateVideoUrl) return;
    onUpdateVideoUrl(customUrl.trim(), customTitle.trim() || 'Custom Video');
    setUrlUpdated(true);
    setTimeout(() => setUrlUpdated(false), 2000);
  };

  const handleSelectPreset = (url: string, title: string) => {
    setCustomUrl(url);
    setCustomTitle(title);
    if (onUpdateVideoUrl) {
      onUpdateVideoUrl(url, title);
      setUrlUpdated(true);
      setTimeout(() => setUrlUpdated(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden p-6 text-white max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-6 text-indigo-400">
          <Settings className="w-6 h-6" />
          <h2 className="text-xl font-bold text-white">Watch Room Controls</h2>
        </div>

        {/* Change Video Stream Section */}
        {onUpdateVideoUrl && (
          <div className="space-y-3 mb-6 bg-slate-950 p-3.5 rounded-xl border border-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-red-400 font-semibold text-xs uppercase tracking-wider">
                <Video className="w-4 h-4" />
                <span>Change Video Stream</span>
              </div>
              {urlUpdated && (
                <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full flex items-center gap-1 font-bold">
                  <Check className="w-3 h-3" /> Updated!
                </span>
              )}
            </div>

            <form onSubmit={handleApplyCustomUrl} className="space-y-2">
              <input
                type="url"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="Paste YouTube, Vimeo, GDrive, or MP4 URL..."
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
              />
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="Video Title (Optional)"
                  className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
                />
                <button
                  type="submit"
                  disabled={!customUrl.trim()}
                  className="px-3 py-1.5 bg-red-600 hover:bg-red-500 disabled:opacity-40 text-white rounded-lg text-xs font-bold transition-colors"
                >
                  Apply
                </button>
              </div>
            </form>

            <div className="pt-2 border-t border-slate-800/80">
              <label className="block text-[10px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
                Or Upload Local File from Device:
              </label>
              {fileValidationError && (
                <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 px-2.5 py-1.5 rounded-lg mb-2">{fileValidationError}</p>
              )}
              {uploadError && (
                <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 px-2.5 py-1.5 rounded-lg mb-2">{uploadError}</p>
              )}
              {isUploading ? (
                <div className="space-y-2 bg-slate-800/80 p-2.5 rounded-lg border border-slate-700">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="flex items-center gap-1 text-white/60">
                      <Zap className="w-3 h-3 text-amber-400 animate-pulse" /> Direct Uploading…
                    </span>
                    <span className="text-red-400 font-bold">{uploadProgress.percent}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-red-600 to-orange-500 rounded-full transition-all duration-300"
                      style={{ width: `${uploadProgress.percent}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] font-mono text-white/40">
                    <span>{formatBytes(uploadProgress.bytesTransferred)} / {formatBytes(uploadProgress.totalBytes)}</span>
                    <span>{uploadProgress.speedBytesPerSec > 0 ? `${formatBytes(uploadProgress.speedBytesPerSec)}/s` : ''}</span>
                  </div>
                  <button
                    type="button"
                    onClick={cancelUpload}
                    className="w-full py-1.5 rounded-lg bg-white/5 hover:bg-red-500/15 border border-white/10 text-white/40 hover:text-red-400 text-[11px] font-semibold flex items-center justify-center gap-1 transition-all"
                  >
                    <XCircle className="w-3 h-3" /> Cancel Upload
                  </button>
                </div>
              ) : (
                <input
                  type="file"
                  accept="video/*,.mp4,.webm,.mov,.mkv"
                  onChange={async (e) => {
                    if (e.target.files && e.target.files[0] && onUpdateVideoUrl) {
                      const f = e.target.files[0];
                      setFileValidationError(null);
                      resetUpload();

                      // Lightweight Validation
                      const MAX_BYTES = 12 * 1024 * 1024 * 1024;
                      const isVideo = f.type.startsWith('video/') || /\.(mp4|webm|mov|mkv|avi|m4v)$/i.test(f.name);
                      if (!isVideo) { setFileValidationError('Unsupported file type. Use MP4, WebM, MOV, or MKV.'); return; }
                      if (f.size > MAX_BYTES) { setFileValidationError(`File too large (${formatBytes(f.size)}). Maximum limit is 12 GB.`); return; }

                      const cleanName = f.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
                      const titleStr = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
                      setCustomTitle(titleStr);

                      const storagePath = `videos/${currentUserId || 'guest'}/room_${Date.now()}_${f.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
                      try {
                        const { downloadURL } = await startUpload(f, storagePath);
                        setCustomUrl(downloadURL);
                        onUpdateVideoUrl(downloadURL, titleStr);
                        setUrlUpdated(true);
                        setTimeout(() => setUrlUpdated(false), 2000);
                      } catch (err: any) {
                        if (err?.message === 'Upload was cancelled.') return;
                      }
                    }
                  }}
                  className="w-full text-xs text-slate-300 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-semibold file:bg-slate-800 file:text-slate-200 hover:file:bg-slate-700 cursor-pointer"
                />
              )}
            </div>

            <div className="pt-2">
              <p className="text-[10px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Or pick working sample stream:</p>
              <div className="grid grid-cols-2 gap-1.5">
                {SAMPLE_VIDEOS.map((vid) => (
                  <button
                    key={vid.videoId}
                    type="button"
                    onClick={() => handleSelectPreset(vid.downloadURL, vid.title)}
                    className={`text-left p-2 rounded-lg border text-[11px] font-medium truncate transition-all ${
                      customUrl === vid.downloadURL
                        ? 'bg-red-500/20 border-red-500/50 text-white font-bold'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700 text-slate-300'
                    }`}
                  >
                    🎬 {vid.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Toggles */}
        <div className="space-y-3 mb-6">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Room Options</p>

          <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
            <div className="flex items-center gap-2.5">
              <MessageSquare className="w-4 h-4 text-indigo-400" />
              <div>
                <p className="text-xs font-semibold text-white">Enable Group Chat</p>
                <p className="text-[10px] text-slate-400">Allow participants to send chat messages</p>
              </div>
            </div>
            <input
              type="checkbox"
              disabled={!isHost}
              checked={settings.chatEnabled}
              onChange={(e) => onUpdateSettings({ chatEnabled: e.target.checked })}
              className="w-4 h-4 accent-indigo-600 cursor-pointer disabled:opacity-50"
            />
          </div>

          <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
            <div className="flex items-center gap-2.5">
              <Heart className="w-4 h-4 text-pink-400" />
              <div>
                <p className="text-xs font-semibold text-white">Enable Live Reactions</p>
                <p className="text-[10px] text-slate-400">Allow floating video emojis</p>
              </div>
            </div>
            <input
              type="checkbox"
              disabled={!isHost}
              checked={settings.reactionsEnabled}
              onChange={(e) => onUpdateSettings({ reactionsEnabled: e.target.checked })}
              className="w-4 h-4 accent-indigo-600 cursor-pointer disabled:opacity-50"
            />
          </div>

          <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
            <div className="flex items-center gap-2.5">
              <Shield className="w-4 h-4 text-emerald-400" />
              <div>
                <p className="text-xs font-semibold text-white">Allow Everyone to Control Video</p>
                <p className="text-[10px] text-slate-400">Guests can play, pause & seek video</p>
              </div>
            </div>
            <input
              type="checkbox"
              disabled={!isHost}
              checked={settings.everyoneCanControl}
              onChange={(e) => onUpdateSettings({ everyoneCanControl: e.target.checked })}
              className="w-4 h-4 accent-indigo-600 cursor-pointer disabled:opacity-50"
            />
          </div>
        </div>

        {/* Participant List & Kick actions */}
        <div className="space-y-3 mb-6">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Manage Participants ({participants.length})
          </p>
          <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
            {participants.map((p) => (
              <div key={p.userId} className="flex items-center justify-between bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                <div className="flex items-center gap-2.5">
                  <img
                    src={p.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                    alt={p.displayName}
                    className="w-7 h-7 rounded-full object-cover border border-slate-700"
                  />
                  <div>
                    <p className="text-xs font-semibold text-white">
                      {p.displayName} {p.userId === currentUserId && '(You)'}
                    </p>
                    {p.isHost && (
                      <span className="text-[9px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-1.5 py-0.2 rounded uppercase font-bold">
                        HOST
                      </span>
                    )}
                  </div>
                </div>

                {isHost && !p.isHost && p.userId !== currentUserId && (
                  <button
                    onClick={() => onKickParticipant(p.userId)}
                    className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-xs flex items-center gap-1 transition-colors"
                    title="Kick user from watch room"
                  >
                    <UserX className="w-3.5 h-3.5" />
                    <span>Kick</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* End Room Button for Host */}
        {isHost && (
          <div className="pt-4 border-t border-slate-800">
            <button
              onClick={() => {
                if (confirm('Are you sure you want to end this watch room for everyone?')) {
                  onEndRoom();
                  onClose();
                }
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <Power className="w-4 h-4 text-rose-400" />
              <span>End Watch Party Room</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
