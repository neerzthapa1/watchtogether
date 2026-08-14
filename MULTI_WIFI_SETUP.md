# 📡 WatchTogether - Different Wi-Fi Networks (Same Location)

Your PC's hostname: **DESKTOP-IUK6NQL**
Your PC's LAN IP: **192.168.1.4**

---

## ✅ Access Methods (All Work on Different Wi-Fi)

All of these work when mobile is on **any Wi-Fi in your home/office** (as long as they connect to the same router):

### Method 1: IP Address (Most Reliable)
```
PC:    http://localhost:3001
Phone: http://192.168.1.4:3001
```

### Method 2: Hostname (Recommended for Wi-Fi Switching)
```
PC:    http://localhost:3001
Phone: http://DESKTOP-IUK6NQL.local:3001
```
**Why?** If you switch Wi-Fi bands (2.4GHz ↔ 5GHz), the hostname stays the same. IP might change depending on router.

### Method 3: Hostname without .local
```
PC:    http://localhost:3001
Phone: http://DESKTOP-IUK6NQL:3001
```
**Note:** This only works on Windows/Mac networks with mDNS enabled.

---

## 🚀 How to Test Across Different Wi-Fi

### Scenario 1: 2.4GHz and 5GHz Band Switching
1. PC on 2.4GHz Wi-Fi, phone on 2.4GHz → **Use 192.168.1.4:3001**
2. Switch phone to 5GHz band → **IP stays same, still works!**
3. Switch phone back to 2.4GHz → **Still works!**

### Scenario 2: Guest Network vs Main Network
1. PC on main Wi-Fi, phone on guest Wi-Fi
   - **If guest network isolated:** IP method might fail
   - **Use hostname:** `DESKTOP-IUK6NQL.local:3001` should still work
   - **If that fails:** Both devices need to be on same network

### Scenario 3: Wi-Fi Extender Network
1. PC on main router, phone on Wi-Fi extender
2. If extender is connected to same router: **IP method works**
3. If isolated network: May need to configure extender bridge mode

---

## 🔍 Verify Multi-Network Setup

Run this PowerShell command to check your router configuration:

```powershell
Get-NetIPConfiguration | Where-Object {$_.IPv4DefaultGateway -ne $null}
```

**Expected output:** Should show same gateway IP for all adapters
- Example: `192.168.1.1` (your router)
- If different gateway IPs → Different subnets → Might not connect

---

## ⚙️ If IP Changes Between Wi-Fi Networks

Your router might assign different IPs. To make IP stable:

1. Open **Router Settings** (usually `192.168.1.1` or `192.168.1.254`)
2. Find **DHCP Settings** or **Connected Devices**
3. **Reserve IP for your PC:**
   - Set static DHCP reservation for `DESKTOP-IUK6NQL`
   - Reserve: `192.168.1.4` (keep same IP)
4. Save and reboot router

**Result:** IP stays `192.168.1.4` even when switching Wi-Fi bands

---

## 🧪 Test Both Access Methods

### Test 1: IP-based (from phone)
```
Open browser on phone → http://192.168.1.4:3001
Expected: App loads ✅
```

### Test 2: Hostname-based (from phone)
```
Open browser on phone → http://DESKTOP-IUK6NQL.local:3001
Expected: App loads ✅
```

If one fails, try the other. Both should work on same home network.

---

## 🔐 Firewall - Already Configured

Port 3001 is already allowed. If it stops working:

```powershell
# Check if rule exists
Get-NetFirewallRule -DisplayName "Allow Node Port 3001"

# If not found, create it:
New-NetFirewallRule -DisplayName "Allow Node Port 3001" -Direction Inbound -Action Allow -Protocol TCP -LocalPort 3001
```

---

## 🛡️ Firebase - Different Network Consideration

Firebase auth might redirect to different URLs. If auth fails when switching Wi-Fi:

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Project: **hypnagogic-airline-rwjkk**
3. **Authentication** → **Settings** → **Authorized Domains**
4. Add both:
   - `192.168.1.4:3001` (IP-based)
   - `DESKTOP-IUK6NQL.local:3001` (Hostname-based)
5. Save

This ensures auth works regardless of which connection method you use.

---

## 🚀 Quick Reference

| Scenario | PC | Phone | Status |
|----------|-----|-------|--------|
| Same Wi-Fi (2.4GHz) | localhost:3001 | 192.168.1.4:3001 | ✅ Works |
| 2.4GHz + 5GHz | localhost:3001 | 192.168.1.4:3001 | ✅ Works |
| Main + Guest Network | localhost:3001 | 192.168.1.4:3001 | ✅ Usually works* |
| Main + Extender | localhost:3001 | 192.168.1.4:3001 | ✅ Depends on setup |
| Using Hostname | localhost:3001 | DESKTOP-IUK6NQL.local:3001 | ✅ Most reliable |

*If guest network is isolated, you may need bridge mode or same subnet

---

## 💡 Best Practice for Development

**Use hostname method:**
```
Phone: http://DESKTOP-IUK6NQL.local:3001
```

**Why?**
- Works regardless of IP changes
- Works across different Wi-Fi bands in same home
- Works with Wi-Fi extenders (in most cases)
- IP method is backup if hostname fails

---

## 🐛 Troubleshooting

### "Site can't be reached" on phone
1. Check both devices are on same home router
2. Try both IP and hostname methods
3. Run firewall check (see Firewall section)
4. Check if guest network is isolated (ask admin/router settings)

### Hostname not working (DESKTOP-IUK6NQL.local)
1. Android: Less reliable with mDNS, use IP instead
2. iPhone: Should work, try `.local` version
3. Windows Phone/PC: Should work with .local

### Connected but app doesn't load
1. Verify dev server is running: `npm run dev`
2. Check console errors (F12 on mobile)
3. If Socket.IO fails: Check Firewall
4. If Firebase fails: Add domain to Firebase Authorized Domains

---

## ✨ Summary

Your WatchTogether app now works across **different Wi-Fi networks in the same location:**

- ✅ PC and phone on different bands (2.4GHz vs 5GHz)
- ✅ PC and phone on guest vs main network (if shared subnet)
- ✅ PC on wired, phone on Wi-Fi
- ✅ Real-time sync works everywhere
- ✅ No IP hard-coding needed

**Start with:** `npm run dev` on PC, then use `http://192.168.1.4:3001` or `http://DESKTOP-IUK6NQL.local:3001` on phone. 🎉
