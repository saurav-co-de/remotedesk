# RemoteDesk

A full-featured remote desktop application built with WebRTC, React, and Node.js — similar to AnyDesk/TeamViewer.

---

## 🏗 Architecture Overview

```
remotedesk/
├── frontend/          # React + Vite (UI, WebRTC client)
├── backend/           # Node.js + Express + Socket.io (signaling, auth, API)
└── turn-server/       # Coturn TURN/STUN server config
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Redis (for session/device state)
- PostgreSQL (for persistent data)
- Docker (optional, recommended)

### 1. Clone & Install

```bash
git clone https://github.com/yourorg/remotedesk
cd remotedesk

# Install backend deps
cd backend && npm install

# Install frontend deps
cd ../frontend && npm install
```

### 2. Configure Environment

```bash
# Backend
cp backend/.env.example backend/.env

# Frontend
cp frontend/.env.example frontend/.env
```

Edit both `.env` files with your settings.

### 3. Run with Docker (Recommended)

```bash
docker-compose up --build
```

### 4. Run Manually

```bash
# Terminal 1 – Backend
cd backend && npm run dev

# Terminal 2 – Frontend
cd frontend && npm run dev
```

Frontend: http://localhost:5173  
Backend API: http://localhost:3001  
Socket.io: http://localhost:3001

---

## 🔧 Tech Stack

### Frontend
| Layer | Technology |
|-------|-----------|
| Framework | React 18 + Vite |
| State | Zustand |
| Routing | React Router v6 |
| Styling | Tailwind CSS |
| WebRTC | Native browser API |
| Sockets | Socket.io-client |
| Encryption | Web Crypto API (AES-256-GCM) |
| Animations | Framer Motion |

### Backend
| Layer | Technology |
|-------|-----------|
| Runtime | Node.js 18 |
| Framework | Express.js |
| Realtime | Socket.io |
| Database | PostgreSQL + Prisma ORM |
| Cache | Redis |
| Auth | JWT + bcrypt |
| File Storage | Local / S3-compatible |

### Infrastructure
| Component | Technology |
|-----------|-----------|
| STUN | Google STUN / Self-hosted |
| TURN | Coturn |
| Reverse Proxy | Nginx |
| Containers | Docker + Docker Compose |

---

## 📡 How It Works

### Connection Flow
```
Host Device                 Signaling Server              Remote User
    |                              |                           |
    |-- Register Device ID ------->|                           |
    |<- Receive Device ID + Pass --|                           |
    |                              |<-- Connect(deviceId) -----|
    |<- Incoming Request ----------|                           |
    |-- Accept/Deny -------------->|                           |
    |                              |-- WebRTC Offer ---------->|
    |<---------------------- WebRTC Answer --------------------|
    |<====== Direct P2P WebRTC Connection (via STUN/TURN) ====>|
    |<====== Screen Stream + Input Events (encrypted) ========>|
```

### WebRTC Data Channels
- `video-stream` — Screen video (H.264, adaptive bitrate)
- `input-control` — Mouse/keyboard events (encrypted)
- `chat` — Text messages + file metadata
- `file-transfer` — Binary file chunks (max 2GB)
- `clipboard` — Clipboard sync (text + images)

---

## 🔐 Security

- **Transport**: TLS 1.3 for all signaling traffic
- **Session**: AES-256-GCM encryption on all data channels
- **Authentication**: Device password + optional TOTP 2FA
- **Access Control**: Explicit permission popup on host device
- **Session Timeout**: Configurable idle timeout (default 10 min)
- **Rate Limiting**: Connection attempts throttled per IP

---

## 📁 Feature Modules

### Phase 1 (MVP) ✅
- [x] Device ID generation
- [x] Remote connection establishment
- [x] Screen streaming (WebRTC)
- [x] Mouse + keyboard control
- [x] Permission popup / access approval
- [x] Basic chat

### Phase 2
- [ ] File transfer (drag & drop, up to 2GB)
- [ ] Clipboard sync (text + images)
- [ ] Chat file attachments
- [ ] Session history

### Phase 3
- [ ] Session recording (MP4)
- [ ] Mobile web support
- [ ] 2FA authentication
- [ ] Multi-monitor support
- [ ] Enterprise dashboard

---

## 🗂 Project Structure

```
frontend/src/
├── components/
│   ├── Auth/            # Login, device ID display
│   ├── Session/         # Screen viewer, toolbar, controls
│   ├── Chat/            # Chat panel
│   ├── FileTransfer/    # File upload/download UI
│   └── Layout/          # App shell, navigation
├── pages/
│   ├── Home.jsx         # Connect / host screen
│   ├── Session.jsx      # Active remote session
│   └── Settings.jsx     # App settings
├── hooks/
│   ├── useWebRTC.js     # WebRTC connection logic
│   ├── useSocket.js     # Socket.io connection
│   ├── useDeviceId.js   # Device ID management
│   ├── useInputCapture.js # Mouse/keyboard capture
│   └── useRecorder.js   # Session recording
├── services/
│   ├── webrtc.js        # RTCPeerConnection manager
│   ├── socket.js        # Socket.io client setup
│   ├── fileTransfer.js  # Chunked file transfer
│   └── clipboard.js     # Clipboard sync
└── utils/
    ├── deviceId.js      # ID generation + storage
    ├── encryption.js    # AES-256-GCM helpers
    └── inputCapture.js  # Input event serialization

backend/src/
├── config/              # App config, env validation
├── routes/              # REST API routes
├── services/            # Business logic
├── socket/              # Socket.io event handlers
├── middleware/          # Auth, rate limiting, logging
└── utils/               # Helpers
```

---

## 🧪 Testing

```bash
# Backend unit tests
cd backend && npm test

# Frontend tests
cd frontend && npm test

# E2E tests (Playwright)
npm run test:e2e
```

---

## 📦 Deployment

See `docker-compose.yml` for full production setup including:
- Nginx reverse proxy with TLS
- PostgreSQL + Redis
- Coturn TURN server
- Backend API
- Frontend (served as static)

---

## 📜 License
MIT
