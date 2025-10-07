#!/usr/bin/env node

/**
 * Railway Deployment Script for Salix SOP Template
 * Ensures proper installation and build process
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Starting Salix SOP Template deployment...');

// Check if we're in the right directory
if (!fs.existsSync('backend') || !fs.existsSync('frontend')) {
  console.error('❌ Error: backend and frontend directories not found');
  process.exit(1);
}

try {
  // Install backend dependencies
  console.log('📦 Installing backend dependencies...');
  execSync('cd backend && npm ci --only=production', { stdio: 'inherit' });

  // Install frontend dependencies
  console.log('📦 Installing frontend dependencies...');
  execSync('cd frontend && npm ci', { stdio: 'inherit' });

  // Build frontend
  console.log('🏗️ Building frontend...');
  execSync('cd frontend && npm run build', { stdio: 'inherit' });

  console.log('✅ Deployment preparation complete!');
  console.log('🎯 Starting backend server...');
  
  // Start the backend server
  execSync('cd backend && node working-server.js', { stdio: 'inherit' });

} catch (error) {
  console.error('❌ Deployment failed:', error.message);
  process.exit(1);
}
