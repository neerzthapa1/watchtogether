import { io, Socket } from 'socket.io-client';
import { PlaybackSyncPayload, RoomSettings } from '../types';

let socket: Socket | null = null;

export const getSocket = (): Socket => {
  if (!socket) {
    // Connect to current host/port or window.location.origin
    const serverUrl = window.location.origin;
    socket = io(serverUrl, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socket.on('connect', () => {
      console.log('⚡ Socket connected:', socket?.id);
    });

    socket.on('disconnect', (reason) => {
      console.log('⚡ Socket disconnected:', reason);
    });

    socket.on('connect_error', (error) => {
      console.warn('⚡ Socket connect error:', error);
    });
  }
  return socket;
};

export const joinRoomSocket = (roomId: string, user: { uid: string; displayName: string; photoURL?: string }, videoUrl?: string, videoTitle?: string) => {
  const s = getSocket();
  s.emit('join-room', { roomId, user, videoUrl, videoTitle });
};

export const leaveRoomSocket = (roomId: string) => {
  const s = getSocket();
  s.emit('leave-room', { roomId });
};

export const emitVideoPlay = (roomId: string, currentTime: number, playbackRate = 1) => {
  const s = getSocket();
  s.emit('video:play', { roomId, currentTime, playbackRate, timestamp: Date.now() });
};

export const emitVideoPause = (roomId: string, currentTime: number, playbackRate = 1) => {
  const s = getSocket();
  s.emit('video:pause', { roomId, currentTime, playbackRate, timestamp: Date.now() });
};

export const emitVideoSeek = (roomId: string, currentTime: number, playbackRate = 1) => {
  const s = getSocket();
  s.emit('video:seek', { roomId, currentTime, playbackRate, timestamp: Date.now() });
};

export const requestSyncState = (roomId: string) => {
  const s = getSocket();
  s.emit('video:sync-request', { roomId });
};

export const sendChatMessage = (roomId: string, message: string, user: { uid: string; displayName: string; photoURL?: string }) => {
  const s = getSocket();
  s.emit('chat:message', {
    roomId,
    message,
    user,
    timestamp: Date.now(),
  });
};

export const sendReaction = (roomId: string, emoji: string, user: { uid: string; displayName: string }) => {
  const s = getSocket();
  s.emit('reaction', {
    roomId,
    emoji,
    user,
    id: `react_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
  });
};

export const updateHostSettings = (roomId: string, settings: Partial<RoomSettings>) => {
  const s = getSocket();
  s.emit('host:settings', { roomId, settings });
};

export const kickUser = (roomId: string, targetUserId: string) => {
  const s = getSocket();
  s.emit('host:kick', { roomId, targetUserId });
};

export const endRoomSession = (roomId: string) => {
  const s = getSocket();
  s.emit('host:end-room', { roomId });
};
