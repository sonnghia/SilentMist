import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server as SocketIOServer } from 'socket.io';
import { SOCKET_EVENTS } from '../public/engine/constants.js';
import { RoomManager } from './roomManager.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const THREE_BUILD_DIR = path.join(ROOT_DIR, 'node_modules', 'three', 'build');

const PORT = Number(process.env.PORT) || 3000;

const app = express();
app.use(express.json());

// Serve Three.js ES module bundle and static client files (no-cache on app files so updates apply immediately)
app.use('/vendor/three', express.static(THREE_BUILD_DIR, { maxAge: '7d' }));
app.use(
  '/',
  express.static(PUBLIC_DIR, {
    setHeaders: (res) => {
      res.setHeader('Cache-Control', 'no-cache, must-revalidate');
    },
  })
);

const roomManager = new RoomManager();

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    game: 'Silent Mist',
    rooms: roomManager.getRoomCount(),
  });
});

// Fallback to index.html for root navigation
app.get('/', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

const httpServer = http.createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

function respond(ack, data) {
  if (typeof ack === 'function') {
    ack(data);
  }
}

function sendRoomSystemNotice(roomCode, text) {
  io.to(roomCode).emit(SOCKET_EVENTS.CHAT_MESSAGE, {
    id: `room-sys-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    senderId: 'system',
    senderName: 'Hệ Thống',
    characterId: null,
    text,
    isSystem: true,
    timestamp: Date.now(),
  });
}

io.on('connection', (socket) => {
  const safeHandle = (fn) => async (payload, ack) => {
    try {
      await fn(payload || {}, ack);
    } catch (err) {
      console.error('[Silent Mist Server] Lỗi xử lý sự kiện socket:', err);
      respond(ack, { ok: false, error: 'Đã xảy ra lỗi máy chủ không mong muốn. Vui lòng thử lại!' });
    }
  };

  // --- Lobby & Room Management ---
  socket.on(
    SOCKET_EVENTS.CREATE_ROOM,
    safeHandle((payload, ack) => {
      const prevRoom = roomManager.getRoomBySocket(socket.id);
      if (prevRoom) socket.leave(prevRoom.code);

      const res = roomManager.createRoom(socket.id, payload);
      if (res.ok) {
        socket.join(res.code);
        io.to(res.code).emit(SOCKET_EVENTS.ROOM_STATE, res.room);
      }
      respond(ack, res);
    })
  );

  socket.on(
    SOCKET_EVENTS.JOIN_ROOM,
    safeHandle((payload, ack) => {
      const prevRoom = roomManager.getRoomBySocket(socket.id);
      if (prevRoom) socket.leave(prevRoom.code);

      const res = roomManager.joinRoom(socket.id, payload);
      if (res.ok) {
        socket.join(res.code);
        io.to(res.code).emit(SOCKET_EVENTS.ROOM_STATE, res.room);
        if (res.member) {
          sendRoomSystemNotice(res.code, `👤 ${res.member.name} đã tham gia phòng.`);
        }
      }
      respond(ack, res);
    })
  );

  socket.on(
    SOCKET_EVENTS.LEAVE_ROOM,
    safeHandle((_payload, ack) => {
      const res = roomManager.leaveRoom(socket.id);
      if (res.code) socket.leave(res.code);

      if (res.ok && !res.deleted && res.room) {
        io.to(res.code).emit(SOCKET_EVENTS.ROOM_STATE, res.room.getPublicState());
        if (res.room.phase === 'shop') {
          io.to(res.code).emit(SOCKET_EVENTS.SHOP_STATE, res.room.getShopState());
        }
        if (res.leftMember) {
          sendRoomSystemNotice(res.code, `👋 ${res.leftMember.name} đã rời khỏi phòng.`);
        }
        if (res.newHost) {
          sendRoomSystemNotice(res.code, `👑 ${res.newHost.name} đã trở thành chủ phòng mới.`);
        }
      }
      respond(ack, { ok: true });
    })
  );

  socket.on(
    SOCKET_EVENTS.SELECT_CHARACTER,
    safeHandle((payload, ack) => {
      const charId = typeof payload === 'string' ? payload : payload.characterId;
      const res = roomManager.selectCharacter(socket.id, charId);
      if (res.ok && res.room) {
        io.to(res.room.code).emit(SOCKET_EVENTS.ROOM_STATE, res.room);
      }
      respond(ack, res);
    })
  );

  socket.on(
    SOCKET_EVENTS.SET_START_LEVEL,
    safeHandle((payload, ack) => {
      const lvl = typeof payload === 'number' ? payload : payload.level;
      const res = roomManager.setStartLevel(socket.id, lvl);
      if (res.ok && res.room) {
        io.to(res.room.code).emit(SOCKET_EVENTS.ROOM_STATE, res.room);
      }
      respond(ack, res);
    })
  );

  socket.on(
    SOCKET_EVENTS.APPLY_SAVE_CODE,
    safeHandle(async (payload, ack) => {
      const input = typeof payload === 'string' ? { code: payload } : payload;
      const res = await roomManager.applySaveCode(socket.id, input);
      if (res.ok && res.room) {
        io.to(res.room.code).emit(SOCKET_EVENTS.ROOM_STATE, res.room);
      }
      respond(ack, res);
    })
  );

  socket.on(
    SOCKET_EVENTS.START_GAME,
    safeHandle((_payload, ack) => {
      const res = roomManager.startGame(socket.id, io);
      if (res.ok && res.room) {
        io.to(res.room.code).emit(SOCKET_EVENTS.ROOM_STATE, res.room);
      }
      respond(ack, res);
    })
  );

  socket.on(
    SOCKET_EVENTS.INTRO_SKIP,
    safeHandle((_payload, ack) => {
      const room = roomManager.getRoomBySocket(socket.id);
      if (!room?.session) return respond(ack, { ok: false, error: 'Chưa có màn chơi đang hoạt động.' });
      respond(ack, room.session.handleIntroSkip(socket.id));
    })
  );

  socket.on(
    SOCKET_EVENTS.RETRY_LEVEL,
    safeHandle((_payload, ack) => {
      const res = roomManager.retryLevel(socket.id, io);
      if (res.ok && res.room) {
        io.to(res.room.code).emit(SOCKET_EVENTS.ROOM_STATE, res.room);
      }
      respond(ack, res);
    })
  );

  socket.on(
    SOCKET_EVENTS.NEXT_LEVEL,
    safeHandle((_payload, ack) => {
      const res = roomManager.nextLevel(socket.id, io);
      if (res.ok && res.room) {
        io.to(res.room.code).emit(SOCKET_EVENTS.ROOM_STATE, res.room);
      }
      respond(ack, res);
    })
  );

  // --- Real-time Gameplay Sync & Interactions ---
  socket.on(SOCKET_EVENTS.PLAYER_UPDATE, (payload) => {
    const room = roomManager.getRoomBySocket(socket.id);
    if (room?.session) {
      room.session.handlePlayerUpdate(socket.id, payload);
    }
  });

  socket.on(
    SOCKET_EVENTS.DOOR_TOGGLE,
    safeHandle((payload, ack) => {
      const room = roomManager.getRoomBySocket(socket.id);
      if (!room?.session) return respond(ack, { ok: false, error: 'Chưa có màn chơi đang hoạt động.' });
      respond(ack, room.session.handleDoorToggle(socket.id, payload));
    })
  );

  socket.on(
    SOCKET_EVENTS.LOCKER_TOGGLE,
    safeHandle((payload, ack) => {
      const room = roomManager.getRoomBySocket(socket.id);
      if (!room?.session) return respond(ack, { ok: false, error: 'Chưa có màn chơi đang hoạt động.' });
      respond(ack, room.session.handleLockerToggle(socket.id, payload));
    })
  );

  socket.on(
    SOCKET_EVENTS.PICKUP_ITEM,
    safeHandle((payload, ack) => {
      const room = roomManager.getRoomBySocket(socket.id);
      if (!room?.session) return respond(ack, { ok: false, error: 'Chưa có màn chơi đang hoạt động.' });
      respond(ack, room.session.handlePickupItem(socket.id, payload));
    })
  );

  socket.on(
    SOCKET_EVENTS.PUZZLE_ACTION,
    safeHandle((payload, ack) => {
      const room = roomManager.getRoomBySocket(socket.id);
      if (!room?.session) return respond(ack, { ok: false, error: 'Chưa có màn chơi đang hoạt động.' });
      respond(ack, room.session.handlePuzzleAction(socket.id, payload));
    })
  );

  socket.on(
    SOCKET_EVENTS.EXIT_REACH,
    safeHandle((_payload, ack) => {
      const room = roomManager.getRoomBySocket(socket.id);
      if (!room?.session) return respond(ack, { ok: false, error: 'Chưa có màn chơi đang hoạt động.' });
      respond(ack, room.session.handleExitReach(socket.id));
    })
  );

  socket.on(SOCKET_EVENTS.NOISE_EVENT, (payload) => {
    const room = roomManager.getRoomBySocket(socket.id);
    if (room?.session) {
      room.session.handleNoiseEvent(socket.id, payload);
    }
  });

  socket.on(SOCKET_EVENTS.FLASHLIGHT_HIT_MONSTER, (payload) => {
    const room = roomManager.getRoomBySocket(socket.id);
    if (room?.session) {
      room.session.handleFlashlightHitMonster(socket.id, payload);
    }
  });

  socket.on(SOCKET_EVENTS.SNATCHER_SPOTTED, (payload) => {
    const room = roomManager.getRoomBySocket(socket.id);
    if (room?.session) {
      room.session.handleSnatcherSpotted(socket.id, payload);
    }
  });

  socket.on(SOCKET_EVENTS.REVIVE_PROGRESS, (payload) => {
    const room = roomManager.getRoomBySocket(socket.id);
    if (room?.session) {
      room.session.handleReviveProgress(socket.id, payload);
    }
  });

  socket.on(
    SOCKET_EVENTS.USE_CONSUMABLE,
    safeHandle((payload, ack) => {
      const room = roomManager.getRoomBySocket(socket.id);
      if (!room?.session) return respond(ack, { ok: false, error: 'Chưa có màn chơi đang hoạt động.' });
      respond(ack, room.session.handleUseConsumable(socket.id, payload));
    })
  );

  // --- Intermission Shop ---
  socket.on(
    SOCKET_EVENTS.SHOP_BUY,
    safeHandle((payload, ack) => {
      const room = roomManager.getRoomBySocket(socket.id);
      if (!room?.session) return respond(ack, { ok: false, error: 'Cửa hàng hiện không khả dụng.' });
      respond(ack, room.session.handleShopBuy(socket.id, payload));
    })
  );

  socket.on(
    SOCKET_EVENTS.SHOP_READY,
    safeHandle((payload, ack) => {
      const room = roomManager.getRoomBySocket(socket.id);
      if (!room?.session) return respond(ack, { ok: false, error: 'Cửa hàng hiện không khả dụng.' });
      respond(ack, room.session.handleShopReady(socket.id, payload));
    })
  );

  // --- Chat & 3D Pings ---
  socket.on(SOCKET_EVENTS.CHAT_SEND, (payload) => {
    const room = roomManager.getRoomBySocket(socket.id);
    if (!room) return;
    if (room.session) {
      room.session.handleChat(socket.id, payload);
      return;
    }
    const member = room.members.get(socket.id);
    const text = String(payload?.text || '').replace(/\s+/g, ' ').trim().slice(0, 240);
    if (!member || !text) return;
    io.to(room.code).emit(SOCKET_EVENTS.CHAT_MESSAGE, {
      id: `lobby-msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      senderId: member.id,
      senderName: member.name,
      characterId: member.characterId,
      text,
      isSystem: false,
      timestamp: Date.now(),
    });
  });

  socket.on(SOCKET_EVENTS.PING_SEND, (payload) => {
    const room = roomManager.getRoomBySocket(socket.id);
    if (room?.session) {
      room.session.handlePing(socket.id, payload);
    }
  });

  // --- Disconnect Cleanup ---
  socket.on('disconnect', () => {
    const res = roomManager.leaveRoom(socket.id);
    if (res.ok && !res.deleted && res.room) {
      io.to(res.code).emit(SOCKET_EVENTS.ROOM_STATE, res.room.getPublicState());
      if (res.room.phase === 'shop') {
        io.to(res.code).emit(SOCKET_EVENTS.SHOP_STATE, res.room.getShopState());
      }
      if (res.leftMember) {
        sendRoomSystemNotice(res.code, `⚠️ ${res.leftMember.name} đã mất kết nối khỏi phòng.`);
      }
      if (res.newHost) {
        sendRoomSystemNotice(res.code, `👑 ${res.newHost.name} đã trở thành chủ phòng mới.`);
      }
    }
  });
});

function gracefulShutdown() {
  roomManager.shutdownAll();
  httpServer.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`[Silent Mist] Máy chủ đang chạy tại http://localhost:${PORT}`);
});
