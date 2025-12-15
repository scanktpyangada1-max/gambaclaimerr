const io = require('socket.io-client');

// Konfigurasi koneksi
const gameID = 'pglgiK4MYFkG4wOaHYI5QKeuf';
const socketUrl = `https://www.pokernow.club`;

// Cookies dari browser (copy dari request headers)
const cookies = 'apt=asnd7bdxdikf0xb1besvro70wx5zr12ej50u4rgg3cfat; cf_clearance=wBJG1ue0XUllOVg0cBcLTKZcJA_4onpQd.DJNvFT3uY-1763741366-1.2.1.1-tkO8.90HX64DPjLhyjdOYXUbforq.hI5tOH6cxLwRLPfLSQllHZGxsvDizjeI.04veZ6RHIBKXGEjcVJFFYljNZSczb7w4YmCp4MMLFAzgaK74kBljVoEOrjd3UONJ.HbTTWNnZ3t7rcBJ_qUV9.bex9V8bdQ_NMhBYPE6pw19z44bf9a94JigdQ1lWkozt1j75n.VhXrIliBGS6LXJOyEjcByPy7gxCyOdCUc77_1A; _gid=GA1.2.1918029794.1764913610; npt=aByNa6e_IU7pS0ypro0JgUluvSSN5PCN_4qQMyZpplOOLNNM41; _gat_UA-109238632-1=1; _ga=GA1.1.2036336225.1755718505; _ga_6XKYK79KZ9=GS2.1.s1764913610$o23$g1$t1764915520$j45$l0$h0';

// Options untuk socket.io client
const options = {
    extraHeaders: {
        'Cookie': cookies,
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36',
        'Origin': 'https://www.pokernow.club',
        'Accept-Language': 'id,en-US;q=0.9,en;q=0.8,ja;q=0.7'
    },
    query: {
        gameID: gameID,
        firstConnection: 'true',
        layout: 'd',
        EIO: '3',
        transport: 'websocket'
    },
    transports: ['websocket'],
    upgrade: false,
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 10,
    timeout: 10000 // 10 detik timeout
};

console.log('🔌 Mencoba koneksi ke PokerNow...');
console.log(`🎯 URL: ${socketUrl}`);
console.log(`🎮 Game ID: ${gameID}`);
console.log(`⏱️  Timeout: 10 detik`);
console.log('━'.repeat(50));

// Buat koneksi socket
const socket = io(socketUrl, options);

// Debugging: Socket opening
socket.io.on('open', () => {
    console.log('🌐 Socket engine opened');
});

// Debugging: Socket ping
socket.io.on('ping', () => {
    console.log('🏓 Ping sent');
});

socket.io.on('pong', (latency) => {
    console.log(`🏓 Pong received (latency: ${latency}ms)`);
});

// Event: Koneksi berhasil
socket.on('connect', () => {
    console.log('✅ Koneksi berhasil!');
    console.log(`🆔 Socket ID: ${socket.id}`);
    console.log(`🔗 Transport: ${socket.io.engine.transport.name}`);
    console.log('━'.repeat(50));
});

// Event: Connect error
socket.on('connect_error', (error) => {
    console.error('❌ Connect error:', error.message);
    console.error('📋 Detail:', error);
});

// Event: Connect timeout
socket.on('connect_timeout', (timeout) => {
    console.error('⏰ Connect timeout setelah', timeout, 'ms');
});

// Event: Terima pesan
socket.on('message', (data) => {
    console.log('📨 Pesan diterima:', data);
});

// Event: Error
socket.on('error', (error) => {
    console.error('❌ Error:', error);
});

// Event: Disconnect
socket.on('disconnect', (reason) => {
    console.log('🔌 Disconnect:', reason);
    if (reason === 'io server disconnect') {
        console.log('⚠️  Server memutuskan koneksi. Kemungkinan cookies expired atau auth gagal!');
    }
});

// Event: Reconnecting
socket.on('reconnecting', (attemptNumber) => {
    console.log(`🔄 Mencoba reconnect (percobaan ${attemptNumber})...`);
});

// Event: Reconnect
socket.on('reconnect', (attemptNumber) => {
    console.log('✅ Reconnect berhasil setelah', attemptNumber, 'percobaan');
});

// Event: Reconnect error
socket.on('reconnect_error', (error) => {
    console.error('❌ Reconnect error:', error.message);
});

// Event: Reconnect failed
socket.on('reconnect_failed', () => {
    console.error('💀 Reconnect failed setelah semua percobaan');
});

// Tangkap semua event yang dikirim server
socket.onAny((eventName, ...args) => {
    console.log(`📡 Event diterima: "${eventName}"`);
    console.log('📦 Data:', JSON.stringify(args, null, 2));
    console.log('━'.repeat(50));
});

// Timeout warning
setTimeout(() => {
    if (!socket.connected) {
        console.log('\n⚠️  WARNING: Tidak ada koneksi dalam 10 detik');
        console.log('💡 Kemungkinan penyebab:');
        console.log('   1. Cookies sudah expired');
        console.log('   2. Game ID tidak valid');
        console.log('   3. Network/firewall blocking');
        console.log('\n🔧 Solusi: Update cookies dari browser!\n');
    }
}, 10000);

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n👋 Menutup koneksi...');
    socket.close();
    process.exit(0);
});
