#!/bin/bash

# Gamba Claimer VPS Deployment Script
# Run this script on your VPS to setup and start the server

echo "=================================="
echo "🚀 Gamba Claimer VPS Setup"
echo "=================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "📦 Installing Node.js..."
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt-get install -y nodejs
else
    echo "✅ Node.js already installed: $(node -v)"
fi

# Check if PM2 is installed
if ! command -v pm2 &> /dev/null; then
    echo "📦 Installing PM2..."
    sudo npm install -g pm2
else
    echo "✅ PM2 already installed"
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Setup environment
if [ ! -f .env ]; then
    echo "⚙️  Creating .env file..."
    cp .env.example .env
    echo ""
    echo "⚠️  IMPORTANT: Edit .env file and add your DISCORD_TOKEN"
    echo "Run: nano .env"
    echo ""
    read -p "Press Enter after you've edited .env file..."
fi

# Stop existing process if running
echo "🛑 Stopping existing process..."
pm2 stop gamba-server 2>/dev/null || true
pm2 delete gamba-server 2>/dev/null || true

# Start server with PM2
echo "🚀 Starting Gamba Claimer Server..."
pm2 start combined_listener.js --name gamba-server

# Save PM2 process list
pm2 save

# Setup PM2 startup script
echo "⚙️  Setting up PM2 startup..."
pm2 startup | tail -n 1 | sudo bash

echo ""
echo "=================================="
echo "✅ Deployment Complete!"
echo "=================================="
echo ""
echo "📊 Server Status:"
pm2 status

echo ""
echo "📝 Useful Commands:"
echo "  - View logs:    pm2 logs gamba-server"
echo "  - Restart:      pm2 restart gamba-server"
echo "  - Stop:         pm2 stop gamba-server"
echo "  - Monitor:      pm2 monit"
echo ""
echo "🔌 WebSocket Server: ws://$(curl -s ifconfig.me):8080"
echo ""
