// 兔兔行程助手 一键启动脚本
// 用法：在项目根目录运行 node start.js

const net = require('net');
const { spawn, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function findFreePort(start) {
  return new Promise((resolve) => {
    const tryPort = (port) => {
      const s = net.createServer();
      s.once('error', () => tryPort(port + 100));
      s.once('listening', () => { s.close(); resolve(port); });
      s.listen(port);
    };
    tryPort(start);
  });
}

async function main() {
  console.log('🐰 兔兔行程助手启动中...\n');

  const backendPort = await findFreePort(8100);
  const frontendPort = await findFreePort(5173);

  console.log(`✅ 后端端口: ${backendPort}`);
  console.log(`✅ 前端端口: ${frontendPort}\n`);

  // 更新 vite.config.ts 代理
  const viteConfig = path.join(__dirname, 'frontend', 'vite.config.ts');
  let content = fs.readFileSync(viteConfig, 'utf8');
  content = content.replace(
    /\/api['"]:\s*\{[^}]*target:\s*['"]http:\/\/localhost:\d+['"]/,
    `'/api': { target: 'http://localhost:${backendPort}'`
  );
  content = content.replace(
    /\/ws['"]:\s*\{[^}]*target:\s*['"]ws:\/\/localhost:\d+['"]/,
    `'/ws':  { target: 'ws://localhost:${backendPort}'`
  );
  fs.writeFileSync(viteConfig, content);

  // 更新后端 .env PORT
  const envFile = path.join(__dirname, 'backend', '.env');
  let envContent = fs.readFileSync(envFile, 'utf8');
  envContent = envContent.replace(/^PORT=\d+/m, `PORT=${backendPort}`);
  fs.writeFileSync(envFile, envContent);

  // 启动后端
  const backend = spawn('npm', ['run', 'dev'], {
    cwd: path.join(__dirname, 'backend'),
    env: { ...process.env, PORT: String(backendPort) },
    shell: true,
    stdio: 'inherit',
  });

  // 等后端启动后再启动前端
  await new Promise(r => setTimeout(r, 4000));

  // 启动前端
  const frontend = spawn('npm', ['run', 'dev', '--', '--port', String(frontendPort)],  {
    cwd: path.join(__dirname, 'frontend'),
    shell: true,
    stdio: 'inherit',
  });

  console.log(`\n🌸 启动完成！请访问: http://localhost:${frontendPort}\n`);

  process.on('SIGINT', () => {
    backend.kill();
    frontend.kill();
    process.exit();
  });
}

main();
