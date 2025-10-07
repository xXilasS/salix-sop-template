#!/usr/bin/env node

/**
 * 🧪 TEST SUBMISSIONS API
 * 
 * Tests the SOP submissions API to debug why submissions aren't showing in Railway
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function testSubmissionsAPI() {
  try {
    console.log('🔗 Connecting to MongoDB Atlas...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB Atlas');

    // Import models
    const User = require('../src/models/User');
    const SOPSubmission = require('../src/models/SOPSubmission');
    const Role = require('../src/models/Role');

    // Check users and their roles
    console.log('\n👤 Checking users and roles...');
    const users = await User.find().populate('role');
    
    for (const user of users) {
      console.log(`\n📋 User: ${user.name} (${user.email})`);
      console.log(`   Role ID: ${user.role}`);
      console.log(`   Legacy Role: ${user.legacyRole}`);
      
      // Check what role this resolves to
      const userRole = user.role?.name || user.legacyRole || user.role;
      console.log(`   Resolved Role: ${userRole}`);
      
      // Test the query logic from the controller
      const query = {};
      
      // Multi-tenant isolation
      if (user.tenant) {
        query.tenant = user.tenant;
        console.log(`   Tenant Filter: ${user.tenant}`);
      }
      
      // Role-based access control
      if (userRole === 'qa') {
        console.log('   Access Level: QA Team Collaborative Access');
        if (user.locations && user.locations.length > 0) {
          const userLocationIds = user.locations.map(loc => loc.location);
          query.location = { $in: userLocationIds };
          console.log(`   Location Filter: ${userLocationIds}`);
        }
      } else if (userRole === 'usda') {
        console.log('   Access Level: USDA Inspector');
        query.status = { $in: ['submitted', 'in-review', 'approved', 'rejected'] };
      } else if (['supervisor', 'manager', 'admin'].includes(userRole)) {
        console.log('   Access Level: Full Access (Supervisor/Manager/Admin)');
      } else {
        console.log('   Access Level: Restricted (Own submissions only)');
        query.submittedBy = user._id;
      }
      
      console.log(`   Query: ${JSON.stringify(query, null, 2)}`);
      
      // Test the actual query
      const submissions = await SOPSubmission.find(query).limit(5);
      console.log(`   Found Submissions: ${submissions.length}`);
      
      if (submissions.length > 0) {
        submissions.forEach((sub, index) => {
          console.log(`     ${index + 1}. Status: ${sub.status}, Submitter: ${sub.submittedBy}`);
        });
      }
    }

    // Check all submissions in database
    console.log('\n📝 All submissions in database:');
    const allSubmissions = await SOPSubmission.find().populate('submittedBy', 'name email');
    console.log(`Total submissions: ${allSubmissions.length}`);
    
    allSubmissions.forEach((sub, index) => {
      console.log(`  ${index + 1}. Status: ${sub.status}, Submitter: ${sub.submittedBy?.name || 'Unknown'}, Tenant: ${sub.tenant || 'None'}`);
    });

    // Check roles collection
    console.log('\n🎭 Checking roles...');
    const roles = await Role.find();
    console.log(`Total roles: ${roles.length}`);
    roles.forEach(role => {
      console.log(`  - ${role.name}: ${role.description}`);
    });

  } catch (error) {
    console.error('❌ Error testing API:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

testSubmissionsAPI();
