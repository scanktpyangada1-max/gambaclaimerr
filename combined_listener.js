const WebSocket = require('ws');
const Pusher = require('pusher-js');
const fs = require('fs');

// --- CONFIGURATION ---
// WebSocket Server
const WS_PORT = 8080;

// Discord
const TARGET_CHANNEL_ID = '1442273829534830682';
const GATEWAY_URL = 'wss://gateway.discord.gg/?v=9&encoding=json';
const TOKEN_FILE = 'token.txt';

// Kick
const PUSHER_APP_KEY = '32cbd69e4b950bf97679';
const PUSHER_CLUSTER = 'us2';
const KICK_CHAT_ID = 72940405;
const KICK_TARGET_USERNAME = 'fxy0z';

// Colors
const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    cyan: '\x1b[36m',
    red: '\x1b[31m',
    magenta: '\x1b[35m',
    blue: '\x1b[34m'
};

function log(msg, color = colors.reset) {
    console.log(`${color}[${new Date().toLocaleTimeString()}] ${msg}${colors.reset}`);
}

// --- WEBSOCKET SERVER (For Extension) ---
const wss = new WebSocket.Server({ port: WS_PORT });
log(`WebSocket Server started on port ${WS_PORT}`, colors.green);

// Code deduplication cache (prevent duplicate broadcasts)
const broadcastedCodes = new Map(); // code -> timestamp
const CODE_CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

wss.on('connection', (ws) => {
    log('Extension connected!', colors.green);

    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);
            if (data.type === 'CLAIM_RESULT') {
                const { code, result, timing, source } = data;
                const statusColor = result.success ? colors.green : colors.red;
                const statusText = result.success ? "SUCCESS" : "FAILED";
                const sourceLabel = source ? `[${source.toUpperCase()}]` : '';

                console.log(`\n${colors.cyan}=== CLAIM REPORT ${sourceLabel} ===${colors.reset}`);
                console.log(`Code: ${colors.yellow}${code}${colors.reset}`);
                console.log(`Status: ${statusColor}${statusText}${colors.reset}`);

                if (timing) {
                    console.log(`Speed: ${colors.magenta}${timing.totalMs}ms total${colors.reset} (${timing.claimMs}ms claim)`);
                }

                if (result.data) {
                    console.log(`Response: ${JSON.stringify(result.data, null, 2)}`);
                }
                if (result.message) {
                    console.log(`Message: ${colors.red}${result.message}${colors.reset}`);
                }
                console.log(`${colors.cyan}============================${colors.reset}\n`);
            }
        } catch (e) {
            log('Error parsing extension message: ' + e.message, colors.red);
        }
    });

    ws.on('close', () => log('Extension disconnected', colors.yellow));
});

function broadcastCode(code, source = 'unknown') {
    const now = Date.now();

    // Clean up old entries from cache
    for (const [cachedCode, timestamp] of broadcastedCodes.entries()) {
        if (now - timestamp > CODE_CACHE_DURATION) {
            broadcastedCodes.delete(cachedCode);
        }
    }

    // Check if code was recently broadcasted
    if (broadcastedCodes.has(code)) {
        const timeSince = now - broadcastedCodes.get(code);
        log(`⚠️  Duplicate code ignored: ${code} (broadcasted ${Math.round(timeSince / 1000)}s ago)`, colors.yellow);
        return;
    }

    // Add to cache and broadcast
    broadcastedCodes.set(code, now);
    log(`Broadcasting code: ${code} [${source.toUpperCase()}]`, colors.cyan);

    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({ type: 'NEW_CODE', code: code, source: source }));
        }
    });
}

// --- DISCORD LISTENER ---
class DiscordListener {
    constructor(token) {
        this.token = token;
        this.ws = null;
        this.heartbeatInterval = null;
        this.reconnectAttempts = 0;
    }

    connect() {
        log('🔷 Connecting to Discord Gateway...', colors.blue);
        this.ws = new WebSocket(GATEWAY_URL);

        this.ws.on('open', () => {
            log('✅ Connected to Discord!', colors.green);
            this.reconnectAttempts = 0;
        });

        this.ws.on('message', (data) => {
            try {
                const payload = JSON.parse(data);
                this.handlePayload(payload);
            } catch (e) {
                log('Discord Parse Error: ' + e.message, colors.red);
            }
        });

        this.ws.on('close', (code, reason) => {
            log(`Discord Closed: ${code} - ${reason}`, colors.red);
            this.cleanup();
            setTimeout(() => this.connect(), 5000);
        });
    }

    cleanup() {
        if (this.heartbeatInterval) clearInterval(this.heartbeatInterval);
        this.ws = null;
    }

    handlePayload(payload) {
        const { op, d, t } = payload;

        switch (op) {
            case 10:
                this.startHeartbeat(d.heartbeat_interval);
                this.identify();
                break;
            case 0:
                if (t === 'READY') {
                    log(`🔷 Discord: Logged in as ${d.user.username}`, colors.blue);
                } else if (t === 'MESSAGE_CREATE') {
                    this.handleMessage(d);
                }
                break;
        }
    }

    startHeartbeat(interval) {
        if (this.heartbeatInterval) clearInterval(this.heartbeatInterval);
        this.heartbeatInterval = setInterval(() => {
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
                this.ws.send(JSON.stringify({ op: 1, d: null }));
            }
        }, interval);
    }

    identify() {
        this.ws.send(JSON.stringify({
            op: 2,
            d: {
                token: this.token,
                properties: { $os: 'windows', $browser: 'chrome', $device: 'pc' }
            }
        }));
    }

    handleMessage(msg) {
        if (msg.channel_id !== TARGET_CHANNEL_ID) return;

        const content = msg.content;
        log(`🔷 Discord Message: ${content}`, colors.blue);

        const explicitMatch = content.match(/code\s*:\s*([a-zA-Z0-9]+)/i);

        if (explicitMatch) {
            const code = explicitMatch[1];
            log(`🎉 Discord Code Found: ${code}`, colors.green);
            broadcastCode(code, 'discord');
            return;
        }

        if (content.length < 20 && /^[a-zA-Z0-9]+$/.test(content.trim())) {
            broadcastCode(content.trim(), 'discord');
            return;
        }
    }
}

// --- KICK LISTENER ---
class KickListener {
    constructor() {
        this.waitingForCode = false;
        this.messagesSincePromo = 0;
        this.lastPromoTime = 0;
        this.pusher = null;
        this.channel = null;
    }

    connect() {
        log('🥾 Connecting to Kick.com Chat...', colors.magenta);
        log(`📡 Kick Chat ID: ${KICK_CHAT_ID}`, colors.reset);
        log(`👤 Kick Target User: @${KICK_TARGET_USERNAME}`, colors.reset);

        this.pusher = new Pusher(PUSHER_APP_KEY, {
            cluster: PUSHER_CLUSTER,
            forceTLS: true,
            enabledTransports: ['ws', 'wss'],
            wsHost: `ws-${PUSHER_CLUSTER}.pusher.com`,
            httpHost: `sockjs-${PUSHER_CLUSTER}.pusher.com`,
            disableStats: true
        });

        const channelName = `chatrooms.${KICK_CHAT_ID}.v2`;
        log(`🔌 Subscribing to channel: ${channelName}...`, colors.yellow);

        this.channel = this.pusher.subscribe(channelName);

        this.channel.bind('pusher:subscription_succeeded', () => {
            log('✅ Successfully connected to Kick.com chat!', colors.green);
            log(`👂 Listening for messages from @${KICK_TARGET_USERNAME}...`, colors.green);
        });

        this.channel.bind('pusher:subscription_error', (error) => {
            log('❌ Kick subscription error: ' + JSON.stringify(error), colors.red);
        });

        this.channel.bind('App\\Events\\ChatMessageEvent', (data) => {
            try {
                const sender = data.sender?.username?.toLowerCase();
                const content = data.content || '';

                if (sender === KICK_TARGET_USERNAME.toLowerCase()) {
                    log(`🥾 Kick Message from ${KICK_TARGET_USERNAME}: ${content}`, colors.magenta);
                    this.processMessage(content);
                }
            } catch (error) {
                log('Error processing Kick message: ' + error.message, colors.red);
            }
        });

        this.pusher.connection.bind('state_change', (states) => {
            log(`🔄 Kick Connection: ${states.previous} -> ${states.current}`, colors.cyan);
        });

        this.pusher.connection.bind('error', (error) => {
            log('❌ Kick Connection error: ' + JSON.stringify(error), colors.red);
        });
    }

    processMessage(content) {
        const promoPattern = /\$.*CLAIMS.*Wager/i;
        const codePattern = /^[a-zA-Z0-9]{5,20}$/;
        const trimmed = content.trim();

        // Pattern 1: Detect promo announcement
        if (promoPattern.test(content)) {
            log('🎯 Kick Promo announcement detected! Waiting for code...', colors.yellow);
            this.waitingForCode = true;
            this.messagesSincePromo = 0;
            this.lastPromoTime = Date.now();
            return;
        }

        // Pattern 2: If waiting for code
        if (this.waitingForCode) {
            this.messagesSincePromo++;

            if (Date.now() - this.lastPromoTime > 60000) {
                log('⏰ Kick Code wait timeout. Resetting...', colors.red);
                this.waitingForCode = false;
                return;
            }

            if (codePattern.test(trimmed)) {
                log(`\n${'='.repeat(50)}`, colors.green);
                log(`🎉 KICK CODE FOUND (after promo): ${trimmed}`, colors.green);
                log(`${'='.repeat(50)}\n`, colors.green);
                broadcastCode(trimmed, 'kick');
                this.waitingForCode = false;
                return; // IMPORTANT: return here to prevent double broadcast
            }

            if (this.messagesSincePromo > 5) {
                log('❌ Kick: No code found in next 5 messages. Resetting...', colors.red);
                this.waitingForCode = false;
            }
            return; // Exit early if waiting for code to prevent Pattern 3 from running
        }

        // Pattern 3: Direct code drop (only if NOT waiting for code)
        if (codePattern.test(trimmed)) {
            log(`\n${'='.repeat(50)}`, colors.green);
            log(`🎁 KICK CODE DROP (direct): ${trimmed}`, colors.green);
            log(`${'='.repeat(50)}\n`, colors.green);
            broadcastCode(trimmed, 'kick');
        }
    }

    disconnect() {
        if (this.pusher) {
            this.pusher.disconnect();
        }
    }
}

// --- STARTUP ---
console.log('\n' + '='.repeat(60));
log('🚀 Combined Listener: Discord + Kick.com', colors.cyan);
console.log('='.repeat(60) + '\n');

// Start Discord Listener
let discordToken = '';
if (fs.existsSync(TOKEN_FILE)) {
    discordToken = fs.readFileSync(TOKEN_FILE, 'utf-8').trim().replace(/"/g, '');
} else {
    log(`⚠️  Discord token file '${TOKEN_FILE}' not found! Discord listener disabled.`, colors.yellow);
}

if (discordToken) {
    const discordListener = new DiscordListener(discordToken);
    discordListener.connect();
} else {
    log('⚠️  Discord listener skipped (no token).', colors.yellow);
}

// Start Kick Listener
const kickListener = new KickListener();
kickListener.connect();

// Graceful shutdown
process.on('SIGINT', () => {
    log('\n\n👋 Shutting down...', colors.yellow);
    kickListener.disconnect();
    setTimeout(() => process.exit(0), 500);
});

log('\n💡 Press Ctrl+C to stop the listeners\n', colors.cyan);
