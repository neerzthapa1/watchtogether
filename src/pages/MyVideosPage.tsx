import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Video, UploadCloud, PlusCircle, Trash2, Clock, HardDrive, Calendar, AlertCircle, ArrowLeft } from 'lucide-react';
import { collection, query, where, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { ref, deleteObject } from 'firebase/storage';
import { db, storage } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { VideoItem } from '../types';
import VideoUploadModal from '../components/VideoUploadModal';
import CreateRoomModal from '../components/CreateRoomModal';

export default function MyVideosPage() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedVideoForRoom, setSelectedVideoForRoom] = useState<VideoItem | undefined>(undefined);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    async function loadVideos() {
      if (!currentUser) {
        setLoading(false);
        return;
      }

      try {
        const q = query(collection(db, 'videos'), where('ownerId', '==', currentUser.uid));
        const snap = await getDocs(q);
        const list: VideoItem[] = [];
        snap.forEach((d) => list.push(d.data() as VideoItem));
        setVideos(list.sort((a, b) => b.createdAt - a.createdAt));
      } catch (err) {
        console.warn('Error loading videos:', err);
      } finally {
        setLoading(false);
      }
    }
    loadVideos();
  }, [currentUser]);

  const handleDeleteVideo = async (video: VideoItem) => {
    if (!confirm(`Are you sure you want to delete "${video.title}"? This cannot be undone.`)) {
      return;
    }

    setDeletingId(video.videoId);

    try {
      // 1. Remove from Firestore
      await deleteDoc(doc(db, 'videos', video.videoId));

      // 2. Remove from Firebase Storage if storagePath exists
      if (video.storagePath) {
        try {
          const sRef = ref(storage, video.storagePath);
          await deleteObject(sRef);
        } catch (sErr) {
          console.warn('Storage file deletion note:', sErr);
        }
      }

      setVideos((prev) => prev.filter((v) => v.videoId !== video.videoId));
    } catch (err) {
      console.error('Failed to delete video:', err);
      alert('Could not delete video. Please try again.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#050507] text-white pb-20 font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Back Link */}
        <button
          onClick={() => navigate('/dashboard')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/60 hover:text-white mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </button>

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-red-400 font-bold text-xs uppercase tracking-wider mb-1">
              <Video className="w-4 h-4" />
              <span>PERSONAL MEDIA LIBRARY</span>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">My Uploaded Movies</h1>
            <p className="text-sm text-white/60 mt-1">Manage video files saved to your account.</p>
          </div>

          <button
            onClick={() => setShowUploadModal(true)}
            className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white font-bold text-sm shadow-lg shadow-red-600/30 transition-all hover:scale-105"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Upload New Movie</span>
          </button>
        </div>

        {/* Video Cards Grid */}
        {loading ? (
          <div className="text-center py-20">
            <div className="inline-block w-8 h-8 border-4 border-red-500/20 border-t-red-500 rounded-full animate-spin mb-4" />
            <p className="text-sm text-white/60">Loading your video library...</p>
          </div>
        ) : videos.length === 0 ? (
          <div className="bg-white/5 border border-white/10 backdrop-blur-xl rounded-3xl p-12 text-center max-w-xl mx-auto shadow-2xl">
            <div className="w-16 h-16 rounded-2xl bg-red-600/10 border border-red-500/20 text-red-400 flex items-center justify-center mx-auto mb-4">
              <Video className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">No Saved Videos Yet</h3>
            <p className="text-sm text-white/60 mb-6">
              Upload MP4, WebM, or MOV movie files directly to host synchronized watch parties.
            </p>
            <button
              onClick={() => setShowUploadModal(true)}
              className="px-6 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm shadow-lg shadow-red-600/30"
            >
              Upload Video Now
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {videos.map((video) => (
              <div
                key={video.videoId}
                className="bg-white/5 border border-white/10 hover:border-red-500/40 backdrop-blur-md rounded-2xl overflow-hidden transition-all flex flex-col justify-between group shadow-xl"
              >
                <div className="relative aspect-video bg-black overflow-hidden">
                  <img
                    src={video.thumbnail || 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=600&auto=format&fit=crop&q=80'}
                    alt={video.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute bottom-2 right-2 bg-black/80 backdrop-blur-md px-2 py-0.5 rounded text-[10px] font-mono text-white flex items-center gap-1 border border-white/10">
                    <Clock className="w-3 h-3 text-red-400" />
                    {Math.floor((video.duration || 0) / 60)}m
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-white text-base truncate mb-1">{video.title}</h3>
                    <div className="space-y-1 text-xs text-white/50 mb-4">
                      <p className="flex items-center gap-1.5 truncate">
                        <HardDrive className="w-3.5 h-3.5 text-white/40 shrink-0" />
                        <span>{(video.fileSize / (1024 * 1024)).toFixed(1)} MB • {video.fileName}</span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-white/40 shrink-0" />
                        <span>{new Date(video.createdAt).toLocaleDateString()}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t border-white/10">
                    <button
                      onClick={() => {
                        setSelectedVideoForRoom(video);
                        setShowCreateModal(true);
                      }}
                      className="flex-1 py-2 px-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1 shadow-md shadow-red-600/20"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Create Room</span>
                    </button>

                    <button
                      onClick={() => handleDeleteVideo(video)}
                      disabled={deletingId === video.videoId}
                      className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-colors disabled:opacity-50"
                      title="Delete video"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showUploadModal && (
        <VideoUploadModal
          onClose={() => setShowUploadModal(false)}
          onSuccess={(newVid) => setVideos((prev) => [newVid, ...prev])}
        />
      )}
      {showCreateModal && (
        <CreateRoomModal
          onClose={() => setShowCreateModal(false)}
          preselectedVideo={selectedVideoForRoom}
        />
      )}
    </div>
  );
}
