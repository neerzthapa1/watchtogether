import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PlusCircle, KeyRound, UploadCloud, Film, Users, Play, Clock, HardDrive, Trash2, Sparkles, Video } from 'lucide-react';
import { collection, query, where, getDocs, limit, orderBy } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { VideoItem, WatchRoom } from '../types';
import { SAMPLE_VIDEOS } from '../data/sampleVideos';
import CreateRoomModal from '../components/CreateRoomModal';
import JoinRoomModal from '../components/JoinRoomModal';
import VideoUploadModal from '../components/VideoUploadModal';

export default function DashboardPage() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const [recentRooms, setRecentRooms] = useState<WatchRoom[]>([]);
  const [myVideos, setMyVideos] = useState<VideoItem[]>([]);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [showJoinRoom, setShowJoinRoom] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedVideoForRoom, setSelectedVideoForRoom] = useState<VideoItem | undefined>(undefined);

  useEffect(() => {
    async function fetchData() {
      try {
        // Fetch public/recent rooms
        const roomsQuery = query(collection(db, 'rooms'), limit(8));
        const roomsSnap = await getDocs(roomsQuery);
        const roomsList: WatchRoom[] = [];
        roomsSnap.forEach((doc) => {
          const r = doc.data() as WatchRoom;
          if (!r.isEnded) roomsList.push(r);
        });
        setRecentRooms(roomsList);

        // Fetch user's uploaded videos if logged in
        if (currentUser) {
          const videosQuery = query(collection(db, 'videos'), where('ownerId', '==', currentUser.uid));
          const vSnap = await getDocs(videosQuery);
          const vList: VideoItem[] = [];
          vSnap.forEach((doc) => vList.push(doc.data() as VideoItem));
          setMyVideos(vList);
        }
      } catch (err) {
        console.warn('Dashboard fetch error:', err);
      }
    }
    fetchData();
  }, [currentUser]);

  const handleCreateFromVideo = (video: VideoItem) => {
    setSelectedVideoForRoom(video);
    setShowCreateRoom(true);
  };

  return (
    <div className="min-h-screen bg-[#050507] text-white pb-20 font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Welcome Header */}
        <div className="bg-white/5 border border-white/10 backdrop-blur-xl rounded-3xl p-6 sm:p-8 mb-8 relative overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 w-80 h-80 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
            <div className="flex items-center gap-4">
              <img
                src={currentUser?.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                alt={currentUser?.displayName || 'User'}
                className="w-16 h-16 rounded-2xl object-cover border-2 border-red-500/50 shadow-lg"
              />
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-red-400">Cinematic Hub</span>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  Welcome back, {currentUser?.displayName || 'Cinephile'}
                </h1>
                <p className="text-xs text-white/60 mt-1">Ready for your next synchronized movie night?</p>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <button
                onClick={() => {
                  setSelectedVideoForRoom(undefined);
                  setShowCreateRoom(true);
                }}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white font-bold text-sm shadow-lg shadow-red-600/30 transition-all hover:scale-105"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Create Room</span>
              </button>

              <button
                onClick={() => setShowJoinRoom(true)}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white/90 border border-white/10 font-semibold text-sm transition-colors"
              >
                <KeyRound className="w-4 h-4 text-red-400" />
                <span>Join Code</span>
              </button>

              <button
                onClick={() => setShowUploadModal(true)}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white/90 border border-white/10 font-semibold text-sm transition-colors"
              >
                <UploadCloud className="w-4 h-4 text-orange-400" />
                <span>Upload Movie</span>
              </button>
            </div>
          </div>
        </div>

        {/* Section 1: Recent Active Watch Rooms */}
        <section className="mb-12">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Film className="w-5 h-5 text-red-500" />
              <h2 className="text-xl font-bold text-white tracking-tight">Active Watch Rooms</h2>
            </div>
            <button
              onClick={() => setShowJoinRoom(true)}
              className="text-xs font-semibold text-red-400 hover:text-red-300"
            >
              Join by Room Code →
            </button>
          </div>

          {recentRooms.length === 0 ? (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-8 text-center text-white/60 backdrop-blur-md">
              <Film className="w-10 h-10 text-white/30 mx-auto mb-3" />
              <p className="text-sm font-semibold text-white/90">No active public watch rooms right now</p>
              <p className="text-xs text-white/50 mt-1 mb-4">Create your own private room and invite your friends!</p>
              <button
                onClick={() => setShowCreateRoom(true)}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-xs shadow-md shadow-red-600/30"
              >
                Create Watch Room
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {recentRooms.map((room) => (
                <div
                  key={room.roomId}
                  className="bg-white/5 border border-white/10 hover:border-red-500/40 backdrop-blur-md rounded-2xl p-4 transition-all hover:shadow-xl flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-mono text-red-400 bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20 font-bold">
                        {room.roomId}
                      </span>
                      <span className="flex items-center gap-1 text-[11px] text-green-400 bg-green-500/10 px-2 py-0.5 rounded border border-green-500/20 font-medium">
                        <Users className="w-3 h-3" /> Active
                      </span>
                    </div>

                    <h3 className="font-bold text-white text-base truncate mb-1 group-hover:text-red-400 transition-colors">
                      {room.name}
                    </h3>
                    <p className="text-xs text-white/50 truncate mb-4">
                      Host: <span className="text-white/80">{room.hostDisplayName}</span>
                    </p>
                  </div>

                  <button
                    onClick={() => navigate(`/room/${room.roomId}`)}
                    className="w-full py-2 px-3 rounded-xl bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/30 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Join Room →</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Section 2: My Uploaded Videos */}
        <section className="mb-12">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Video className="w-5 h-5 text-orange-400" />
              <h2 className="text-xl font-bold text-white tracking-tight">My Video Library</h2>
            </div>

            <div className="flex items-center gap-3">
              <Link to="/my-videos" className="text-xs font-semibold text-red-400 hover:text-red-300">
                View All Videos →
              </Link>
              <button
                onClick={() => setShowUploadModal(true)}
                className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold text-xs transition-colors flex items-center gap-1.5 shadow-md shadow-red-600/20"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Upload New</span>
              </button>
            </div>
          </div>

          {myVideos.length === 0 ? (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 text-center backdrop-blur-md">
              <p className="text-sm font-medium text-white/80 mb-1">No custom videos added yet.</p>
              <p className="text-xs text-white/50">Explore or test with demo movies from the library below.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {myVideos.map((video) => (
                <div
                  key={video.videoId}
                  className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden hover:border-red-500/40 backdrop-blur-md transition-all group flex flex-col justify-between"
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

                  <div className="p-3.5 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="font-bold text-white text-sm truncate mb-1">{video.title}</h4>
                      <p className="text-[11px] text-white/50 truncate mb-3">
                        {(video.fileSize / (1024 * 1024)).toFixed(1)} MB • {video.fileName}
                      </p>
                    </div>

                    <button
                      onClick={() => handleCreateFromVideo(video)}
                      className="w-full py-2 px-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-xs shadow-md shadow-red-600/20 transition-colors flex items-center justify-center gap-1.5"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>Create Watch Room</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Section 3: Demo & Public Sample Movies */}
        <section className="mb-12">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">Instant Demo Movies</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {SAMPLE_VIDEOS.map((sample) => (
              <div
                key={sample.videoId}
                className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden hover:border-amber-500/40 backdrop-blur-md transition-all flex flex-col justify-between"
              >
                <div className="relative aspect-video bg-black overflow-hidden">
                  <img
                    src={sample.thumbnail}
                    alt={sample.title}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2 left-2 bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded">
                    DEMO MP4
                  </span>
                </div>

                <div className="p-3.5">
                  <h4 className="font-bold text-white text-sm truncate mb-1">{sample.title}</h4>
                  <p className="text-[11px] text-white/50 mb-3">{Math.floor((sample.duration || 0) / 60)} minutes • Free Sample</p>

                  <button
                    onClick={() => handleCreateFromVideo(sample)}
                    className="w-full py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-white font-semibold text-xs border border-white/10 transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5 fill-current text-amber-400" />
                    <span>Watch Demo Party</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {showCreateRoom && (
        <CreateRoomModal
          onClose={() => setShowCreateRoom(false)}
          preselectedVideo={selectedVideoForRoom}
        />
      )}
      {showJoinRoom && <JoinRoomModal onClose={() => setShowJoinRoom(false)} />}
      {showUploadModal && (
        <VideoUploadModal
          onClose={() => setShowUploadModal(false)}
          onSuccess={(newVid) => {
            setMyVideos((prev) => [newVid, ...prev]);
            handleCreateFromVideo(newVid);
          }}
        />
      )}
    </div>
  );
}
