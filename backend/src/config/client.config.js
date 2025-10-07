/**
 * 🎨 CLIENT BRANDING CONFIGURATION
 * 
 * Manages client-specific branding, features, and customizations
 * Each client instance can have unique branding and feature sets
 */

/**
 * Get client configuration from environment variables
 */
function getClientConfig() {
  return {
    // Client Identity
    clientName: process.env.CLIENT_NAME || 'Salix SOP Client',
    clientId: process.env.CLIENT_ID || 'default-client',
    clientDomain: process.env.CLIENT_DOMAIN || 'localhost',
    
    // Branding
    branding: {
      companyName: process.env.BRAND_COMPANY_NAME || process.env.CLIENT_NAME || 'Salix SOP',
      logoUrl: process.env.BRAND_LOGO_URL || '/assets/default-logo.png',
      primaryColor: process.env.BRAND_PRIMARY_COLOR || '#2563eb',
      secondaryColor: process.env.BRAND_SECONDARY_COLOR || '#64748b',
      accentColor: process.env.BRAND_ACCENT_COLOR || '#059669',
      favicon: process.env.BRAND_FAVICON || '/favicon.ico',
      
      // Custom CSS/Styling
      customCss: process.env.BRAND_CUSTOM_CSS || '',
      fontFamily: process.env.BRAND_FONT_FAMILY || 'Inter, system-ui, sans-serif'
    },
    
    // Feature Flags (what features this client has access to)
    features: {
      // Core Features
      sopSubmissions: parseBool(process.env.FEATURE_SOP_SUBMISSIONS, true),
      sopTemplates: parseBool(process.env.FEATURE_SOP_TEMPLATES, true),
      userManagement: parseBool(process.env.FEATURE_USER_MANAGEMENT, true),
      
      // Advanced Features
      messaging: parseBool(process.env.FEATURE_MESSAGING, true),
      notifications: parseBool(process.env.FEATURE_NOTIFICATIONS, true),
      analytics: parseBool(process.env.FEATURE_ANALYTICS, false),
      reporting: parseBool(process.env.FEATURE_REPORTING, true),
      
      // Premium Features
      offlineMode: parseBool(process.env.FEATURE_OFFLINE_MODE, false),
      iotIntegration: parseBool(process.env.FEATURE_IOT_INTEGRATION, false),
      aiInsights: parseBool(process.env.FEATURE_AI_INSIGHTS, false),
      customBranding: parseBool(process.env.FEATURE_CUSTOM_BRANDING, false),
      
      // Export Features
      pdfExport: parseBool(process.env.FEATURE_PDF_EXPORT, true),
      excelExport: parseBool(process.env.FEATURE_EXCEL_EXPORT, true),
      csvExport: parseBool(process.env.FEATURE_CSV_EXPORT, true),
      
      // Integration Features
      webhooks: parseBool(process.env.FEATURE_WEBHOOKS, false),
      apiAccess: parseBool(process.env.FEATURE_API_ACCESS, false),
      sso: parseBool(process.env.FEATURE_SSO, false)
    },
    
    // Limits and Quotas
    limits: {
      maxUsers: parseInt(process.env.LIMIT_MAX_USERS) || 10,
      maxSubmissions: parseInt(process.env.LIMIT_MAX_SUBMISSIONS) || 1000,
      maxTemplates: parseInt(process.env.LIMIT_MAX_TEMPLATES) || 50,
      maxFileSize: parseInt(process.env.LIMIT_MAX_FILE_SIZE) || 10485760, // 10MB
      maxStorageGB: parseInt(process.env.LIMIT_MAX_STORAGE_GB) || 5
    },
    
    // Contact and Support
    support: {
      email: process.env.SUPPORT_EMAIL || 'support@salixsop.com',
      phone: process.env.SUPPORT_PHONE || '',
      website: process.env.SUPPORT_WEBSITE || 'https://salixsop.com',
      documentation: process.env.SUPPORT_DOCS || 'https://docs.salixsop.com'
    },
    
    // Compliance Settings
    compliance: {
      usdaMode: parseBool(process.env.COMPLIANCE_USDA_MODE, true),
      auditTrail: parseBool(process.env.COMPLIANCE_AUDIT_TRAIL, true),
      dataRetentionDays: parseInt(process.env.COMPLIANCE_DATA_RETENTION_DAYS) || 2555, // 7 years
      requireDigitalSignatures: parseBool(process.env.COMPLIANCE_DIGITAL_SIGNATURES, false)
    },
    
    // Customization
    customization: {
      welcomeMessage: process.env.CUSTOM_WELCOME_MESSAGE || '',
      footerText: process.env.CUSTOM_FOOTER_TEXT || '',
      helpText: process.env.CUSTOM_HELP_TEXT || '',
      termsUrl: process.env.CUSTOM_TERMS_URL || '',
      privacyUrl: process.env.CUSTOM_PRIVACY_URL || ''
    }
  };
}

/**
 * Parse boolean environment variables
 */
function parseBool(value, defaultValue = false) {
  if (value === undefined || value === null) return defaultValue;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    return value.toLowerCase() === 'true' || value === '1';
  }
  return defaultValue;
}

/**
 * Validate client configuration
 */
function validateClientConfig(config) {
  const errors = [];
  
  // Required fields
  if (!config.clientName) errors.push('CLIENT_NAME is required');
  if (!config.clientId) errors.push('CLIENT_ID is required');
  
  // Validate colors (basic hex color validation)
  const colorFields = ['primaryColor', 'secondaryColor', 'accentColor'];
  colorFields.forEach(field => {
    const color = config.branding[field];
    if (color && !/^#[0-9A-Fa-f]{6}$/.test(color)) {
      errors.push(`${field} must be a valid hex color (e.g., #2563eb)`);
    }
  });
  
  // Validate limits
  if (config.limits.maxUsers < 1) errors.push('maxUsers must be at least 1');
  if (config.limits.maxFileSize < 1024) errors.push('maxFileSize must be at least 1KB');
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Get feature-specific configuration
 */
function getFeatureConfig(featureName) {
  const config = getClientConfig();
  return {
    enabled: config.features[featureName] || false,
    limits: config.limits,
    branding: config.branding
  };
}

/**
 * Check if a feature is enabled for this client
 */
function isFeatureEnabled(featureName) {
  const config = getClientConfig();
  return config.features[featureName] === true;
}

/**
 * Get client branding for frontend
 */
function getClientBranding() {
  const config = getClientConfig();
  return {
    companyName: config.branding.companyName,
    logoUrl: config.branding.logoUrl,
    primaryColor: config.branding.primaryColor,
    secondaryColor: config.branding.secondaryColor,
    accentColor: config.branding.accentColor,
    favicon: config.branding.favicon,
    fontFamily: config.branding.fontFamily,
    customCss: config.branding.customCss,
    
    // Additional UI elements
    welcomeMessage: config.customization.welcomeMessage,
    footerText: config.customization.footerText,
    helpText: config.customization.helpText
  };
}

/**
 * Middleware to add client config to requests
 */
const addClientConfig = (req, res, next) => {
  req.clientConfig = getClientConfig();
  next();
};

/**
 * API endpoint to get client configuration
 */
const getClientConfigEndpoint = (req, res) => {
  try {
    const config = getClientConfig();
    const validation = validateClientConfig(config);
    
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid client configuration',
        errors: validation.errors
      });
    }
    
    // Return safe configuration (no sensitive data)
    res.json({
      success: true,
      config: {
        clientName: config.clientName,
        branding: config.branding,
        features: config.features,
        limits: config.limits,
        support: config.support,
        customization: config.customization
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get client configuration',
      error: error.message
    });
  }
};

module.exports = {
  getClientConfig,
  validateClientConfig,
  getFeatureConfig,
  isFeatureEnabled,
  getClientBranding,
  addClientConfig,
  getClientConfigEndpoint
};
