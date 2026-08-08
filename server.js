/**
 * ============================================================================
 * LIFEPULSE NODE.JS LAUNCHER
 * ============================================================================
 * Thin launcher that starts the canonical Flask + SQLite backend (app.py).
 * Prefer running `python3 app.py` (or `npm start`) directly; this file exists
 * only for environments that invoke `node server.js` out of habit.
 * Run: `node server.js` (Default Port: 5000)
 */

const path = require('path');
const { spawn } = require('child_process');

const BASE_DIR = __dirname;

console.log('🚀 Starting LifePulse Unified Backend (Flask + SQLite)...');

// Use python3 explicitly - plain "python" doesn't exist on most modern
// systems (Ubuntu, macOS) and previously caused this launcher to fail silently.
const pyServer = spawn('python3', ['app.py'], { cwd: BASE_DIR, stdio: 'inherit' });

pyServer.on('error', (err) => {
  console.error('⚠️ Failed to launch python3 app.py:', err.message);
  console.error('   Make sure Python 3 and Flask are installed (pip install -r requirements.txt).');
});

pyServer.on('close', (code) => {
  console.log(`Backend process exited with code ${code}`);
});
