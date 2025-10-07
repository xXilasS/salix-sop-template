#!/usr/bin/env node

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function testUserLogin() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');
    
    const User = require('../src/models/User');
    
    // Test each user
    const testCredentials = [
      { email: 'admin@albionlocker.cloud', password: 'admin123' },
      { email: 'admin@albionlocker.com', password: 'admin123' },
      { email: 'systems@albioncloud.com', password: 'admin123' }
    ];
    
    console.log('\n🔐 Testing user login credentials:\n');
    
    for (const cred of testCredentials) {
      const user = await User.findOne({ email: cred.email }).select('+password');

      if (!user) {
        console.log(`❌ ${cred.email}: User not found`);
        continue;
      }

      console.log(`👤 ${user.name} (${user.email}):`);
      console.log(`   Role ID: ${user.role || 'NO ROLE'}`);
      console.log(`   Legacy Role: ${user.legacyRole || 'NO LEGACY ROLE'}`);
      console.log(`   Active: ${user.isActive}`);

      // Test password
      const isValidPassword = await bcrypt.compare(cred.password, user.password);
      console.log(`   Password test: ${isValidPassword ? '✅ VALID' : '❌ INVALID'}`);
      console.log('');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

testUserLogin();
