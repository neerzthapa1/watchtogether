import { Server, Socket } from 'socket.io';

interface RoomParticipant {
  socketId: string;
  userId: string;
  displayName: string;
  photoURL?: string;
  isHost: boolean;
  joinedAt: number;
}

interface ActiveRoom {
  roomId: string;
  hostId: string;
  videoUrl?: string;
  videoTitle?: string;
  playback: {
    isPlaying: boolean;
    currentTime: number;
    playbackRate: number;
    updatedAt: number;
  };
  settings: {
    chatEnabled: boolean;
    reactionsEnabled: boolean;
    everyoneCanControl: boolean;
  };
  participants: Map<string, RoomParticipant>;
  chatHistory: any[];
}

const activeRooms = new Map<string, ActiveRoom>();

export function setupSocketHandler(io: Server) {
  io.on('connection', (socket: Socket) => {
    console.log(`🔌 Client connected: ${socket.id}`);

    // Join room event
    socket.on('join-room', ({ roomId, user, videoUrl, videoTitle }: { roomId: string; user: { uid: string; displayName: string; photoURL?: string }; videoUrl?: string; videoTitle?: string }) => {
      if (!roomId || !user || !user.uid) return;

      const normalizedRoomId = roomId.toUpperCase();
      console.log(`[WATCHROOM SERVER] join-room received for room: ${normalizedRoomId}, socket: ${socket.id}, user: ${user.displayName} (${user.uid})`);

      // Join the normalized room and store in socket data
      socket.join(normalizedRoomId);
      socket.data.roomId = normalizedRoomId;
      socket.data.userId = user.uid;

      // Retrieve or create the room using the normalized ID
      let room = activeRooms.get(normalizedRoomId);
      if (!room) {
        room = {
          roomId: normalizedRoomId,
          hostId: user.uid, // First user is default host or creator
          videoUrl: videoUrl || '',
          videoTitle: videoTitle || '',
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
          participants: new Map(),
          chatHistory: [],
        };
        activeRooms.set(normalizedRoomId, room);
      } else {
        if (videoUrl && (!room.videoUrl || room.hostId === user.uid)) {
          room.videoUrl = videoUrl;
        }
        if (videoTitle && (!room.videoTitle || room.hostId === user.uid)) {
          room.videoTitle = videoTitle;
        }
      }

      const isHost = room.hostId === user.uid || room.participants.size === 0;
      if (isHost) room.hostId = user.uid;

      const participant: RoomParticipant = {
        socketId: socket.id,
        userId: user.uid,
        displayName: user.displayName || 'Guest',
        photoURL: user.photoURL,
        isHost,
        joinedAt: Date.now(),
      };

      room.participants.set(user.uid, participant);

      // Send initial room state to newly joined client
      const playbackState = { ...room.playback };
      if (playbackState.isPlaying) {
        const elapsed = (Date.now() - playbackState.updatedAt) / 1000;
        playbackState.currentTime += elapsed * (playbackState.playbackRate || 1);
      }

      console.log(`[WATCHROOM SERVER] Sending initial room state to socket ${socket.id}: room=${normalizedRoomId}, videoUrl=${room.videoUrl}, isPlaying=${playbackState.isPlaying}, currentTime=${playbackState.currentTime}, chatMessagesCount=${room.chatHistory?.length || 0}`);

      socket.emit('room:initial-state', {
        roomId: normalizedRoomId,
        hostId: room.hostId,
        videoUrl: room.videoUrl,
        videoTitle: room.videoTitle,
        playback: playbackState,
        settings: room.settings,
        participants: Array.from(room.participants.values()),
        chatHistory: room.chatHistory || [],
      });

      // Broadcast updated participant presence list to all clients in room
      io.to(normalizedRoomId).emit('presence:update', Array.from(room.participants.values()));

      // Broadcast system join notification
      const sysMsg = {
        messageId: `sys_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        message: `${user.displayName || 'Someone'} joined the watch room`,
        createdAt: Date.now(),
      };
      if (!room.chatHistory) room.chatHistory = [];
      room.chatHistory.push({ ...sysMsg, userId: 'system', displayName: 'System', isSystem: true, roomId: normalizedRoomId });

      io.to(normalizedRoomId).emit('chat:system-message', sysMsg);

      console.log(`👤 User ${user.displayName} (${user.uid}) joined room ${normalizedRoomId}`);
    });

    // Video Play event
    socket.on('video:play', ({ roomId, currentTime, playbackRate }: { roomId: string; currentTime: number; playbackRate?: number }) => {
      const normalizedRoomId = roomId.toUpperCase();
      const room = activeRooms.get(normalizedRoomId);
      if (!room) return;

      room.playback.isPlaying = true;
      room.playback.currentTime = currentTime;
      room.playback.playbackRate = playbackRate ?? room.playback.playbackRate ?? 1;
      room.playback.updatedAt = Date.now();

      io.to(normalizedRoomId).emit('video:play', {
        roomId: normalizedRoomId,
        currentTime,
        isPlaying: true,
        playbackRate: room.playback.playbackRate,
        timestamp: Date.now(),
        senderId: socket.data.userId,
      });
    });

    // Video Pause event
    socket.on('video:pause', ({ roomId, currentTime, playbackRate }: { roomId: string; currentTime: number; playbackRate?: number }) => {
      const normalizedRoomId = roomId.toUpperCase();
      const room = activeRooms.get(normalizedRoomId);
      if (!room) return;

      room.playback.isPlaying = false;
      room.playback.currentTime = currentTime;
      room.playback.playbackRate = playbackRate ?? room.playback.playbackRate ?? 1;
      room.playback.updatedAt = Date.now();

      io.to(normalizedRoomId).emit('video:pause', {
        roomId: normalizedRoomId,
        currentTime,
        isPlaying: false,
        playbackRate: room.playback.playbackRate,
        timestamp: Date.now(),
        senderId: socket.data.userId,
      });
    });

    // Video Seek event
    socket.on('video:seek', ({ roomId, currentTime, playbackRate }: { roomId: string; currentTime: number; playbackRate?: number }) => {
      const normalizedRoomId = roomId.toUpperCase();
      const room = activeRooms.get(normalizedRoomId);
      if (!room) return;

      room.playback.currentTime = currentTime;
      room.playback.playbackRate = playbackRate ?? room.playback.playbackRate ?? 1;
      room.playback.updatedAt = Date.now();

      io.to(normalizedRoomId).emit('video:seek', {
        roomId: normalizedRoomId,
        currentTime,
        isPlaying: room.playback.isPlaying,
        playbackRate: room.playback.playbackRate,
        timestamp: Date.now(),
        senderId: socket.data.userId,
      });
    });

    // Video Sync request
    socket.on('video:sync-request', ({ roomId }: { roomId: string }) => {
      const normalizedRoomId = roomId.toUpperCase();
      const room = activeRooms.get(normalizedRoomId);
      if (!room) return;

      // Calculate current playback time based on elapsed time if playing
      let calculatedTime = room.playback.currentTime;
      if (room.playback.isPlaying) {
        const elapsed = (Date.now() - room.playback.updatedAt) / 1000;
        calculatedTime += elapsed * (room.playback.playbackRate || 1);
      }

      socket.emit('video:sync-response', {
        roomId: normalizedRoomId,
        currentTime: calculatedTime,
        isPlaying: room.playback.isPlaying,
        playbackRate: room.playback.playbackRate || 1,
        timestamp: Date.now(),
      });
    });

    // Chat Message event
    socket.on('chat:message', ({ roomId, message, user }: { roomId: string; message: string; user: { uid: string; displayName: string; photoURL?: string } }) => {
      const normalizedRoomId = roomId.toUpperCase();
      const room = activeRooms.get(normalizedRoomId);
      if (room && !room.settings.chatEnabled) {
        socket.emit('error:chat-disabled', 'Chat is currently disabled by host');
        return;
      }

      const trimmedMsg = (message || '').trim();
      if (!trimmedMsg || trimmedMsg.length > 500) return;

      const chatItem = {
        messageId: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        roomId: normalizedRoomId,
        userId: user.uid,
        displayName: user.displayName || 'User',
        photoURL: user.photoURL,
        message: trimmedMsg,
        createdAt: Date.now(),
      };

      if (room) {
        if (!room.chatHistory) room.chatHistory = [];
        room.chatHistory.push(chatItem);
        if (room.chatHistory.length > 100) room.chatHistory.shift();
      }

      console.log(`[WATCHROOM SERVER] chat:message broadcasted to ${normalizedRoomId}: "${trimmedMsg}" from ${user.displayName}`);
      io.to(normalizedRoomId).emit('chat:message', chatItem);
    });

    // Real-time Reaction event
    socket.on('reaction', ({ roomId, emoji, user, id }: { roomId: string; emoji: string; user: { uid: string; displayName: string }; id: string }) => {
      const normalizedRoomId = roomId.toUpperCase();
      const room = activeRooms.get(normalizedRoomId);
      if (room && !room.settings.reactionsEnabled) return;

      io.to(normalizedRoomId).emit('reaction', {
        id: id || `react_${Date.now()}`,
        emoji,
        userId: user.uid,
        displayName: user.displayName,
        xOffset: Math.floor(Math.random() * 80) + 10, // 10% to 90% across screen width
      });
    });

    // Host Settings update
    socket.on('host:settings', ({ roomId, settings }: { roomId: string; settings: Partial<ActiveRoom['settings']> }) => {
      const normalizedRoomId = roomId.toUpperCase();
      const room = activeRooms.get(normalizedRoomId);
      if (!room || room.hostId !== socket.data.userId) return;

      room.settings = { ...room.settings, ...settings };
      io.to(normalizedRoomId).emit('room:settings-changed', room.settings);
    });

    // Video Source Change event
    socket.on('video:change-source', ({ roomId, videoUrl, videoTitle }: { roomId: string; videoUrl: string; videoTitle: string }) => {
      const normalizedRoomId = roomId.toUpperCase();
      const room = activeRooms.get(normalizedRoomId);
      if (room) {
        room.videoUrl = videoUrl;
        room.videoTitle = videoTitle;
      }
      io.to(normalizedRoomId).emit('video:source-changed', {
        videoUrl,
        videoTitle,
        updatedAt: Date.now(),
      });
    });

    // Host Kick user
    socket.on('host:kick', ({ roomId, targetUserId }: { roomId: string; targetUserId: string }) => {
      const normalizedRoomId = roomId.toUpperCase();
      const room = activeRooms.get(normalizedRoomId);
      if (!room || room.hostId !== socket.data.userId) return;

      const targetParticipant = room.participants.get(targetUserId);
      if (targetParticipant) {
        const targetSocket = io.sockets.sockets.get(targetParticipant.socketId);
        if (targetSocket) {
          targetSocket.emit('room:kicked', 'You were removed from the room by the host.');
          targetSocket.leave(normalizedRoomId);
        }
        room.participants.delete(targetUserId);
        io.to(normalizedRoomId).emit('presence:update', Array.from(room.participants.values()));
      }
    });

    // Host End room
    socket.on('host:end-room', ({ roomId }: { roomId: string }) => {
      const normalizedRoomId = roomId.toUpperCase();
      const room = activeRooms.get(normalizedRoomId);
      if (!room || room.hostId !== socket.data.userId) return;

      io.to(normalizedRoomId).emit('room:ended', 'The host has ended this watch session.');
      activeRooms.delete(normalizedRoomId);
    });

    // Socket Leave room manually
    socket.on('leave-room', ({ roomId }: { roomId: string }) => {
      handleUserDisconnect(io, socket, roomId.toUpperCase());
    });

    // Disconnect event
    socket.on('disconnect', () => {
      const roomId = socket.data.roomId;
      if (roomId) {
        handleUserDisconnect(io, socket, roomId);
      }
    });
  });
}

function handleUserDisconnect(io: Server, socket: Socket, roomId: string) {
  const room = activeRooms.get(roomId);
  if (!room) return;

  const userId = socket.data.userId;
  if (userId) {
    const participant = room.participants.get(userId);
    if (participant) {
      room.participants.delete(userId);
      socket.leave(roomId);

      io.to(roomId).emit('presence:update', Array.from(room.participants.values()));
      io.to(roomId).emit('chat:system-message', {
        messageId: `sys_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        message: `${participant.displayName} left the watch room`,
        createdAt: Date.now(),
      });

      // If room is empty, clear from memory after 1 minute
      if (room.participants.size === 0) {
        setTimeout(() => {
          const currentRoom = activeRooms.get(roomId);
          if (currentRoom && currentRoom.participants.size === 0) {
            activeRooms.delete(roomId);
          }
        }, 60000);
      }
    }
  }
}
