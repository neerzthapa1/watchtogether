export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  createdAt: number;
}

export interface VideoItem {
  videoId: string;
  ownerId: string;
  title: string;
  fileName: string;
  fileSize: number; // in bytes
  mimeType: string;
  storagePath: string;
  downloadURL: string;
  duration?: number; // in seconds
  thumbnail?: string;
  createdAt: number;
  isSample?: boolean;
}

export interface PlaybackState {
  isPlaying: boolean;
  currentTime: number;
  playbackRate: number;
  updatedAt: number;
}

export interface RoomSettings {
  chatEnabled: boolean;
  reactionsEnabled: boolean;
  everyoneCanControl: boolean;
}

export interface WatchRoom {
  roomId: string;
  name: string;
  hostId: string;
  hostDisplayName: string;
  videoId: string;
  videoUrl: string;
  videoTitle: string;
  isPrivate: boolean;
  password?: string | null;
  playback: PlaybackState;
  settings: RoomSettings;
  createdAt: number;
  isEnded?: boolean;
}

export interface Participant {
  userId: string;
  displayName: string;
  photoURL?: string;
  socketId: string;
  isHost: boolean;
  joinedAt: number;
}

export interface ChatMessage {
  messageId: string;
  roomId: string;
  userId: string;
  displayName: string;
  photoURL?: string;
  message: string;
  createdAt: number;
  isSystem?: boolean;
}

export interface ReactionEvent {
  id: string;
  emoji: string;
  userId: string;
  displayName: string;
  xOffset: number; // random offset percentage for floating animation
}

// Socket payload types
export interface PlaybackSyncPayload {
  roomId: string;
  currentTime: number;
  isPlaying: boolean;
  timestamp: number;
  senderId?: string;
}
