import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

console.log('🚀 Starting Galaxy AI Copilot Platform (Backend + Frontend)...');

// 1. Start Express Backend on 3001
const serverProcess = spawn('node', ['dist/index.js'], {
  cwd: path.join(__dirname, 'server'),
  stdio: 'inherit',
  shell: true,
});

serverProcess.on('error', (err) => {
  console.error('[Backend Error]:', err);
});

// 2. Start Vite Frontend on 5173
const viteProcess = spawn('npx', ['vite', '--host'], {
  cwd: __dirname,
  stdio: 'inherit',
  shell: true,
});

viteProcess.on('error', (err) => {
  console.error('[Frontend Error]:', err);
});

const cleanup = () => {
  console.log('\n🛑 Shutting down Galaxy AI Copilot servers...');
  try { serverProcess.kill(); } catch (e) {}
  try { viteProcess.kill(); } catch (e) {}
  process.exit(0);
};

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
