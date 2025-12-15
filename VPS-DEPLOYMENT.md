# 🚀 Gamba Claimer - VPS Deployment Guide

## Quick Start

### 1. Upload ke VPS

```bash
# Di komputer lokal, upload folder ke VPS
scp -r GambaClaimer user@your-vps-ip:/home/user/

# Atau clone dari GitHub
ssh user@your-vps-ip
git clone https://github.com/scanktpyangada1-max/gamba-server.git
cd gamba-server
```

### 2. Run Deployment Script

```bash
# Make script executable
chmod +x deploy-vps.sh

# Run deployment
./deploy-vps.sh
```

Script akan otomatis:
- ✅ Install Node.js (jika belum ada)
- ✅ Install PM2 process manager
- ✅ Install dependencies
- ✅ Setup environment variables
- ✅ Start server dengan PM2
- ✅ Setup auto-restart on reboot

### 3. Edit Environment Variables

```bash
nano .env
```

Isi `DISCORD_TOKEN` dengan token dari file `token.txt`:

```env
DISCORD_TOKEN=paste_token_anda_disini
```

Save: `Ctrl+O`, Exit: `Ctrl+X`

### 4. Restart Server

```bash
pm2 restart gamba-server
```

## 📊 Management Commands

```bash
# View logs
pm2 logs gamba-server

# Monitor real-time
pm2 monit

# Restart server
pm2 restart gamba-server

# Stop server
pm2 stop gamba-server

# Server status
pm2 status
```

## 🔌 Get WebSocket URL

```bash
# Get public IP
curl ifconfig.me
```

WebSocket URL: `ws://YOUR_VPS_IP:8080`

## 🔧 Update Extension

Edit `background.js` di Chrome Extension:

```javascript
const WS_URL = 'ws://YOUR_VPS_IP:8080'; // Ganti dengan IP VPS Anda
```

## 🔥 Firewall Configuration

Pastikan port 8080 terbuka:

```bash
# UFW (Ubuntu)
sudo ufw allow 8080/tcp

# Firewalld (CentOS/RHEL)
sudo firewall-cmd --permanent --add-port=8080/tcp
sudo firewall-cmd --reload
```

## 🔒 Optional: Setup SSL dengan Nginx

Jika punya domain, bisa setup SSL:

```bash
# Install Nginx
sudo apt install nginx certbot python3-certbot-nginx -y

# Setup reverse proxy
sudo nano /etc/nginx/sites-available/gamba
```

Nginx config:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/gamba /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx

# Get SSL certificate
sudo certbot --nginx -d your-domain.com
```

WebSocket URL dengan SSL: `wss://your-domain.com`

## 🐛 Troubleshooting

### Server tidak start

```bash
# Check logs
pm2 logs gamba-server --lines 100

# Check if port already in use
sudo lsof -i :8080
```

### Extension tidak connect

1. Check firewall: `sudo ufw status`
2. Check server running: `pm2 status`
3. Test WebSocket: `curl http://YOUR_VPS_IP:8080`

### Discord tidak connect

1. Verify token di `.env`
2. Check logs: `pm2 logs gamba-server | grep Discord`

## 📝 Manual Deployment (Tanpa Script)

Jika prefer manual:

```bash
# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2
sudo npm install -g pm2

# Install dependencies
npm install

# Setup environment
cp .env.example .env
nano .env  # Edit DISCORD_TOKEN

# Start server
pm2 start combined_listener.js --name gamba-server
pm2 save
pm2 startup
```

---

**Happy Claiming! 🎰**
