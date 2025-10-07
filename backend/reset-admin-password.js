#!/usr/bin/env node

/**
 * 🔧 RESET ADMIN PASSWORD
 * 
 * This script will reset the admin password to "admin123"
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Import User model
const User = require('./src/models/User');

async function resetAdminPassword() {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    console.log('\n🔧 Resetting admin passwords...');
    
    // Set the new password (let the model hash it automatically)
    const newPassword = 'admin123';

    // Update all admin users
    const adminEmails = [
      'admin@albionlocker.cloud',
      'admin@albionlocker.com',
      'systems@albioncloud.com'
    ];

    for (const email of adminEmails) {
      const user = await User.findOne({ email });
      if (user) {
        // Set plain password - the pre('save') middleware will hash it
        user.password = newPassword;
        await user.save();
        console.log(`✅ Reset password for: ${email}`);
      } else {
        console.log(`❌ User not found: ${email}`);
      }
    }
    
    console.log('\n🎯 All admin passwords reset to: admin123');
    console.log('\n🔑 Try logging in with:');
    console.log('   📧 admin@albionlocker.cloud');
    console.log('   🔑 admin123');
    console.log('\n   OR');
    console.log('   📧 admin@albionlocker.com');
    console.log('   🔑 admin123');

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

resetAdminPassword();
