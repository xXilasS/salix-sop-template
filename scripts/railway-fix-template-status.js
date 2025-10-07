#!/usr/bin/env node

/**
 * Railway Template Status Fix
 * 
 * This script can be run on Railway to fix the Meat Processing template status.
 * It's designed to work in the Railway environment with their MongoDB setup.
 */

const mongoose = require('mongoose');

// Define the SOPTemplate schema inline (since we can't import from backend in Railway)
const SOPTemplateSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    required: true,
    maxlength: 1000
  },
  documentNumber: {
    type: String,
    required: true,
    unique: true
  },
  version: {
    type: Number,
    default: 1
  },
  category: {
    type: String,
    enum: ['sanitation', 'haccp', 'receiving', 'processing', 'packaging', 'shipping', 'other'],
    default: 'other'
  },
  formType: {
    type: String,
    enum: ['standard', 'table', 'grid', 'dynamic', 'complex'],
    default: 'standard'
  },
  sections: [mongoose.Schema.Types.Mixed],
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvalDate: Date,
  effectiveDate: Date,
  expirationDate: Date,
  reviewFrequency: {
    type: String,
    enum: ['daily', 'weekly', 'monthly', 'quarterly', 'annually', 'as-needed'],
    default: 'as-needed'
  },
  reviewDueDate: Date,
  originalHtmlTemplate: String,
  style: mongoose.Schema.Types.Mixed,
  metadata: mongoose.Schema.Types.Mixed,
  usda: {
    required: {
      type: Boolean,
      default: true
    },
    regulationReference: String,
    complianceNotes: String
  }
}, {
  timestamps: true
});

const SOPTemplate = mongoose.model('SOPTemplate', SOPTemplateSchema);

async function fixTemplateStatus() {
  try {
    // Use Railway's MongoDB URI from environment
    const mongoUri = process.env.MONGO_URI || process.env.DATABASE_URL;
    
    if (!mongoUri) {
      throw new Error('No MongoDB URI found in environment variables');
    }

    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB');

    // Find all templates
    console.log('\n📋 Current SOP Templates:');
    const allTemplates = await SOPTemplate.find({}).select('title isActive _id documentNumber');
    
    console.log(`Found ${allTemplates.length} templates:`);
    allTemplates.forEach(template => {
      const status = template.isActive ? '✅ ACTIVE' : '❌ INACTIVE';
      console.log(`- ${template.title} (${template.documentNumber}): ${status}`);
    });

    // Find templates that might be the "Meat Processing" template
    const possibleMeatProcessingTemplates = await SOPTemplate.find({
      $or: [
        { title: { $regex: /meat processing/i } },
        { title: { $regex: /sop check/i } },
        { documentNumber: { $regex: /sop.*1/i } }
      ]
    });

    console.log(`\n🔍 Found ${possibleMeatProcessingTemplates.length} possible Meat Processing templates:`);
    
    for (const template of possibleMeatProcessingTemplates) {
      console.log(`\n🎯 Template: ${template.title}`);
      console.log(`   Document Number: ${template.documentNumber}`);
      console.log(`   Current isActive: ${template.isActive}`);
      console.log(`   ID: ${template._id}`);

      if (template.isActive === false) {
        console.log('   🔧 Updating to isActive: true...');
        
        await SOPTemplate.findByIdAndUpdate(
          template._id,
          { isActive: true },
          { new: true }
        );

        console.log('   ✅ Updated successfully');
      } else {
        console.log('   ✅ Already active');
      }
    }

    // Also ensure ALL templates are active (since they should all be approved)
    console.log('\n🔧 Ensuring all templates are active...');
    const updateResult = await SOPTemplate.updateMany(
      { isActive: { $ne: true } },
      { isActive: true }
    );

    console.log(`✅ Updated ${updateResult.modifiedCount} templates to active status`);

    // Final verification
    console.log('\n📋 Final Template Status:');
    const finalTemplates = await SOPTemplate.find({}).select('title isActive _id');
    
    finalTemplates.forEach(template => {
      const status = template.isActive ? '✅ ACTIVE' : '❌ INACTIVE';
      console.log(`- ${template.title}: ${status}`);
    });

  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

// Run the script
fixTemplateStatus()
  .then(() => {
    console.log('\n🎉 Template status fix completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Script failed:', error);
    process.exit(1);
  });
