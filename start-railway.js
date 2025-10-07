#!/usr/bin/env node

/**
 * 🚂 RAILWAY STARTUP SCRIPT
 * 
 * Ensures proper startup for Railway deployment
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

console.log('🚂 Railway Startup Script');
console.log('📍 Current directory:', process.cwd());
console.log('📍 __dirname:', __dirname);
console.log('🔧 Node version:', process.version);
console.log('🔧 Platform:', process.platform);

// Check if we're in the right directory
const backendPath = path.join(__dirname, 'backend');
const serverPath = path.join(backendPath, 'working-server.js');

console.log('📁 Backend path:', backendPath);
console.log('📁 Server path:', serverPath);

// Check if backend directory exists
if (!fs.existsSync(backendPath)) {
  console.error('❌ Backend directory not found:', backendPath);
  process.exit(1);
}

// Check if server file exists
if (!fs.existsSync(serverPath)) {
  console.error('❌ Server file not found:', serverPath);
  process.exit(1);
}

console.log('✅ Backend directory and server file found');

// Change to backend directory and start the server
process.chdir(backendPath);
console.log('📍 Changed to backend directory:', process.cwd());

// Start the server
console.log('🚀 Starting server...');
const server = spawn('node', ['working-server.js'], {
  stdio: 'inherit',
  env: process.env
});

server.on('error', (error) => {
  console.error('❌ Server startup error:', error);
  process.exit(1);
});

server.on('exit', (code) => {
  console.log(`🔚 Server exited with code: ${code}`);
  process.exit(code);
});

// Handle process termination
process.on('SIGTERM', () => {
  console.log('🛑 Received SIGTERM, shutting down gracefully');
  server.kill('SIGTERM');
});

process.on('SIGINT', () => {
  console.log('🛑 Received SIGINT, shutting down gracefully');
  server.kill('SIGINT');
});
