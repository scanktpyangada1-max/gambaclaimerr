# 🚀 Quick Start - Deploy Gamba Claimer ke VPS

## Metode 1: Upload Manual (Paling Mudah)

### Step 1: Edit upload script
Buka `upload-to-vps.ps1`, edit baris 4-6:
```powershell
$VPS_USER = "root"              # Username VPS Anda
$VPS_IP = "123.456.789.0"       # IP VPS Anda  
$VPS_PATH = "/root/gamba-claimer"
```

### Step 2: Upload ke VPS
```powershell
cd "C:\Users\ASUS\Downloads\PROJECT UYUL\GambaClaimer"
.\upload-to-vps.ps1
```

### Step 3: SSH ke VPS dan deploy
```bash
ssh root@YOUR_VPS_IP
cd /root/gamba-claimer
./deploy-vps.sh
```

### Step 4: Edit Discord Token
```bash
nano .env
# Isi DISCORD_TOKEN, save (Ctrl+O), exit (Ctrl+X)
pm2 restart gamba-server
```

### Step 5: Get WebSocket URL
```bash
curl ifconfig.me
# Output: 123.456.789.0
```

WebSocket URL: `ws://123.456.789.0:8080`

---

## Metode 2: Git Clone (Jika sudah push ke GitHub)

```bash
# Di VPS
git clone https://github.com/scanktpyangada1-max/gamba-server.git
cd gamba-server
chmod +x deploy-vps.sh
./deploy-vps.sh
nano .env  # Edit DISCORD_TOKEN
pm2 restart gamba-server
```

---

## Update Extension

Edit `background.js` line 2:
```javascript
const WS_URL = 'ws://YOUR_VPS_IP:8080';
```

Reload extension di Chrome!

---

## Management Commands

```bash
pm2 logs gamba-server    # View logs
pm2 restart gamba-server # Restart
pm2 stop gamba-server    # Stop
pm2 status               # Status
```

---

**Lihat `VPS-DEPLOYMENT.md` untuk guide lengkap!**
