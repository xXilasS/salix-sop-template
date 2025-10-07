#!/usr/bin/env node

/**
 * 🧪 TEST SUBMISSIONS CONTROLLER
 * 
 * Test the submissions endpoint directly
 */

require('dotenv').config();
const mongoose = require('mongoose');
const SOPSubmission = require('./src/models/SOPSubmission');
const User = require('./src/models/User');

async function testSubmissions() {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Test the exact query that the controller uses
    console.log('\n🧪 Testing submissions query...');
    
    // Simulate a user (admin user from our test)
    const user = await User.findOne({ email: 'admin@albionlocker.cloud' }).populate('role');
    console.log('👤 Test user:', user.name, user.email);
    console.log('🔑 User role:', user.role?.name || user.legacyRole);
    console.log('🏢 User tenant:', user.tenant);

    // Build query like the controller does
    const query = {};
    
    // Multi-tenant isolation
    if (user.tenant) {
      query.tenant = user.tenant;
    }
    
    // Access control
    const userRole = user.role?.name || user.legacyRole || user.role;
    console.log('🔍 Resolved role:', userRole);
    
    if (userRole === 'qa') {
      if (user.locations && user.locations.length > 0) {
        const userLocationIds = user.locations.map(loc => loc.location);
        query.location = { $in: userLocationIds };
      }
    } else if (userRole === 'usda') {
      query.status = { $in: ['submitted', 'in-review', 'approved', 'rejected'] };
    } else if (['supervisor', 'manager', 'admin'].includes(userRole)) {
      // No additional restrictions
    } else {
      query.submittedBy = user._id;
    }
    
    console.log('📋 Final query:', JSON.stringify(query, null, 2));

    // Test simple find first
    console.log('\n1. Testing simple find...');
    const simpleSubmissions = await SOPSubmission.find(query).limit(5);
    console.log(`✅ Simple find: ${simpleSubmissions.length} submissions`);

    // Test with basic populate
    console.log('\n2. Testing with populate...');
    const populatedSubmissions = await SOPSubmission.find(query)
      .populate('template', 'title documentNumber version category')
      .populate('submittedBy', 'name email')
      .limit(5);
    console.log(`✅ Populated find: ${populatedSubmissions.length} submissions`);

    // Test aggregation pipeline (the one that might be failing)
    console.log('\n3. Testing aggregation pipeline...');
    const pipeline = [
      { $match: query },
      {
        $lookup: {
          from: 'soptemplates',
          localField: 'template',
          foreignField: '_id',
          as: 'template',
          pipeline: [
            { $project: { title: 1, documentNumber: 1, version: 1, category: 1 } }
          ]
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: 'submittedBy',
          foreignField: '_id',
          as: 'submittedBy',
          pipeline: [
            { $project: { name: 1, email: 1 } }
          ]
        }
      },
      { $limit: 5 }
    ];

    const aggregatedSubmissions = await SOPSubmission.aggregate(pipeline);
    console.log(`✅ Aggregation: ${aggregatedSubmissions.length} submissions`);

    // Show sample data
    if (aggregatedSubmissions.length > 0) {
      console.log('\n📄 Sample submission:');
      const sample = aggregatedSubmissions[0];
      console.log('- ID:', sample._id);
      console.log('- Status:', sample.status);
      console.log('- Template:', sample.template?.[0]?.title || 'No template');
      console.log('- Submitted by:', sample.submittedBy?.[0]?.name || 'No submitter');
    }

  } catch (error) {
    console.error('❌ Error testing submissions:', error);
    console.error('Stack:', error.stack);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

testSubmissions();
