/**
 * 🔐 LICENSE MANAGEMENT ROUTES
 * 
 * API endpoints for license validation and client configuration
 */

const express = require('express');
const router = express.Router();
const { getLicenseStatus } = require('../middleware/license.middleware');
const { getClientConfigEndpoint } = require('../config/client.config');
const { protect } = require('../middleware/auth');

/**
 * @desc    Get license status
 * @route   GET /api/license/status
 * @access  Private (Admin only)
 */
router.get('/status', protect, (req, res) => {
  try {
    // Only allow admins to view license status
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }

    getLicenseStatus(req, res);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'License status error',
      error: error.message
    });
  }
});

/**
 * @desc    Get client configuration and branding
 * @route   GET /api/license/config
 * @access  Public (needed for branding before login)
 */
router.get('/config', getClientConfigEndpoint);

/**
 * @desc    Validate license key
 * @route   POST /api/license/validate
 * @access  Private (Admin only)
 */
router.post('/validate', protect, async (req, res) => {
  try {
    // Only allow admins to validate licenses
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }
    
    const { licenseKey } = req.body;
    
    if (!licenseKey) {
      return res.status(400).json({
        success: false,
        message: 'License key is required'
      });
    }
    
    // Basic format validation
    const licensePattern = /^SALIX-[A-Z0-9]+-\d{4}-[A-Z0-9]{8}$/;
    const isValidFormat = licensePattern.test(licenseKey);
    
    if (!isValidFormat) {
      return res.status(400).json({
        success: false,
        message: 'Invalid license key format',
        expectedFormat: 'SALIX-CLIENT-YEAR-HASH (e.g., SALIX-ALBION-2025-A1B2C3D4)'
      });
    }
    
    // TODO: Add server-side validation when license server is implemented
    
    res.json({
      success: true,
      message: 'License key format is valid',
      licenseKey: licenseKey.substring(0, 15) + '...',
      validFormat: true
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'License validation failed',
      error: error.message
    });
  }
});

/**
 * @desc    Get license usage statistics
 * @route   GET /api/license/usage
 * @access  Private (Admin only)
 */
router.get('/usage', protect, async (req, res) => {
  try {
    // Only allow admins to view usage stats
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }
    
    // Import models here to avoid circular dependencies
    const User = require('../models/User');
    const SOPSubmission = require('../models/SOPSubmission');
    const SOPTemplate = require('../models/SOPTemplate');
    
    // Get current usage statistics
    const [userCount, submissionCount, templateCount] = await Promise.all([
      User.countDocuments(),
      SOPSubmission.countDocuments(),
      SOPTemplate.countDocuments()
    ]);
    
    // Get license limits
    const clientConfig = req.clientConfig || {};
    const limits = clientConfig.limits || {};
    
    const usage = {
      users: {
        current: userCount,
        limit: limits.maxUsers || 10,
        percentage: Math.round((userCount / (limits.maxUsers || 10)) * 100)
      },
      submissions: {
        current: submissionCount,
        limit: limits.maxSubmissions || 1000,
        percentage: Math.round((submissionCount / (limits.maxSubmissions || 1000)) * 100)
      },
      templates: {
        current: templateCount,
        limit: limits.maxTemplates || 50,
        percentage: Math.round((templateCount / (limits.maxTemplates || 50)) * 100)
      }
    };
    
    // Check for any limits being exceeded
    const warnings = [];
    if (usage.users.percentage > 90) warnings.push('User limit nearly reached');
    if (usage.submissions.percentage > 90) warnings.push('Submission limit nearly reached');
    if (usage.templates.percentage > 90) warnings.push('Template limit nearly reached');
    
    res.json({
      success: true,
      usage,
      warnings,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get usage statistics',
      error: error.message
    });
  }
});

module.exports = router;
