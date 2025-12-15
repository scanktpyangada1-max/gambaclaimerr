# PowerShell script untuk upload ke VPS
# Edit variabel di bawah sesuai dengan VPS Anda

$VPS_USER = "root"  # Ganti dengan username VPS
$VPS_IP = "your-vps-ip"  # Ganti dengan IP VPS
$VPS_PATH = "/root/gamba-claimer"  # Path di VPS

Write-Host "=================================="
Write-Host "📤 Uploading Gamba Claimer to VPS"
Write-Host "=================================="

# Create tar archive (exclude node_modules)
Write-Host "`n📦 Creating archive..."
tar -czf gamba-claimer.tar.gz `
    --exclude=node_modules `
    --exclude=.git `
    combined_listener.js `
    package.json `
    package-lock.json `
    token.txt `
    .env.example `
    deploy-vps.sh `
    VPS-DEPLOYMENT.md

# Upload to VPS
Write-Host "`n📤 Uploading to VPS..."
scp gamba-claimer.tar.gz "${VPS_USER}@${VPS_IP}:~/"

# Extract and setup on VPS
Write-Host "`n📂 Extracting on VPS..."
ssh "${VPS_USER}@${VPS_IP}" @"
    mkdir -p $VPS_PATH
    tar -xzf ~/gamba-claimer.tar.gz -C $VPS_PATH
    cd $VPS_PATH
    chmod +x deploy-vps.sh
    echo 'Files uploaded successfully!'
    echo 'Run: cd $VPS_PATH && ./deploy-vps.sh'
"@

# Cleanup
Remove-Item gamba-claimer.tar.gz

Write-Host "`n✅ Upload complete!"
Write-Host "`n📝 Next steps:"
Write-Host "1. SSH to VPS: ssh ${VPS_USER}@${VPS_IP}"
Write-Host "2. Go to folder: cd $VPS_PATH"
Write-Host "3. Run deployment: ./deploy-vps.sh"
Write-Host ""
