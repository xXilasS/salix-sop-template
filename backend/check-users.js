#!/usr/bin/env node

/**
 * 🔍 CHECK EXISTING USERS IN DATABASE
 * 
 * This script will show all users in the database with their emails and roles
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config({ path: './.env' });

// Import User model
const User = require('./src/models/User');

async function checkUsers() {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    console.log('\n👥 Checking existing users...');
    
    // Get all users
    const users = await User.find({}).select('name email role legacyRole isActive createdAt');
    
    if (users.length === 0) {
      console.log('❌ No users found in database!');
      console.log('🔧 Need to create admin user...');
    } else {
      console.log(`✅ Found ${users.length} users:`);
      console.log('\n📋 User List:');
      
      users.forEach((user, index) => {
        console.log(`\n${index + 1}. ${user.name || 'No Name'}`);
        console.log(`   📧 Email: ${user.email}`);
        console.log(`   🔑 Role: ${user.role || user.legacyRole || 'No Role'}`);
        console.log(`   ✅ Active: ${user.isActive !== false ? 'Yes' : 'No'}`);
        console.log(`   📅 Created: ${user.createdAt ? user.createdAt.toLocaleDateString() : 'Unknown'}`);
      });
      
      // Find admin users
      const adminUsers = users.filter(user => 
        user.role === 'admin' || 
        user.legacyRole === 'admin' || 
        user.email.includes('admin')
      );
      
      if (adminUsers.length > 0) {
        console.log('\n🔑 ADMIN USERS FOUND:');
        adminUsers.forEach(admin => {
          console.log(`   📧 ${admin.email} (${admin.role || admin.legacyRole})`);
        });
        console.log('\n💡 Try logging in with one of these admin emails and password "admin123"');
      } else {
        console.log('\n❌ No admin users found!');
        console.log('🔧 Need to create admin user...');
      }
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

checkUsers();
