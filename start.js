#!/usr/bin/env node

/**
 * Railway Production Start Script for Salix SOP Template
 * Optimized for Railway deployment with proper error handling
 */

const path = require('path');
const fs = require('fs');

console.log('🚀 Salix SOP Template - Production Start');
console.log('📁 Current directory:', process.cwd());
console.log('🌐 Environment:', process.env.NODE_ENV || 'development');
console.log('🔌 Port:', process.env.PORT || 3001);

// Ensure we're in the right place
const backendPath = path.join(__dirname, 'backend');
const serverFile = path.join(backendPath, 'working-server.js');

console.log('📂 Backend path:', backendPath);
console.log('🎯 Server file:', serverFile);

// Check if backend directory exists
if (!fs.existsSync(backendPath)) {
  console.error('❌ Backend directory not found:', backendPath);
  process.exit(1);
}

// Check if server file exists
if (!fs.existsSync(serverFile)) {
  console.error('❌ Server file not found:', serverFile);
  process.exit(1);
}

// Change to backend directory
process.chdir(backendPath);
console.log('📁 Changed to backend directory:', process.cwd());

// Set production environment if not set
if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'production';
}

// Ensure PORT is set for Railway
if (!process.env.PORT) {
  process.env.PORT = '3001';
}

console.log('✅ Environment configured');
console.log('🎯 Starting server...');

// Start the server
try {
  require('./working-server.js');
} catch (error) {
  console.error('❌ Failed to start server:', error.message);
  console.error('📋 Stack trace:', error.stack);
  process.exit(1);
}
