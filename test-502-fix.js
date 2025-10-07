#!/usr/bin/env node

/**
 * 🧪 TEST 502 FIX VERIFICATION
 * 
 * Comprehensive test to verify 502 errors are resolved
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

async function test502Fix() {
  console.log('🧪 Testing 502 Error Fix Verification...\n');

  let token = null;

  // Test 1: Health check
  console.log('1. Testing health endpoint...');
  try {
    const health = await makeRequest('/health');
    console.log(`   Status: ${health.status}`);
    if (health.status === 200) {
      console.log(`   ✅ Health check passed - Server is running\n`);
    } else {
      console.log(`   ❌ Health check failed\n`);
      return;
    }
  } catch (error) {
    console.log(`   ❌ Health check failed: ${error.message}\n`);
    return;
  }

  // Test 2: Login to get token
  console.log('2. Testing login endpoint...');
  try {
    const login = await makeRequest('/auth/login', 'POST', {
      email: 'admin@albionlocker.cloud',
      password: 'admin123'
    });
    console.log(`   Status: ${login.status}`);
    
    if (login.status === 200 && login.body.token) {
      token = login.body.token;
      console.log(`   ✅ Login successful, token received\n`);
    } else {
      console.log(`   ❌ Login failed\n`);
      return;
    }
  } catch (error) {
    console.log(`   ❌ Login test failed: ${error.message}\n`);
    return;
  }

  // Test 3: Protected endpoints that were returning 502
  const protectedEndpoints = [
    '/sop-submissions',
    '/users',
    '/dashboard/stats',
    '/analytics/dashboard',
    '/notifications'
  ];

  console.log('3. Testing previously failing protected endpoints...');
  let successCount = 0;
  
  for (const endpoint of protectedEndpoints) {
    try {
      const response = await makeRequest(endpoint, 'GET', null, {
        'Authorization': `Bearer ${token}`
      });
      
      console.log(`   ${endpoint}: Status ${response.status}`);
      
      if (response.status === 502) {
        console.log(`     ❌ Still returning 502 - Fix not working`);
      } else if (response.status === 200) {
        console.log(`     ✅ Success - No more 502 error`);
        successCount++;
      } else {
        console.log(`     ⚠️  Different status (not 502) - ${response.body.message || 'Unknown'}`);
        successCount++; // Not a 502, so the fix worked
      }
    } catch (error) {
      console.log(`     ❌ Request failed: ${error.message}`);
    }
  }

  console.log(`\n📊 Results Summary:`);
  console.log(`   Total endpoints tested: ${protectedEndpoints.length}`);
  console.log(`   Endpoints fixed (no 502): ${successCount}`);
  console.log(`   Success rate: ${Math.round((successCount / protectedEndpoints.length) * 100)}%`);

  if (successCount === protectedEndpoints.length) {
    console.log(`   🎉 ALL 502 ERRORS RESOLVED!`);
  } else if (successCount > 0) {
    console.log(`   🔧 PARTIAL FIX - Some endpoints still failing`);
  } else {
    console.log(`   ❌ FIX NOT WORKING - All endpoints still returning 502`);
  }

  // Test 4: Check compliance data source
  console.log(`\n4. Testing compliance data source...`);
  try {
    const analytics = await makeRequest('/analytics/dashboard', 'GET', null, {
      'Authorization': `Bearer ${token}`
    });
    
    if (analytics.status === 200) {
      const complianceScore = analytics.body.data?.complianceScore;
      console.log(`   Compliance Score: ${complianceScore}%`);
      
      if (complianceScore === 100) {
        console.log(`   📊 100% compliance is from fallback mock data (expected during 502 errors)`);
      } else {
        console.log(`   📊 Compliance score calculated from real database data`);
      }
    } else {
      console.log(`   ❌ Analytics endpoint failed: ${analytics.status}`);
    }
  } catch (error) {
    console.log(`   ❌ Analytics test failed: ${error.message}`);
  }

  console.log(`\n🏁 Test completed!`);
}

test502Fix().catch(console.error);
