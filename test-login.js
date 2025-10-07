#!/usr/bin/env node

/**
 * 🧪 TEST LOGIN DIRECTLY
 * 
 * Test login directly to the local backend
 */

const https = require('https');
const http = require('http');

function makeRequest(url, method = 'GET', data = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const isHttps = urlObj.protocol === 'https:';
    const client = isHttps ? https : http;
    
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port || (isHttps ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Test-Script',
        ...headers
      }
    };

    const req = client.request(options, (res) => {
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

async function testLogin() {
  console.log('🧪 Testing login to local backend...\n');

  const credentials = [
    { email: 'admin@albionlocker.cloud', password: 'admin123' },
    { email: 'admin@albionlocker.com', password: 'admin123' },
    { email: 'systems@albioncloud.com', password: 'admin123' }
  ];

  for (const cred of credentials) {
    console.log(`🔑 Testing: ${cred.email}`);
    
    try {
      const response = await makeRequest('http://localhost:3001/api/auth/login', 'POST', cred);
      
      console.log(`   Status: ${response.status}`);
      
      if (response.status === 200) {
        console.log(`   ✅ LOGIN SUCCESS!`);
        console.log(`   👤 User: ${response.body.user.name}`);
        console.log(`   🔑 Role: ${response.body.user.role}`);
        console.log(`   🎫 Token: ${response.body.token ? 'Generated' : 'Missing'}`);
        console.log(`\n🎯 USE THESE CREDENTIALS IN THE FRONTEND:`);
        console.log(`   📧 Email: ${cred.email}`);
        console.log(`   🔑 Password: ${cred.password}\n`);
        return true;
      } else {
        console.log(`   ❌ Failed: ${response.body.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`);
    }
    
    console.log('');
  }
  
  return false;
}

testLogin().then(success => {
  if (!success) {
    console.log('❌ All login attempts failed!');
    console.log('🔧 There might be an issue with the password hashing or user data.');
  }
}).catch(console.error);
