#!/usr/bin/env node

/**
 * Fix Meat Processing Template Status
 * 
 * This script finds the "Meat Processing" template and sets its isActive status to true
 * so it shows as "Approved" instead of "Draft" in the SOP Forms interface.
 */

const mongoose = require('mongoose');
require('dotenv').config();

// Import the SOPTemplate model
const SOPTemplate = require('../backend/src/models/SOPTemplate');

async function fixMeatProcessingTemplateStatus() {
  try {
    // Connect to MongoDB
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Find all templates to see their current status
    console.log('\n📋 Current SOP Templates:');
    const allTemplates = await SOPTemplate.find({}).select('title isActive _id');
    
    allTemplates.forEach(template => {
      console.log(`- ${template.title}: isActive=${template.isActive} (ID: ${template._id})`);
    });

    // Find the Meat Processing template specifically
    const meatProcessingTemplate = await SOPTemplate.findOne({
      title: { $regex: /meat processing/i }
    });

    if (!meatProcessingTemplate) {
      console.log('\n❌ Meat Processing template not found');
      return;
    }

    console.log(`\n🎯 Found Meat Processing template:`);
    console.log(`   Title: ${meatProcessingTemplate.title}`);
    console.log(`   Current isActive: ${meatProcessingTemplate.isActive}`);
    console.log(`   ID: ${meatProcessingTemplate._id}`);

    // Update the template to be active
    if (meatProcessingTemplate.isActive === false) {
      console.log('\n🔧 Updating Meat Processing template to isActive: true...');
      
      const result = await SOPTemplate.findByIdAndUpdate(
        meatProcessingTemplate._id,
        { isActive: true },
        { new: true }
      );

      console.log('✅ Successfully updated Meat Processing template');
      console.log(`   New isActive status: ${result.isActive}`);
    } else {
      console.log('\n✅ Meat Processing template is already active');
    }

    // Verify the change
    console.log('\n📋 Updated SOP Templates:');
    const updatedTemplates = await SOPTemplate.find({}).select('title isActive _id');
    
    updatedTemplates.forEach(template => {
      const status = template.isActive ? '✅ ACTIVE' : '❌ INACTIVE';
      console.log(`- ${template.title}: ${status}`);
    });

  } catch (error) {
    console.error('❌ Error fixing template status:', error);
  } finally {
    // Close the connection
    await mongoose.connection.close();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

// Run the script
if (require.main === module) {
  fixMeatProcessingTemplateStatus()
    .then(() => {
      console.log('\n🎉 Script completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Script failed:', error);
      process.exit(1);
    });
}

module.exports = { fixMeatProcessingTemplateStatus };
