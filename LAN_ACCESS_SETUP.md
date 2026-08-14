# 🌐 WatchTogether - LAN Access Setup Guide

## ✅ Changes Made

### 1. **vite.config.ts** (Updated)
- Set `host: '0.0.0.0'` to listen on all network interfaces
- Set `port: 3001` explicitly
- Configured HMR (Hot Module Replacement) to work with both localhost and LAN IP
- HMR now uses `HMR_HOST` environment variable if provided, defaults to localhost

### 2. **Socket.IO Configuration** (Already Optimal)
- Client uses `window.location.origin` - automatically works on any host:port
- Transports: WebSocket + polling fallback
- Works seamlessly when accessed via PC or LAN IP

### 3. **Express Server** (Already Optimal)
- Already listening on `0.0.0.0:3001` (all network interfaces)
- CORS enabled with `origin: '*'`

---

## 🚀 Quick Start

### On Your PC:

#### 1. Start the dev server:
```bash
npm run dev
```

You should see:
```
🎬 WatchTogether Server running on http://0.0.0.0:3001
```

This means the server is listening on **all network interfaces**.

#### 2. On your PC browser, open:
```
http://localhost:3001
```

#### 3. Find your PC's LAN IP:
Run this PowerShell script:
```bash
.\GET_LAN_IP.ps1
```

Example output:
```
Adapter: Wi-Fi
IP Address: 192.168.1.5
→ Use this URL on your phone: http://192.168.1.5:3001
```

---

## 📱 On Your Mobile Phone

### Same Wi-Fi Network Required
✅ Ensure your mobile device is on the **same Wi-Fi network** as your PC.

### Open the App
1. On your mobile Chrome (Android) or Safari (iPhone)
2. Enter the URL: `http://192.168.1.5:3001`
   - Replace `192.168.1.5` with your actual PC LAN IP from step above
3. Press Enter

**Expected Result:**
- App loads normally
- All buttons work
- Real-time video sync works (watch party features)
- Chat and reactions work
- Socket.IO connects automatically

---

## 🔧 Firebase Authorization

### If You Encounter Firebase Auth Errors:

Firebase auth redirects back to the app URL. If you see auth errors on mobile, you need to add the LAN IP to Firebase Authorized Domains:

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: **hypnagogic-airline-rwjkk**
3. Go to **Authentication** → **Settings** → **Authorized Domains**
4. Click **Add Domain**
5. Add: `192.168.1.5:3001` (replace with your actual IP)
6. Save

This allows Firebase to redirect back to your LAN IP after login.

**Note:** You may need to add multiple IPs if you test from different networks (e.g., home Wi-Fi vs office Wi-Fi).

---

## 🔥 Windows Firewall Configuration

### If Port 3001 is Blocked:

1. Open **Windows Defender Firewall** → **Allow an app through firewall**
2. Click **Allow another app...**
3. Browse and select `node.exe` (used by npm/tsx)
4. Add port `3001` 
5. Check both **Private** and **Public** (or just **Private** if only local testing)
6. Click **Add** → **OK**

Alternatively, from PowerShell (as Admin):
```powershell
New-NetFirewallRule -DisplayName "Allow Node Port 3001" -Direction Inbound -Action Allow -Protocol TCP -LocalPort 3001
```

To verify port is accessible:
```powershell
Test-NetConnection -ComputerName 192.168.1.5 -Port 3001
```

Should show: `TcpTestSucceeded : True`

---

## 📋 Testing Checklist

### PC (localhost:3001)
- [ ] App loads
- [ ] Can sign in
- [ ] Can create a room
- [ ] Can join a room
- [ ] Video plays
- [ ] Chat works
- [ ] Reactions work (😊 emoji)
- [ ] Real-time sync works (play/pause/seek)

### Mobile (192.168.X.X:3001)
- [ ] App loads in Chrome/Safari
- [ ] Layout is responsive (no overlapping text)
- [ ] Can sign in with same account
- [ ] Can see room created on PC
- [ ] Can join the same room
- [ ] Video syncs with PC
- [ ] Chat messages appear on PC and mobile
- [ ] Reactions appear on both devices

---

## 🌐 How It Works

1. **PC starts Express server** on `0.0.0.0:3001`
   - Listens on all network interfaces
   
2. **PC opens browser** to `localhost:3001`
   - Routes to `127.0.0.1:3001` (loopback)
   - Socket.IO connects to `ws://localhost:3001`

3. **Mobile joins same Wi-Fi**
   - Reaches PC at `192.168.1.5:3001` (LAN IP)
   - Socket.IO connects to `ws://192.168.1.5:3001`
   
4. **Both devices sync real-time**
   - Video state synced via Socket.IO
   - Chat and reactions live
   - No hard-coded localhost in client code ✅

---

## 🐛 Troubleshooting

### "This site can't be reached" on mobile

1. **Check Wi-Fi:** Ensure phone is on same network as PC
2. **Check Firewall:** Run the Windows Firewall command above
3. **Check IP:** Verify you're using the correct IP from `GET_LAN_IP.ps1`
4. **Check Server:** Ensure `npm run dev` is still running
5. **Check Port:** Test with `Test-NetConnection -ComputerName 192.168.X.X -Port 3001`

### "Localhost refused to connect" on mobile

This is normal if you're entering `localhost:3001` on mobile. Localhost means "this device" to the phone. Always use the PC's **LAN IP address** instead.

### Socket.IO not connecting on mobile

1. Check browser console (F12 Developer Tools on mobile)
2. Look for `⚡ Socket connected` message
3. If WebSocket fails, Socket.IO falls back to polling (still works but slower)
4. Check Firebase CORS settings if using Firebase features

### Firebase auth redirects to wrong URL

Add your LAN IP to Firebase Authorized Domains (see Firebase section above).

---

## 📝 Environment Variables

You can customize HMR host if needed:

```bash
# Use specific IP for HMR (for mobile hot reload)
$env:HMR_HOST="192.168.1.5"; npm run dev

# Or on Linux/Mac:
export HMR_HOST="192.168.1.5" && npm run dev
```

Most of the time you don't need this—the default is fine.

---

## ✨ That's It!

Your WatchTogether app is now accessible from both:
- ✅ PC: `http://localhost:3001`
- ✅ Mobile: `http://192.168.X.X:3001`

Both devices on the same Wi-Fi can watch videos together in real-time! 🎥🍿
