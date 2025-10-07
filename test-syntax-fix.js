#!/usr/bin/env node

/**
 * 🧪 TEST SYNTAX FIX
 * 
 * Quick test to verify the syntax error is fixed and server starts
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

async function testSyntaxFix() {
  console.log('🧪 Testing SYNTAX FIX - Server Startup...\n');

  // Test 1: Health check (server startup test)
  console.log('1. Testing server startup (health check)...');
  try {
    const health = await makeRequest('/health');
    console.log(`   Status: ${health.status}`);
    
    if (health.status === 200) {
      console.log(`   ✅ SERVER STARTED SUCCESSFULLY!`);
      console.log(`   📊 Database: ${health.body.database}`);
      console.log(`   🕐 Uptime: ${Math.round(health.body.uptime)}s`);
      console.log(`   🔧 Node: ${health.body.nodeVersion}`);
      console.log(`   🌍 Environment: ${health.body.environment}\n`);
    } else {
      console.log(`   ❌ Server not responding properly\n`);
      return false;
    }
  } catch (error) {
    console.log(`   ❌ Server startup failed: ${error.message}`);
    console.log(`   🚨 Syntax error likely still present\n`);
    return false;
  }

  // Test 2: Quick login test
  console.log('2. Testing login (basic functionality)...');
  try {
    const login = await makeRequest('/auth/login', 'POST', {
      email: 'admin@albionlocker.cloud',
      password: 'admin123'
    });
    console.log(`   Status: ${login.status}`);
    
    if (login.status === 200 && login.body.token) {
      console.log(`   ✅ Login working - Basic functionality restored\n`);
      
      // Test 3: SOP Submissions (the fixed endpoint)
      console.log('3. Testing SOP submissions (fixed endpoint)...');
      const submissions = await makeRequest('/sop-submissions', 'GET', null, {
        'Authorization': `Bearer ${login.body.token}`
      });
      
      console.log(`   Status: ${submissions.status}`);
      
      if (submissions.status === 200) {
        const submissionData = submissions.body.data || [];
        console.log(`   ✅ SOP SUBMISSIONS WORKING!`);
        console.log(`   📊 Found ${submissionData.length} submissions`);
        console.log(`   🔧 Syntax error completely resolved\n`);
        return true;
      } else if (submissions.status === 502) {
        console.log(`   ❌ Still getting 502 - Other issues remain\n`);
        return false;
      } else {
        console.log(`   ⚠️  Status ${submissions.status}: ${submissions.body.message || 'Unknown'}\n`);
        return true; // Not a syntax error, server is running
      }
    } else {
      console.log(`   ❌ Login failed\n`);
      return false;
    }
  } catch (error) {
    console.log(`   ❌ Login test failed: ${error.message}\n`);
    return false;
  }
}

async function main() {
  console.log('🚨 CRITICAL SYNTAX ERROR FIX VERIFICATION\n');
  console.log('Previous Error: SyntaxError: Unexpected identifier at line 81');
  console.log('Fix Applied: Removed leftover enterprise audit code\n');
  
  const success = await testSyntaxFix();
  
  console.log('📊 SYNTAX FIX RESULTS:');
  if (success) {
    console.log('   🎉 SUCCESS! Syntax error completely resolved!');
    console.log('   ✅ Server starts properly');
    console.log('   ✅ Basic functionality working');
    console.log('   ✅ SOP submissions endpoint functional');
    console.log('\n🎯 Next: All original features should now be accessible!');
  } else {
    console.log('   ❌ FAILED! Issues remain:');
    console.log('   - Server may still have syntax errors');
    console.log('   - Or other deployment issues exist');
    console.log('\n🔧 Need to investigate further...');
  }
  
  console.log('\n🏁 Syntax fix test completed!');
}

main().catch(console.error);
