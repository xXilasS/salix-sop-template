#!/usr/bin/env node

/**
 * 🧪 TEST SIMPLIFIED VERSION
 * 
 * Test the simplified version without enterprise features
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

async function testSimplified() {
  console.log('🧪 Testing SIMPLIFIED version (no enterprise features)...\n');

  let token = null;

  // Test 1: Health check
  console.log('1. Testing health endpoint...');
  try {
    const health = await makeRequest('/health');
    console.log(`   Status: ${health.status}`);
    if (health.status === 200) {
      console.log(`   ✅ Health check passed\n`);
    } else {
      console.log(`   ❌ Health check failed\n`);
      return;
    }
  } catch (error) {
    console.log(`   ❌ Health check failed: ${error.message}\n`);
    return;
  }

  // Test 2: Login
  console.log('2. Testing login...');
  try {
    const login = await makeRequest('/auth/login', 'POST', {
      email: 'admin@albionlocker.cloud',
      password: 'admin123'
    });
    console.log(`   Status: ${login.status}`);
    
    if (login.status === 200 && login.body.token) {
      token = login.body.token;
      console.log(`   ✅ Login successful\n`);
    } else {
      console.log(`   ❌ Login failed\n`);
      return;
    }
  } catch (error) {
    console.log(`   ❌ Login failed: ${error.message}\n`);
    return;
  }

  // Test 3: Core endpoints only
  const coreEndpoints = [
    '/sop-submissions',
    '/users',
    '/dashboard/stats'
  ];

  console.log('3. Testing CORE endpoints (simplified)...');
  let successCount = 0;
  
  for (const endpoint of coreEndpoints) {
    try {
      const response = await makeRequest(endpoint, 'GET', null, {
        'Authorization': `Bearer ${token}`
      });
      
      console.log(`   ${endpoint}: Status ${response.status}`);
      
      if (response.status === 200) {
        console.log(`     ✅ SUCCESS - Working properly`);
        if (endpoint === '/sop-submissions') {
          const submissions = response.body.data || [];
          console.log(`     📊 Found ${submissions.length} submissions`);
        }
        successCount++;
      } else if (response.status === 502) {
        console.log(`     ❌ STILL 502 - Simplification didn't work`);
      } else {
        console.log(`     ⚠️  Status ${response.status}: ${response.body.message || 'Unknown'}`);
      }
    } catch (error) {
      console.log(`     ❌ Request failed: ${error.message}`);
    }
  }

  console.log(`\n📊 SIMPLIFIED VERSION Results:`);
  console.log(`   Core endpoints tested: ${coreEndpoints.length}`);
  console.log(`   Working endpoints: ${successCount}`);
  console.log(`   Success rate: ${Math.round((successCount / coreEndpoints.length) * 100)}%`);

  if (successCount === coreEndpoints.length) {
    console.log(`   🎉 SIMPLIFIED VERSION WORKING! All core features restored!`);
  } else if (successCount > 0) {
    console.log(`   🔧 PARTIAL SUCCESS - Some endpoints working`);
  } else {
    console.log(`   ❌ STILL BROKEN - Need further simplification`);
  }

  console.log(`\n🏁 Test completed!`);
}

testSimplified().catch(console.error);
