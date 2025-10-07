#!/usr/bin/env node

/**
 * 🧪 TEST SOP SUBMISSIONS ENDPOINT
 * 
 * Test the fixed SOP submissions endpoint
 */

const http = require('http');

function makeRequest(url, method = 'GET', data = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port || 80,
      path: urlObj.pathname + urlObj.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Test-Script',
        ...headers
      }
    };

    const req = http.request(options, (res) => {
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

async function testSOPSubmissions() {
  console.log('🧪 Testing SOP Submissions endpoint...\n');

  // First login to get token
  console.log('1. Logging in...');
  const loginResponse = await makeRequest('http://localhost:3001/api/auth/login', 'POST', {
    email: 'admin@albionlocker.cloud',
    password: 'admin123'
  });

  if (loginResponse.status !== 200) {
    console.log('❌ Login failed:', loginResponse.body.message);
    return;
  }

  const token = loginResponse.body.token;
  console.log('✅ Login successful\n');

  // Test SOP submissions
  console.log('2. Testing SOP submissions...');
  const submissionsResponse = await makeRequest('http://localhost:3001/api/sop-submissions', 'GET', null, {
    'Authorization': `Bearer ${token}`
  });

  console.log(`   Status: ${submissionsResponse.status}`);

  if (submissionsResponse.status === 200) {
    const submissions = submissionsResponse.body.data || [];
    console.log(`   ✅ SUCCESS! Found ${submissions.length} submissions`);
    
    if (submissions.length > 0) {
      console.log(`   📋 Sample submission:`);
      const sample = submissions[0];
      console.log(`      ID: ${sample._id}`);
      console.log(`      Status: ${sample.status}`);
      console.log(`      Submitted by: ${sample.submittedBy?.name || sample.submittedBy}`);
      console.log(`      Created: ${sample.createdAt}`);
    }
    
    console.log('\n🎉 SOP Submissions endpoint is working perfectly!');
    return true;
  } else {
    console.log(`   ❌ FAILED: ${submissionsResponse.body.message || 'Unknown error'}`);
    console.log(`   📋 Response:`, submissionsResponse.body);
    return false;
  }
}

testSOPSubmissions().catch(console.error);
