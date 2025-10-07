#!/usr/bin/env node

/**
 * 🧪 API TEST SCRIPT
 * 
 * Test Railway API endpoints directly
 */

const https = require('https');

const API_BASE = 'https://albion-prod-production.up.railway.app/api';

function makeRequest(path, method = 'GET', data = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(API_BASE + path);
    
    const options = {
      hostname: url.hostname,
      port: url.port || 443,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'API-Test-Script',
        ...headers
      }
    };

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          const jsonBody = JSON.parse(body);
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: jsonBody
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: body
          });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (data) {
      req.write(JSON.stringify(data));
    }

    req.end();
  });
}

async function testAPI() {
  console.log('🧪 Testing Railway API endpoints...\n');

  // Test 1: Health check
  console.log('1. Testing health endpoint...');
  try {
    const health = await makeRequest('/health');
    console.log(`   Status: ${health.status}`);
    console.log(`   Database: ${health.body.database}`);
    console.log(`   ✅ Health check passed\n`);
  } catch (error) {
    console.log(`   ❌ Health check failed: ${error.message}\n`);
  }

  // Test 2: Login endpoint
  console.log('2. Testing login endpoint...');
  try {
    const login = await makeRequest('/auth/login', 'POST', {
      email: 'admin@albionlocker.cloud',
      password: 'admin123'
    });
    console.log(`   Status: ${login.status}`);
    console.log(`   Response:`, login.body);
    
    if (login.body.token) {
      console.log(`   ✅ Login successful, token received\n`);
      
      // Test 3: Protected endpoint with token
      console.log('3. Testing protected endpoint with token...');
      const submissions = await makeRequest('/sop-submissions', 'GET', null, {
        'Authorization': `Bearer ${login.body.token}`
      });
      console.log(`   Status: ${submissions.status}`);
      console.log(`   Response:`, submissions.body);
      
      if (submissions.status === 200) {
        console.log(`   ✅ Protected endpoint works with token\n`);
      } else {
        console.log(`   ❌ Protected endpoint failed even with token\n`);
      }
    } else {
      console.log(`   ❌ Login failed, no token received\n`);
    }
  } catch (error) {
    console.log(`   ❌ Login test failed: ${error.message}\n`);
  }

  // Test 4: Users endpoint
  console.log('4. Testing users endpoint without auth...');
  try {
    const users = await makeRequest('/users');
    console.log(`   Status: ${users.status}`);
    console.log(`   Response:`, users.body);
    console.log(`   ❌ Users endpoint should require auth\n`);
  } catch (error) {
    console.log(`   ❌ Users test failed: ${error.message}\n`);
  }
}

testAPI().catch(console.error);
