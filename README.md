# 🎵 Loudfy — Spotify-Clone Music Streaming App

A full-featured music streaming application built with React Native + Expo SDK 51 and Node.js backend.

---

## 📁 Project Structure

```
c:\loudfy\
├── docker-compose.yml      # MySQL + Redis + MinIO
├── backend/                # Node.js + Express API
└── mobile/                 # React Native + Expo SDK 51
```

---

## 🚀 Quick Start

### 1. Start Infrastructure (Docker required)

```bash
# Copy and configure environment
cp backend/.env.example backend/.env

# Start MySQL, Redis, MinIO
docker-compose up -d

# Wait ~30 seconds for MySQL to initialize
```

### 2. Backend Setup

```bash
cd backend
npm install

# Copy env and configure
cp .env.example .env
# Edit .env with your values

# Run database migrations
npm run migrate

# Start dev server
npm run dev
# API available at http://localhost:5000
```

### 3. Mobile App Setup

```bash
cd mobile
npm install

# Configure API URL
# Edit src/api/client.js — change BASE_URL to your machine's IP
# For Android emulator: http://10.0.2.2:5000
# For physical device: http://YOUR_LOCAL_IP:5000

# Start Expo
npx expo start

# Run on Android emulator
npx expo run:android

# Run on iOS simulator (Mac only)
npx expo run:ios
```

---

## ⚙️ Environment Variables

Edit `backend/.env`:

| Variable              | Description                          | Example                        |
|-----------------------|--------------------------------------|--------------------------------|
| `MYSQL_DB`            | Database name                        | `loudfy`                       |
| `JWT_ACCESS_SECRET`   | JWT signing secret (access token)    | random 32-char string          |
| `JWT_REFRESH_SECRET`  | JWT signing secret (refresh token)   | different random 32-char string|
| `AES_SECRET_KEY`      | AES-256 key for encrypting bank accs | exactly 32 chars               |
| `XENDIT_SECRET_KEY`   | Xendit API key (sandbox for dev)     | `xnd_development_...`          |
| `S3_ENDPOINT`         | MinIO endpoint                       | `http://localhost:9000`        |
| `S3_ACCESS_KEY`       | MinIO access key                     | `loudfy_minio`                 |
| `S3_SECRET_KEY`       | MinIO secret key                     | `loudfy_minio_secret`          |

---

## 📱 App Features

### Core
- ✅ Stream music with HTTP Range support (seekable)
- ✅ Background audio (continues when app minimized)
- ✅ Lock screen / notification controls
- ✅ Offline downloads (Premium users)
- ✅ Auto-sync when back online

### Music Discovery  
- ✅ Home: Trending, New Releases, Recommended, Recently Played
- ✅ Search with real-time filtering (Songs/Albums/Artists/Playlists)
- ✅ Browse by genre

### Library
- ✅ Custom playlists (create, edit, delete)
- ✅ Liked songs
- ✅ Followed artists
- ✅ Downloaded songs manager

### Player
- ✅ Full-screen player with rotating animated cover art
- ✅ Dynamic gradient background from album color
- ✅ Seek bar, shuffle, repeat (one/all/off)
- ✅ Persistent MiniPlayer above tab bar
- ✅ Haptic feedback

### Payments
- ✅ Add bank accounts / e-wallets (BCA, BNI, BRI, Mandiri, OVO, GoPay, Dana)
- ✅ Transfer dana via Xendit Disbursement API
- ✅ PIN 6-digit + biometric confirmation
- ✅ Transaction history with status tracking
- ✅ Rate limiting (5 transfers/day for new accounts)

---

## 🗄️ Database Schema

Tables: `users`, `artists`, `albums`, `songs`, `playlists`, `playlist_songs`, `liked_songs`, `followed_artists`, `listening_history`, `downloads`, `payment_accounts`, `transactions`

Run migrations:
```bash
cd backend && npm run migrate
```

---

## 🔧 API Endpoints

| Method | Endpoint                  | Description                     |
|--------|---------------------------|---------------------------------|
| POST   | `/auth/register`          | Register new user               |
| POST   | `/auth/login`             | Login                           |
| POST   | `/auth/refresh`           | Refresh access token            |
| GET    | `/songs/:id/stream`       | Stream audio (HTTP Range)       |
| GET    | `/search?q=&type=`        | Search all content              |
| GET    | `/trending`               | Trending songs                  |
| GET    | `/new-releases`           | New album releases              |
| GET    | `/recommendations`        | Personalized recommendations    |
| POST   | `/playlists`              | Create playlist                 |
| POST   | `/payments/transfer`      | Transfer dana (PIN required)    |
| POST   | `/payments/webhook`       | Xendit status callback          |

---

## 🛠️ Tech Stack

| Layer     | Technology                                    |
|-----------|-----------------------------------------------|
| Mobile    | React Native + Expo SDK 51 (bare workflow)    |
| State     | Zustand                                       |
| Audio     | react-native-track-player + expo-av            |
| Offline   | expo-file-system + expo-sqlite                |
| Network   | @react-native-community/netinfo               |
| Biometric | expo-local-authentication                     |
| Backend   | Node.js + Express.js                          |
| ORM       | Sequelize + MySQL 8                           |
| Cache     | Redis (ioredis)                               |
| Storage   | MinIO (S3-compatible) / AWS S3                |
| Payment   | Xendit Disbursement API                       |
| Auth      | JWT (access 15m + refresh 7d) + Google OAuth  |
| Encryption| AES-256 (crypto-js) for bank account numbers  |

---

## 📝 Notes

- **MinIO Console**: http://localhost:9001 (user: `loudfy_minio`, pass: `loudfy_minio_secret`)
- **Audio streaming** uses HTTP Range requests — supports seek without downloading entire file
- **Background audio** requires bare workflow (not Expo Go)
- **Offline mode** auto-detects network, serves local files when offline, syncs queued actions when reconnected
- **Payment transfers** are rate-limited to 5/day for accounts < 30 days old

---

## 🔐 Security

- Passwords hashed with bcrypt (salt rounds: 12)
- Bank account numbers encrypted with AES-256 at rest
- JWT access tokens expire in 15 minutes
- Refresh tokens stored in Redis (invalidated on logout)
- Xendit webhook token verified on all callbacks
- All transfer activity logged (IP, device info, timestamp)
