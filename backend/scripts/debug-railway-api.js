#!/usr/bin/env node

/**
 * 🐛 DEBUG RAILWAY API
 * 
 * Tests the actual API endpoints that Railway is using
 */

const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
require('dotenv').config();

async function debugRailwayAPI() {
  try {
    console.log('🔗 Connecting to MongoDB Atlas...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB Atlas');

    // Import models
    const User = require('../src/models/User');
    const SOPSubmission = require('../src/models/SOPSubmission');
    const Role = require('../src/models/Role');

    // Test each user's API access
    const users = await User.find().populate('role');
    
    for (const user of users) {
      console.log(`\n🧪 Testing API for user: ${user.name} (${user.email})`);
      
      // Generate a JWT token for this user (like the frontend would have)
      const token = jwt.sign(
        { 
          userId: user._id,
          email: user.email,
          role: user.role?.name || user.legacyRole || 'admin'
        },
        process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production',
        { expiresIn: '24h' }
      );
      
      console.log(`   Token generated: ${token.substring(0, 50)}...`);
      
      // Simulate the controller logic
      const req = {
        user: {
          _id: user._id,
          email: user.email,
          role: user.role,
          legacyRole: user.legacyRole,
          tenant: user.tenant,
          locations: user.locations
        },
        query: {} // No filters
      };
      
      // Build query exactly like the controller does
      const query = {};
      
      // Multi-tenant isolation
      if (req.user.tenant) {
        query.tenant = req.user.tenant;
        console.log(`   Tenant filter: ${req.user.tenant}`);
      }
      
      // Access control logic
      const userRole = req.user.role?.name || req.user.legacyRole || req.user.role;
      console.log(`   Resolved role: ${userRole}`);
      
      if (userRole === 'qa') {
        console.log('   Access: QA Team Collaborative');
        if (req.user.locations && req.user.locations.length > 0) {
          const userLocationIds = req.user.locations.map(loc => loc.location);
          query.location = { $in: userLocationIds };
          console.log(`   Location filter: ${userLocationIds}`);
        }
      } else if (userRole === 'usda') {
        console.log('   Access: USDA Inspector');
        query.status = { $in: ['submitted', 'in-review', 'approved', 'rejected'] };
      } else if (['supervisor', 'manager', 'admin'].includes(userRole)) {
        console.log('   Access: Full Access (Admin/Manager/Supervisor)');
      } else {
        console.log('   Access: Restricted (Own submissions only)');
        query.submittedBy = req.user._id;
      }
      
      console.log(`   Final query: ${JSON.stringify(query, null, 2)}`);
      
      // Execute the query (without populate to avoid schema issues)
      const submissions = await SOPSubmission.find(query)
        .sort({ createdAt: -1 })
        .limit(10);
      
      console.log(`   ✅ Found ${submissions.length} submissions`);
      
      if (submissions.length > 0) {
        submissions.forEach((sub, index) => {
          console.log(`     ${index + 1}. Template: ${sub.template} - Status: ${sub.status} - By: ${sub.submittedBy}`);
        });
      } else {
        console.log('     ❌ No submissions found - this explains the empty list!');
        
        // Debug: Check what would happen without tenant filter
        const queryWithoutTenant = { ...query };
        delete queryWithoutTenant.tenant;
        const submissionsWithoutTenant = await SOPSubmission.find(queryWithoutTenant);
        console.log(`     🔍 Without tenant filter: ${submissionsWithoutTenant.length} submissions`);
        
        // Debug: Check what would happen with no filters at all
        const allSubmissions = await SOPSubmission.find();
        console.log(`     🔍 Total in database: ${allSubmissions.length} submissions`);
      }
    }

    // Test the users API for Team Messenger
    console.log('\n👥 Testing Users API for Team Messenger...');
    const allUsers = await User.find({ isActive: { $ne: false } })
      .select('name email role legacyRole status lastSeen department avatar');
    
    console.log(`Found ${allUsers.length} active users:`);
    allUsers.forEach(user => {
      const role = user.legacyRole || 'unknown';
      console.log(`  - ${user.name} (${user.email}) - Role: ${role}`);
    });

  } catch (error) {
    console.error('❌ Error debugging API:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

debugRailwayAPI();
