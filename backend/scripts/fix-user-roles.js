#!/usr/bin/env node

/**
 * 🔧 FIX USER ROLES
 * 
 * Fixes the undefined roles for your users
 */

const mongoose = require('mongoose');
require('dotenv').config();

async function fixUserRoles() {
  try {
    console.log('🔗 Connecting to MongoDB Atlas...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB Atlas');

    const User = require('../src/models/User');
    const Role = require('../src/models/Role');

    // Get the existing role
    const adminRole = await Role.findOne();
    console.log('📋 Found role:', adminRole);

    if (!adminRole) {
      console.log('❌ No roles found in database');
      return;
    }

    // Update users with undefined roles
    const usersToUpdate = await User.find({ 
      $or: [
        { role: { $exists: false } },
        { role: undefined },
        { role: null }
      ]
    });

    console.log(`🔧 Found ${usersToUpdate.length} users with undefined roles:`);
    
    for (const user of usersToUpdate) {
      console.log(`  - ${user.name} (${user.email})`);
      
      // Set role based on email or legacy role
      let roleToAssign = adminRole._id;
      
      if (user.legacyRole === 'admin' || user.email.includes('admin')) {
        roleToAssign = adminRole._id;
      }
      
      await User.findByIdAndUpdate(user._id, { 
        role: roleToAssign,
        legacyRole: user.legacyRole || 'admin'
      });
      
      console.log(`    ✅ Updated ${user.name} with role: ${roleToAssign}`);
    }

    // Verify the fix
    console.log('\n🔍 Verifying users after fix:');
    const allUsers = await User.find().populate('role');
    
    for (const user of allUsers) {
      console.log(`  - ${user.name} (${user.email})`);
      console.log(`    Role: ${user.role ? user.role.name : 'UNDEFINED'}`);
      console.log(`    Legacy Role: ${user.legacyRole}`);
    }

  } catch (error) {
    console.error('❌ Error fixing user roles:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

fixUserRoles();
