$SERVER_IP   = "1.12.68.164"
$SERVER_USER = "root"
$REMOTE_DIR  = "/var/www/flyhome"
$LOCAL_DIR   = "C:\Users\Angeline\flyhome_project"

Write-Host "===== FlyHome Upload Start =====" -ForegroundColor Cyan

# Step 1: Build frontend
Write-Host "[1/4] Building frontend..." -ForegroundColor Yellow
Set-Location "$LOCAL_DIR\frontend"
npm install
npm run build
if ($LASTEXITCODE -ne 0) { Write-Host "Frontend build failed." -ForegroundColor Red; exit 1 }
Write-Host "Frontend build done." -ForegroundColor Green

# Step 2: Build backend
Write-Host "[2/4] Building backend..." -ForegroundColor Yellow
Set-Location "$LOCAL_DIR\backend"
npm install
npm run build
if ($LASTEXITCODE -ne 0) { Write-Host "Backend build failed." -ForegroundColor Red; exit 1 }
Write-Host "Backend build done." -ForegroundColor Green

# Step 3: Upload files
Write-Host "[3/4] Uploading files..." -ForegroundColor Yellow

ssh "${SERVER_USER}@${SERVER_IP}" "mkdir -p ${REMOTE_DIR}/backend/db/migrations ${REMOTE_DIR}/frontend/dist"

Write-Host "  -> backend dist..." -ForegroundColor Gray
scp -r "$LOCAL_DIR\backend\dist" "${SERVER_USER}@${SERVER_IP}:${REMOTE_DIR}/backend/"
scp "$LOCAL_DIR\backend\package.json" "${SERVER_USER}@${SERVER_IP}:${REMOTE_DIR}/backend/"
scp "$LOCAL_DIR\backend\package-lock.json" "${SERVER_USER}@${SERVER_IP}:${REMOTE_DIR}/backend/"

Write-Host "  -> frontend dist..." -ForegroundColor Gray
scp -r "$LOCAL_DIR\frontend\dist\." "${SERVER_USER}@${SERVER_IP}:${REMOTE_DIR}/frontend/dist/"

Write-Host "  -> db migrations..." -ForegroundColor Gray
scp "$LOCAL_DIR\backend\src\db\migrations\001_init.sql" "${SERVER_USER}@${SERVER_IP}:${REMOTE_DIR}/backend/db/migrations/"

Write-Host "  -> deploy scripts..." -ForegroundColor Gray
scp "$LOCAL_DIR\deploy.sh" "${SERVER_USER}@${SERVER_IP}:${REMOTE_DIR}/"
scp "$LOCAL_DIR\env.production" "${SERVER_USER}@${SERVER_IP}:${REMOTE_DIR}/backend/.env"

Write-Host "Upload complete." -ForegroundColor Green

# Step 4: Done
Write-Host "[4/4] All done!" -ForegroundColor Cyan
Write-Host ""
Write-Host "Now login to server and run:" -ForegroundColor White
Write-Host "  ssh root@$SERVER_IP" -ForegroundColor Yellow
Write-Host "  bash /var/www/flyhome/deploy.sh" -ForegroundColor Yellow
Write-Host ""
Write-Host "===== FlyHome Upload Finished =====" -ForegroundColor Cyan
