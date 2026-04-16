# 🪟 Panduan Setup Loudfy di Windows

Panduan lengkap untuk menjalankan Loudfy di Windows (PowerShell / Command Prompt).

---

## ✅ Prasyarat

Install semua tools berikut terlebih dahulu:

| Tool | Versi | Download |
|---|---|---|
| **Node.js** | ≥ 18.x LTS | https://nodejs.org |
| **Git** | Latest | https://git-scm.com |
| **Docker Desktop** | Latest | https://www.docker.com/products/docker-desktop |
| **Android Studio** | Latest | https://developer.android.com/studio |
| **Java JDK** | 17 (LTS) | https://adoptium.net |

### Android Studio Setup (untuk build Android)
1. Buka Android Studio → SDK Manager
2. Install: **Android SDK Platform 34**, **Android SDK Build-Tools 34**
3. Tambahkan ke **Environment Variables**:

```powershell
# Di System Environment Variables:
ANDROID_HOME = C:\Users\%USERNAME%\AppData\Local\Android\Sdk
JAVA_HOME    = C:\Program Files\Eclipse Adoptium\jdk-17 (sesuaikan path)

# Tambah ke PATH:
%ANDROID_HOME%\tools
%ANDROID_HOME%\platform-tools
%JAVA_HOME%\bin
```

4. Verifikasi: buka PowerShell baru, jalankan:
```powershell
adb --version
java -version
```

---

## 🐳 Step 1: Jalankan Infrastruktur (Docker)

```powershell
# Di root folder c:\loudfy\
docker-compose up -d

# Cek semua container berjalan
docker-compose ps

# Tunggu MySQL siap (~30 detik), lalu cek log
docker-compose logs mysql
```

> ✅ Harus ada: `loudfy_mysql`, `loudfy_redis`, `loudfy_minio`

---

## 🖥️ Step 2: Setup Backend

```powershell
cd C:\loudfy\backend

# Install dependencies
npm install

# Copy environment file
copy .env.example .env

# Edit .env (gunakan Notepad atau VSCode)
notepad .env
```

**Edit nilai penting di `.env`:**
```
JWT_ACCESS_SECRET=ganti_dengan_random_string_panjang_ini
JWT_REFRESH_SECRET=ganti_dengan_string_berbeda_panjang
AES_SECRET_KEY=tepat_32_karakter_wajib_ini_xxx!!
XENDIT_SECRET_KEY=xnd_development_xxxxxxxxxxxx
```

```powershell
# Buat folder logs (Windows tidak ada mkdir -p)
mkdir logs

# Jalankan migrasi database
npm run migrate

# Jalankan backend server
npm run dev
```

✅ Server berjalan di: **http://localhost:5000**

---

## 📱 Step 3: Setup Mobile App

```powershell
cd C:\loudfy\mobile

# Install dependencies
npm install

# Jika ada error peer deps, gunakan:
npm install --legacy-peer-deps
```

### Konfigurasi API URL

Edit file `src\api\client.js`, baris `BASE_URL`:

```javascript
// Untuk Android Emulator (emulator di PC yang sama)
const BASE_URL = 'http://10.0.2.2:5000';

// Untuk HP fisik via USB/WiFi (cari IP PC kamu: ipconfig)
const BASE_URL = 'http://192.168.1.XXX:5000';

// Untuk iOS Simulator
const BASE_URL = 'http://localhost:5000';
```

> 💡 Cari IP PC kamu: buka PowerShell → ketik `ipconfig` → cari **IPv4 Address**

---

## 🤖 Step 4: Jalankan di Android

### Opsi A: Android Emulator (Virtual Device)
```powershell
# Buat AVD dulu di Android Studio → Device Manager → Create Virtual Device
# Pilih: Pixel 7, API 34

# Setelah emulator berjalan:
cd C:\loudfy\mobile
npx expo run:android
```

### Opsi B: HP Fisik (Rekomendasi)
```powershell
# 1. Aktifkan Developer Mode di HP:
#    Settings → About Phone → ketuk Build Number 7x
#    Settings → Developer Options → USB Debugging → ON

# 2. Sambungkan HP via USB, verifikasi
adb devices
# Harus muncul: "XXXXXX device"

# 3. Jalankan app
cd C:\loudfy\mobile
npx expo run:android

# Atau pakai tunnel (jika berbeda jaringan)
npx expo start --tunnel
```

### Opsi C: Expo Go (Quick Test — TIDAK support background audio)
```powershell
npx expo start
# Scan QR code dengan app Expo Go di HP
```

> ⚠️ Fitur background audio, offline download, dan biometric HANYA bekerja di mode `expo run:android` (bare workflow), BUKAN di Expo Go.

---

## 🐛 Solusi Error Umum di Windows

### Error: `ENOENT: no such file or directory, open 'logs/...'`
```powershell
cd C:\loudfy\backend
mkdir logs
```

### Error: `SDK location not found`
```powershell
# Buat file local.properties di folder android
cd C:\loudfy\mobile
echo sdk.dir=C:\\Users\\%USERNAME%\\AppData\\Local\\Android\\Sdk > android\local.properties
```

### Error: `'react-native' is not recognized`
```powershell
npm install -g react-native-cli
# Atau gunakan npx:
npx react-native --version
```

### Error: Gradle build failed (Java version)
```powershell
java -version
# Harus Java 17. Jika bukan, set JAVA_HOME ke JDK 17
```

### Error: `Metro bundler port 8081 already in use`
```powershell
# Kill proses di port 8081
netstat -ano | findstr :8081
taskkill /PID <PID_NUMBER> /F
```

### Error: `EPERM: operation not permitted` saat npm install
```powershell
# Jalankan PowerShell sebagai Administrator
# Atau:
npm install --no-optional
```

### Error: `Unable to load script from assets`
```powershell
# Clear Metro cache
npx expo start --clear
```

### Error: adb device offline
```powershell
adb kill-server
adb start-server
adb devices
```

---

## 🔧 MinIO Console (Object Storage)

Buka browser ke: **http://localhost:9001**
- Username: `loudfy_minio`
- Password: `loudfy_minio_secret`

Upload audio dan gambar ke bucket `loudfy-audio` dan `loudfy-images`.

---

## 📋 Checklist Sebelum Testing

- [ ] Docker Desktop berjalan
- [ ] `docker-compose ps` → semua container UP
- [ ] Backend berjalan di `http://localhost:5000/health` → `{"status":"ok"}`
- [ ] API URL di `src/api/client.js` sesuai dengan IP/emulator
- [ ] Android emulator/HP terdeteksi oleh `adb devices`
- [ ] MinIO bucket `loudfy-audio` dan `loudfy-images` sudah dibuat

---

## 🚀 Build APK untuk Distribusi

```powershell
cd C:\loudfy\mobile

# Pastikan EAS CLI terinstall
npm install -g eas-cli

# Login ke Expo account
eas login

# Build APK (Android)
eas build --platform android --profile preview

# Build AAB untuk Play Store
eas build --platform android --profile production
```

> Atau build lokal (perlu Android Studio):
```powershell
cd C:\loudfy\mobile\android
./gradlew assembleRelease
# APK ada di: android\app\build\outputs\apk\release\app-release.apk
```
