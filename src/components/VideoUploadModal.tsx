import React, { useState, useRef } from 'react';
import {
  X, Film, CheckCircle2, AlertCircle, RefreshCw, XCircle, Pause, Play, Sparkles
} from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { VideoItem } from '../types';
import {
  useFirebaseUpload,
  formatBytes,
  formatEta,
  MAX_UPLOAD_SIZE_GB,
  MAX_UPLOAD_SIZE_BYTES
} from '../hooks/useFirebaseUpload';

interface VideoUploadModalProps {
  onClose: () => void;
  onSuccess?: (video: VideoItem) => void;
}

const ALLOWED_EXT_RE = /\.(mp4|webm|mov|mkv|avi|m4v)$/i;

export default function VideoUploadModal({ onClose, onSuccess }: VideoUploadModalProps) {
  const { currentUser } = useAuth();
  const {
    startUpload,
    cancelUpload,
    pauseUpload,
    resumeUpload,
    status,
    progress,
    error,
    reset,
  } = useFirebaseUpload();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isUploading = status === 'uploading';
  const isPaused = status === 'paused';
  const isCompleting = status === 'completing';
  const isSuccess = status === 'success';
  const isError = status === 'error';
  const isCancelled = status === 'cancelled';
  const isBusy = isUploading || isPaused || isCompleting;

  // ── Light Validation & Instant Resumable Upload Start ────────────────────────
  const handleFileSelect = async (file: File) => {
    setValidationError(null);
    reset();

    // 1. Validate file extension/MIME
    const isVideoType =
      file.type.startsWith('video/') ||
      ALLOWED_EXT_RE.test(file.name);

    if (!isVideoType) {
      setValidationError('Unsupported video format. Please select MP4, WebM, or MOV.');
      return;
    }

    // 2. Reject files larger than 12 GB before starting upload
    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      setValidationError(
        `File is too large (${formatBytes(file.size)}). Maximum allowed size is ${MAX_UPLOAD_SIZE_GB} GB.`
      );
      return;
    }

    setSelectedFile(file);

    // Derive video title from filename
    const rawTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
    const title = rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1);

    const ownerId = currentUser?.uid || `guest_${Date.now()}`;
    const fileSlug = file.name.replace(/[^a-zA-Z0-9.]/g, '_').slice(0, 40);
    const videoId = `vid_${ownerId.slice(0, 8)}_${Date.now()}_${fileSlug}`;
    const storagePath = `videos/${ownerId}/${videoId}_${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;

    // 3. START DIRECT RESUMABLE FIREBASE UPLOAD (Memory-safe Blob slicing)
    try {
      const { downloadURL, metadata } = await startUpload(file, storagePath);

      const videoData: VideoItem = {
        videoId,
        ownerId,
        title,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type || 'video/mp4',
        storagePath,
        downloadURL,
        duration: metadata.duration || 120,
        thumbnail:
          metadata.thumbnail ||
          'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=600&auto=format&fit=crop&q=80',
        createdAt: Date.now(),
      };

      try {
        await setDoc(doc(db, 'videos', videoId), videoData);
      } catch (fsErr) {
        console.warn('Firestore metadata save warning:', fsErr);
      }

      if (onSuccess) {
        onSuccess(videoData);
      }
    } catch (err: any) {
      if (err?.message === 'Upload was cancelled.') return;
      console.error('🔥 Upload execution error:', err);
    }
  };

  // Drag & drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (!isBusy && e.dataTransfer.files?.[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      handleFileSelect(e.target.files[0]);
    }
  };

  const formatSpeed = (bytesPerSec: number): string => {
    if (!bytesPerSec || bytesPerSec <= 0) return 'Calculating...';
    return `${formatBytes(bytesPerSec)}/s`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-[#0d0d12]/95 border border-white/10 rounded-3xl shadow-2xl overflow-hidden p-6 text-white backdrop-blur-xl">
        {/* Close Button */}
        <button
          onClick={isBusy ? undefined : onClose}
          disabled={isBusy}
          className="absolute top-4 right-4 text-white/50 hover:text-white p-1.5 rounded-xl hover:bg-white/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*,.mp4,.webm,.mov,.mkv,.avi,.m4v"
          disabled={isBusy}
          onChange={handleInputChange}
          className="hidden"
        />

        {/* Validation Error Banner */}
        {validationError && (
          <div className="mb-4 p-3 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span className="flex-1">{validationError}</span>
            <button
              onClick={() => { setValidationError(null); reset(); }}
              className="text-white/60 hover:text-white text-xs font-semibold px-2 py-1 bg-white/10 rounded-lg"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* ── STATE 1: IDLE / SELECTING ──────────────────────────────────────── */}
        {status === 'idle' && (
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center text-center py-8 px-4 border-2 border-dashed rounded-2xl transition-all ${
              dragActive
                ? 'border-red-500 bg-red-500/10 scale-[1.01] cursor-copy'
                : 'border-white/10 hover:border-white/25 bg-white/[0.02]'
            }`}
          >
            <div className="w-16 h-16 rounded-full bg-red-600/10 border border-red-500/20 text-red-400 flex items-center justify-center mb-4 shadow-lg shadow-red-600/10">
              <Film className="w-8 h-8" />
            </div>

            <h2 className="text-2xl font-black text-white tracking-tight mb-1">
              Upload a Movie
            </h2>

            <p className="text-white/60 text-xs max-w-xs mb-1">
              Select a video from your device and watch together with friends.
            </p>

            <p className="text-[11px] font-semibold text-red-400/90 mb-5">
              Maximum upload size: <span className="font-bold text-red-400">{MAX_UPLOAD_SIZE_GB} GB</span>
            </p>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white font-bold text-sm shadow-lg shadow-red-600/30 transition-all hover:scale-105 active:scale-95 mb-4"
            >
              Choose Video
            </button>

            <p className="text-[11px] font-mono text-white/40 tracking-wider uppercase">
              MP4 • WebM • MOV
            </p>
          </div>
        )}

        {/* ── STATE 2: UPLOADING / PAUSED / COMPLETING ─────────────────────── */}
        {isBusy && selectedFile && (
          <div className="py-4 space-y-5 font-sans">
            {/* Selected File Card */}
            <div>
              <p className="text-[11px] uppercase tracking-wider font-semibold text-white/40 mb-1">Selected:</p>
              <div className="bg-white/5 p-3 rounded-2xl border border-white/10 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-600/20 border border-red-500/30 text-red-400 flex items-center justify-center shrink-0">
                  <Film className="w-5 h-5" />
                </div>
                <div className="overflow-hidden flex-1">
                  <h3 className="font-bold text-sm text-white truncate" title={selectedFile.name}>
                    {selectedFile.name}
                  </h3>
                  <p className="text-xs text-white/60 font-mono">{formatBytes(selectedFile.size)}</p>
                </div>
              </div>
            </div>

            {/* Upload Progress Section */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-white/80 uppercase tracking-wider flex items-center gap-1.5">
                  {isCompleting ? (
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                  ) : isPaused ? (
                    <Pause className="w-3.5 h-3.5 text-amber-400" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                  )}
                  {isCompleting ? 'Finalizing...' : isPaused ? 'Paused' : 'Uploading'}
                </span>
                <span className="font-mono text-red-400 text-sm font-bold">
                  {progress.percent}%
                </span>
              </div>

              {/* Progress Bar */}
              <div className="relative w-full h-3 bg-white/10 rounded-full overflow-hidden border border-white/5">
                <div
                  className="h-full bg-gradient-to-r from-red-600 via-orange-500 to-amber-400 rounded-full transition-all duration-300"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>

              {/* Metrics Rows: Size / Speed / Remaining */}
              <div className="space-y-1 pt-1 font-mono text-xs text-white/70">
                <div className="flex items-center justify-between">
                  <span className="text-white/90 font-semibold">
                    {formatBytes(progress.bytesTransferred)} / {formatBytes(progress.totalBytes)}
                  </span>
                  <span>{formatSpeed(progress.speedBytesPerSec)}</span>
                </div>
                <div className="flex justify-end text-[11px] text-white/50">
                  <span>{formatEta(progress.etaSeconds)}</span>
                </div>
              </div>
            </div>

            {/* Action Controls */}
            <div className="flex items-center gap-2 pt-1">
              {isPaused ? (
                <button
                  type="button"
                  onClick={resumeUpload}
                  className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 border border-white/10"
                >
                  <Play className="w-4 h-4 text-green-400 fill-current" /> Resume
                </button>
              ) : (
                <button
                  type="button"
                  onClick={pauseUpload}
                  className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 border border-white/10"
                >
                  <Pause className="w-4 h-4 text-amber-400" /> Pause
                </button>
              )}

              <button
                type="button"
                onClick={cancelUpload}
                className="flex-1 py-2.5 rounded-xl bg-red-600/10 hover:bg-red-600/20 text-red-400 border border-red-500/20 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
              >
                <XCircle className="w-4 h-4" /> Cancel
              </button>
            </div>
          </div>
        )}

        {/* ── STATE 3: SUCCESS ──────────────────────────────────────────────── */}
        {isSuccess && (
          <div className="py-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 flex items-center justify-center mx-auto shadow-lg shadow-green-500/10">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div>
              <h3 className="text-xl font-bold text-white mb-1">✓ Upload complete</h3>
              <p className="text-sm font-medium text-white/80 truncate max-w-xs mx-auto">
                {selectedFile?.name || 'Movie file'}
              </p>
              <p className="text-xs text-white/50 mt-1">Ready to watch</p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white font-bold text-sm shadow-lg shadow-red-600/30 transition-all hover:scale-105"
            >
              Continue
            </button>
          </div>
        )}

        {/* ── STATE 4: ERROR ────────────────────────────────────────────────── */}
        {isError && (
          <div className="py-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mx-auto">
              <AlertCircle className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-white mb-1">Upload failed</h3>
              <p className="text-xs text-red-300 bg-red-500/10 border border-red-500/20 p-3 rounded-xl max-w-xs mx-auto text-left">
                {error || 'An error occurred during upload. Please try again.'}
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  if (selectedFile) handleFileSelect(selectedFile);
                }}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs shadow-md shadow-red-600/20 flex items-center justify-center gap-1.5 transition-colors"
              >
                <RefreshCw className="w-4 h-4" /> Retry
              </button>
              <button
                type="button"
                onClick={() => { reset(); setSelectedFile(null); }}
                className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-colors border border-white/10"
              >
                Choose Video
              </button>
            </div>
          </div>
        )}

        {/* ── STATE 5: CANCELLED ────────────────────────────────────────────── */}
        {isCancelled && (
          <div className="py-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mx-auto">
              <XCircle className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-white mb-1">Upload Cancelled</h3>
              <p className="text-xs text-white/50">The upload task was stopped.</p>
            </div>

            <button
              type="button"
              onClick={() => { reset(); setSelectedFile(null); }}
              className="w-full py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/10 transition-colors"
            >
              Start Over
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
