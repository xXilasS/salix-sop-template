#!/usr/bin/env node

/**
 * 🧪 RAILWAY TEST SERVER
 * 
 * Minimal server to test Railway deployment
 */

const http = require('http');
const path = require('path');
const fs = require('fs');

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

console.log('🧪 Railway Test Server Starting...');
console.log('📍 Current directory:', process.cwd());
console.log('📍 __dirname:', __dirname);
console.log('🔧 Node version:', process.version);
console.log('🔧 Platform:', process.platform);
console.log('🔧 PORT:', PORT);
console.log('🔧 HOST:', HOST);

// Check environment variables
console.log('🔧 Environment Variables:');
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('MONGODB_URI exists:', !!process.env.MONGODB_URI);
console.log('JWT_SECRET exists:', !!process.env.JWT_SECRET);

// Check file system
console.log('📁 File System Check:');
console.log('Backend exists:', fs.existsSync(path.join(__dirname, 'backend')));
console.log('Frontend exists:', fs.existsSync(path.join(__dirname, 'frontend')));
console.log('Working server exists:', fs.existsSync(path.join(__dirname, 'backend', 'working-server.js')));

const server = http.createServer((req, res) => {
  res.writeHead(200, { 
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*'
  });
  
  const response = {
    status: 'OK',
    message: 'Railway Test Server is running!',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    port: PORT,
    host: HOST,
    nodeVersion: process.version,
    platform: process.platform,
    cwd: process.cwd(),
    dirname: __dirname,
    url: req.url,
    method: req.method,
    headers: req.headers,
    env: {
      NODE_ENV: process.env.NODE_ENV,
      MONGODB_URI_EXISTS: !!process.env.MONGODB_URI,
      JWT_SECRET_EXISTS: !!process.env.JWT_SECRET
    },
    filesystem: {
      backend: fs.existsSync(path.join(__dirname, 'backend')),
      frontend: fs.existsSync(path.join(__dirname, 'frontend')),
      workingServer: fs.existsSync(path.join(__dirname, 'backend', 'working-server.js'))
    }
  };
  
  res.end(JSON.stringify(response, null, 2));
});

server.listen(PORT, HOST, () => {
  console.log(`✅ Railway Test Server running on ${HOST}:${PORT}`);
  console.log(`🔗 Test URL: http://${HOST}:${PORT}`);
  console.log('🎉 Server is ready!');
});

server.on('error', (err) => {
  console.error('❌ Server error:', err);
  process.exit(1);
});
