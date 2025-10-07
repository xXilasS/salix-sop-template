#!/usr/bin/env node

/**
 * 🔧 FIX TENANT ASSOCIATIONS
 * 
 * Fixes tenant associations to ensure all users can see submissions
 */

const mongoose = require('mongoose');
require('dotenv').config();

async function fixTenantAssociations() {
  try {
    console.log('🔗 Connecting to MongoDB Atlas...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB Atlas');

    // Import models
    const User = require('../src/models/User');
    const SOPSubmission = require('../src/models/SOPSubmission');
    const Tenant = require('../src/models/Tenant');

    // Get all tenants
    const tenants = await Tenant.find();
    console.log('\n🏢 Available tenants:');
    tenants.forEach(tenant => {
      console.log(`  - ${tenant.companyName} (${tenant.subdomain}) - ID: ${tenant._id}`);
    });

    // Get the main tenant (the one with submissions)
    const mainTenant = tenants.find(t => t.subdomain === 'default' || t.companyName === 'Salix SOP System');
    if (!mainTenant) {
      console.error('❌ Could not find main tenant');
      return;
    }

    console.log(`\n🎯 Using main tenant: ${mainTenant.companyName} (${mainTenant._id})`);

    // Update all users to have the main tenant
    console.log('\n👤 Updating user tenant associations...');
    const users = await User.find();
    
    for (const user of users) {
      console.log(`\n📋 User: ${user.name} (${user.email})`);
      console.log(`   Current tenant: ${user.tenant || 'None'}`);
      
      if (!user.tenant || user.tenant.toString() !== mainTenant._id.toString()) {
        user.tenant = mainTenant._id;
        await user.save();
        console.log(`   ✅ Updated tenant to: ${mainTenant._id}`);
      } else {
        console.log(`   ✅ Tenant already correct`);
      }
    }

    // Update all submissions to have the main tenant
    console.log('\n📝 Updating submission tenant associations...');
    const submissions = await SOPSubmission.find();
    
    for (const submission of submissions) {
      console.log(`\n📄 Submission: ${submission._id}`);
      console.log(`   Current tenant: ${submission.tenant || 'None'}`);
      
      if (!submission.tenant || submission.tenant.toString() !== mainTenant._id.toString()) {
        submission.tenant = mainTenant._id;
        await submission.save();
        console.log(`   ✅ Updated tenant to: ${mainTenant._id}`);
      } else {
        console.log(`   ✅ Tenant already correct`);
      }
    }

    // Test the query after fixes
    console.log('\n🧪 Testing queries after fixes...');
    
    for (const user of users) {
      console.log(`\n👤 Testing for user: ${user.name}`);
      
      const query = {};
      if (user.tenant) {
        query.tenant = user.tenant;
      }
      
      const userSubmissions = await SOPSubmission.find(query);
      console.log(`   Found ${userSubmissions.length} submissions with tenant filter`);
      
      // Also test without tenant filter (for comparison)
      const allSubmissions = await SOPSubmission.find();
      console.log(`   Total submissions in database: ${allSubmissions.length}`);
    }

    console.log('\n✅ Tenant associations fixed!');
    console.log('🚀 Users should now be able to see submissions in Railway deployment');

  } catch (error) {
    console.error('❌ Error fixing tenant associations:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

fixTenantAssociations();
