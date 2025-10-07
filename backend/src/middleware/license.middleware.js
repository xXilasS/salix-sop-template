/**
 * 🔐 LICENSE VALIDATION MIDDLEWARE
 * 
 * Validates client licenses and prevents unauthorized usage
 * Supports multiple licensing models: domain-locked, seat-based, time-based
 */

const { logger } = require('../utils/logger');

// License validation configuration
const LICENSE_CONFIG = {
  // License server URL (your central licensing server)
  LICENSE_SERVER: process.env.LICENSE_SERVER_URL || 'https://licenses.salixsop.com/api',
  
  // Grace period for license validation failures (in hours)
  GRACE_PERIOD_HOURS: parseInt(process.env.LICENSE_GRACE_PERIOD) || 24,
  
  // Cache license validation for performance (in minutes)
  CACHE_DURATION_MINUTES: parseInt(process.env.LICENSE_CACHE_DURATION) || 60
};

// In-memory license cache
let licenseCache = {
  data: null,
  timestamp: null,
  isValid: false
};

/**
 * Get license information from environment or cache
 */
function getLicenseInfo() {
  return {
    licenseKey: process.env.LICENSE_KEY,
    clientName: process.env.CLIENT_NAME,
    clientDomain: process.env.CLIENT_DOMAIN,
    maxUsers: parseInt(process.env.LICENSE_MAX_USERS) || 10,
    expiryDate: process.env.LICENSE_EXPIRY_DATE,
    features: (process.env.LICENSE_FEATURES || '').split(',').filter(f => f.trim())
  };
}

/**
 * Validate license key format
 */
function isValidLicenseFormat(licenseKey) {
  if (!licenseKey) return false;
  
  // Expected format: SALIX-CLIENT-YEAR-HASH
  // Example: SALIX-ALBION-2025-A1B2C3D4
  const licensePattern = /^SALIX-[A-Z0-9]+-\d{4}-[A-Z0-9]{8}$/;
  return licensePattern.test(licenseKey);
}

/**
 * Check if license is expired
 */
function isLicenseExpired(expiryDate) {
  if (!expiryDate) return false;
  
  const expiry = new Date(expiryDate);
  const now = new Date();
  
  return now > expiry;
}

/**
 * Validate domain restriction
 */
function isDomainAllowed(req, allowedDomain) {
  if (!allowedDomain) return true; // No domain restriction
  
  const requestDomain = req.get('host') || req.hostname;
  
  // Allow localhost for development
  if (requestDomain.includes('localhost') || requestDomain.includes('127.0.0.1')) {
    return process.env.NODE_ENV === 'development';
  }
  
  return requestDomain === allowedDomain || requestDomain.endsWith(`.${allowedDomain}`);
}

/**
 * Check if license cache is still valid
 */
function isCacheValid() {
  if (!licenseCache.timestamp) return false;
  
  const cacheAge = Date.now() - licenseCache.timestamp;
  const maxAge = LICENSE_CONFIG.CACHE_DURATION_MINUTES * 60 * 1000;
  
  return cacheAge < maxAge;
}

/**
 * Validate license with central server (future implementation)
 */
async function validateWithLicenseServer(licenseKey) {
  try {
    // TODO: Implement when you have a central license server
    // const response = await fetch(`${LICENSE_CONFIG.LICENSE_SERVER}/validate`, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ licenseKey, domain: process.env.CLIENT_DOMAIN })
    // });
    // return await response.json();
    
    // For now, return valid for properly formatted keys
    return {
      valid: isValidLicenseFormat(licenseKey),
      message: 'License validated locally'
    };
  } catch (error) {
    logger.error('License server validation failed:', error);
    return {
      valid: false,
      message: 'License server unavailable'
    };
  }
}

/**
 * Main license validation middleware
 */
const validateLicense = async (req, res, next) => {
  try {
    const licenseInfo = getLicenseInfo();
    
    // Skip validation in development if no license is configured
    if (process.env.NODE_ENV === 'development' && !licenseInfo.licenseKey) {
      console.log('🔓 Development mode: License validation skipped');
      return next();
    }
    
    // Check if we have cached validation
    if (isCacheValid() && licenseCache.isValid) {
      return next();
    }
    
    // Validate license key format
    if (!isValidLicenseFormat(licenseInfo.licenseKey)) {
      logger.error('Invalid license key format', { licenseKey: licenseInfo.licenseKey });
      return res.status(403).json({
        success: false,
        message: 'Invalid license key format',
        code: 'INVALID_LICENSE_FORMAT'
      });
    }
    
    // Check expiry date
    if (isLicenseExpired(licenseInfo.expiryDate)) {
      logger.error('License expired', { 
        expiryDate: licenseInfo.expiryDate,
        clientName: licenseInfo.clientName 
      });
      return res.status(403).json({
        success: false,
        message: 'License has expired. Please contact support to renew.',
        code: 'LICENSE_EXPIRED',
        expiryDate: licenseInfo.expiryDate
      });
    }
    
    // Check domain restriction
    if (!isDomainAllowed(req, licenseInfo.clientDomain)) {
      logger.error('Domain not allowed', { 
        requestDomain: req.get('host'),
        allowedDomain: licenseInfo.clientDomain 
      });
      return res.status(403).json({
        success: false,
        message: 'This license is not valid for this domain',
        code: 'DOMAIN_NOT_ALLOWED'
      });
    }
    
    // Validate with license server (optional)
    const serverValidation = await validateWithLicenseServer(licenseInfo.licenseKey);
    if (!serverValidation.valid) {
      logger.error('License server validation failed', serverValidation);
      
      // Check grace period
      const graceExpiry = new Date(Date.now() + LICENSE_CONFIG.GRACE_PERIOD_HOURS * 60 * 60 * 1000);
      if (licenseCache.timestamp && Date.now() - licenseCache.timestamp < LICENSE_CONFIG.GRACE_PERIOD_HOURS * 60 * 60 * 1000) {
        logger.warn('License validation failed, but within grace period');
        return next();
      }
      
      return res.status(403).json({
        success: false,
        message: 'License validation failed',
        code: 'LICENSE_VALIDATION_FAILED'
      });
    }
    
    // Update cache
    licenseCache = {
      data: licenseInfo,
      timestamp: Date.now(),
      isValid: true
    };
    
    // Add license info to request for use in other middleware
    req.license = licenseInfo;
    
    logger.info('License validated successfully', { 
      clientName: licenseInfo.clientName,
      licenseKey: licenseInfo.licenseKey.substring(0, 10) + '...' 
    });
    
    next();
    
  } catch (error) {
    logger.error('License validation error:', error);
    res.status(500).json({
      success: false,
      message: 'License validation system error',
      code: 'LICENSE_SYSTEM_ERROR'
    });
  }
};

/**
 * Get license status endpoint
 */
const getLicenseStatus = (req, res) => {
  const licenseInfo = getLicenseInfo();
  
  res.json({
    success: true,
    license: {
      clientName: licenseInfo.clientName,
      domain: licenseInfo.clientDomain,
      maxUsers: licenseInfo.maxUsers,
      features: licenseInfo.features,
      expiryDate: licenseInfo.expiryDate,
      isValid: licenseCache.isValid,
      lastValidated: licenseCache.timestamp ? new Date(licenseCache.timestamp).toISOString() : null
    }
  });
};

module.exports = {
  validateLicense,
  getLicenseStatus,
  getLicenseInfo
};
