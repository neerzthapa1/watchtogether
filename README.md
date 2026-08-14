# WatchTogether — Synchronized Group Video & Movie Web Application

WatchTogether is a full-stack, production-ready web application that enables users to upload movies or video files, create private watch rooms, share room invite links/codes with friends, and watch videos simultaneously with synchronized playback, drift correction, group chat, and real-time floating emoji reactions.

---

## 🌟 Key Features

- **Authentication**: Firebase Auth with email/password login, registration, and persistent user profiles with avatar selectors.
- **Real-Time Video Synchronization**: Socket.IO event broadcasting for play, pause, and seek actions.
- **Drift Correction**: Smart playback position reconciliation (<0.5s tolerance ignore, >0.5s auto-reseek).
- **Video Uploader & Storage**: Real file upload for MP4, WebM, MOV formats with real progress bars (`████████░░ 72%`), canvas thumbnail generation, and Firebase Storage persistence.
- **Video Library**: "My Videos" page to view, launch watch parties from, or delete uploaded media.
- **Instant Demo Movies**: Built-in open-source sample movies (Big Buck Bunny, Tears of Steel, Sintel) for immediate zero-upload testing.
- **Private Watch Rooms**: Generate unique 6-character room codes (e.g., `NW7K92`) with shareable links and optional password protection.
- **Group Chat**: Real-time room messaging with system notifications for user joins/leaves.
- **Live Reactions**: Animated floating video emoji reactions (❤️, 😂, 🔥, 😮, 👏).
- **Host Administration**: Toggle chat, toggle reactions, toggle "allow everyone to control playback", kick participants, or end watch party.
- **Network Resilience**: Auto-reconnection handling and browser autoplay restriction prompts.

---

## 🛠 Tech Stack

- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS, Motion, Lucide React
- **Backend**: Node.js, Express, Socket.IO, TypeScript, esbuild
- **Database & Auth**: Firebase Firestore, Firebase Authentication
- **Media Storage**: Firebase Storage
- **Deployment**: Docker Cloud Run (Port 3000 ingress)

---

## 📁 Folder Structure

```text
watchtogether/
├── client/ (src/)
│   ├── components/
│   │   ├── AuthModal.tsx
│   │   ├── CreateRoomModal.tsx
│   │   ├── JoinRoomModal.tsx
│   │   ├── Navbar.tsx
│   │   ├── ReactionOverlay.tsx
│   │   ├── RoomSettingsModal.tsx
│   │   └── VideoUploadModal.tsx
│   ├── context/
│   │   └── AuthContext.tsx
│   ├── data/
│   │   └── sampleVideos.ts
│   ├── pages/
│   │   ├── DashboardPage.tsx
│   │   ├── LandingPage.tsx
│   │   ├── MyVideosPage.tsx
│   │   └── WatchRoomPage.tsx
│   ├── services/
│   │   ├── firebase.ts
│   │   └── socket.ts
│   ├── types/
│   │   └── index.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── server/
│   └── socketHandler.ts
├── server.ts
├── firestore.rules
├── firebase-applet-config.json
├── .env.example
├── README.md
└── package.json
```

---

## ⚙️ Environment Variables

Copy `.env.example` or configure the following keys:

```env
VITE_FIREBASE_API_KEY=AIzaSyCBFvUnQYWIifrlHAe2jTrrqI5Ii7-ZhZ4
VITE_FIREBASE_AUTH_DOMAIN=hypnagogic-airline-rwjkk.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=hypnagogic-airline-rwjkk
VITE_FIREBASE_STORAGE_BUCKET=hypnagogic-airline-rwjkk.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=513459005167
VITE_FIREBASE_APP_ID=1:513459005167:web:d62be7955bf037e48cdd1a

VITE_MAX_UPLOAD_SIZE_MB=200
PORT=3000
```

---

## 🚀 Local Development Commands

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Start Dev Server (Express + Socket.IO + Vite)**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

3. **Production Build & Execution**:
   ```bash
   npm run build
   npm start
   ```

---

## 🧪 How to Test Two Users Watching Together

1. Open `http://localhost:3000` in standard browser window (User A).
2. Click **Sign In** -> Register as "Host User".
3. Click **[ + Create Room ]**, select "Big Buck Bunny" or upload a video, and click **Create Watch Party**.
4. Copy the generated 6-character room code (e.g. `NW7K92`) or room link.
5. Open an **Incognito Browser Window** or a second browser tab/device (User B).
6. Go to `http://localhost:3000` and click **Join Code** -> Enter `NW7K92`.
7. Register/login as "Guest User B".
8. User A (Host) presses **Play** or seeks the video timeline.
9. Observe User B's video playing and seeking in sync instantly!
10. Send chat messages and click emoji reactions (❤️, 😂) to see them animate live on both screens.
