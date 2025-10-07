#!/usr/bin/env node

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function resetUserPasswords() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');
    
    const User = require('../src/models/User');
    
    // Reset all user passwords to 'admin123'
    const users = await User.find();
    
    console.log('🔧 Resetting passwords for all users to: admin123\n');
    
    for (const user of users) {
      const hashedPassword = await bcrypt.hash('admin123', 12);
      await User.findByIdAndUpdate(user._id, { password: hashedPassword });
      console.log(`✅ Reset password for: ${user.name} (${user.email})`);
    }
    
    console.log('\n🎯 All users can now log in with password: admin123');
    console.log('\nYour login credentials:');
    for (const user of users) {
      console.log(`   ${user.email} / admin123`);
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

resetUserPasswords();
