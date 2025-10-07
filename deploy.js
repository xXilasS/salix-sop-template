#!/usr/bin/env node

/**
 * Railway Start Script for Salix SOP Template
 * Simple server startup without build tasks
 */

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Starting Salix SOP Template server...');

// Check if we're in the right directory
if (!fs.existsSync('backend')) {
  console.error('❌ Error: backend directory not found');
  process.exit(1);
}

// Change to backend directory and start server
process.chdir('backend');

console.log('🎯 Starting backend server...');
console.log('📁 Working directory:', process.cwd());
console.log('🌐 Port:', process.env.PORT || 3001);

// Start the server
const server = spawn('node', ['working-server.js'], {
  stdio: 'inherit',
  env: process.env
});

server.on('error', (error) => {
  console.error('❌ Server failed to start:', error.message);
  process.exit(1);
});

server.on('exit', (code) => {
  console.log(`🔄 Server exited with code ${code}`);
  process.exit(code);
});
