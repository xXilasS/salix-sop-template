#!/usr/bin/env node

/**
 * 🏭 CLIENT TEMPLATE GENERATOR
 * 
 * Creates a new client instance from the Salix SOP template
 * Usage: node scripts/create-client-template.js <client-name>
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Configuration
const TEMPLATE_REPO = 'https://github.com/xXilasS/salix-sop-template.git';
const CLIENTS_DIR = '../salix-clients'; // Directory where client instances will be created

/**
 * Generate a license key for the client
 */
function generateLicenseKey(clientName, year = new Date().getFullYear()) {
  const clientCode = clientName.toUpperCase().replace(/[^A-Z0-9]/g, '').substring(0, 8);
  const hash = Math.random().toString(36).substring(2, 10).toUpperCase();
  return `SALIX-${clientCode}-${year}-${hash}`;
}

/**
 * Generate client configuration
 */
function generateClientConfig(clientName, options = {}) {
  const clientId = clientName.toLowerCase().replace(/[^a-z0-9]/g, '-');
  const licenseKey = generateLicenseKey(clientName);
  
  return {
    // Basic Info
    CLIENT_NAME: clientName,
    CLIENT_ID: clientId,
    CLIENT_DOMAIN: options.domain || `${clientId}.salixsop.com`,
    
    // License
    LICENSE_KEY: licenseKey,
    LICENSE_EXPIRY_DATE: options.expiryDate || '2025-12-31',
    LICENSE_MAX_USERS: options.maxUsers || '10',
    LICENSE_FEATURES: options.features || 'messaging,notifications,pdfExport,excelExport',
    
    // Database
    MONGODB_URI: options.mongoUri || `mongodb+srv://user:pass@cluster.mongodb.net/${clientId}-production`,
    
    // Branding
    BRAND_COMPANY_NAME: clientName,
    BRAND_PRIMARY_COLOR: options.primaryColor || '#2563eb',
    BRAND_SECONDARY_COLOR: options.secondaryColor || '#64748b',
    BRAND_ACCENT_COLOR: options.accentColor || '#059669',
    
    // Features (customize based on client tier)
    FEATURE_ANALYTICS: options.tier === 'enterprise' ? 'true' : 'false',
    FEATURE_OFFLINE_MODE: options.tier === 'enterprise' ? 'true' : 'false',
    FEATURE_IOT_INTEGRATION: options.tier === 'enterprise' ? 'true' : 'false',
    FEATURE_AI_INSIGHTS: options.tier === 'premium' || options.tier === 'enterprise' ? 'true' : 'false',
    
    // Limits
    LIMIT_MAX_USERS: options.maxUsers || '10',
    LIMIT_MAX_SUBMISSIONS: options.maxSubmissions || '1000',
    LIMIT_MAX_TEMPLATES: options.maxTemplates || '50',
    
    // JWT Secret (generate unique for each client)
    JWT_SECRET: generateRandomSecret(),
    SESSION_SECRET: generateRandomSecret()
  };
}

/**
 * Generate a random secret
 */
function generateRandomSecret() {
  return require('crypto').randomBytes(32).toString('hex');
}

/**
 * Create .env file content
 */
function createEnvFile(config) {
  let envContent = `# =================================
# ${config.CLIENT_NAME.toUpperCase()} - SALIX SOP CONFIGURATION
# Generated on ${new Date().toISOString()}
# =================================

# Application Environment
NODE_ENV=production
PORT=3001
APP_NAME="${config.CLIENT_NAME} SOP System"
APP_VERSION=1.0.0

# =================================
# CLIENT CONFIGURATION
# =================================

CLIENT_NAME="${config.CLIENT_NAME}"
CLIENT_ID=${config.CLIENT_ID}
CLIENT_DOMAIN=${config.CLIENT_DOMAIN}

# =================================
# LICENSE CONFIGURATION
# =================================

LICENSE_KEY=${config.LICENSE_KEY}
LICENSE_EXPIRY_DATE=${config.LICENSE_EXPIRY_DATE}
LICENSE_MAX_USERS=${config.LICENSE_MAX_USERS}
LICENSE_FEATURES=${config.LICENSE_FEATURES}

# =================================
# DATABASE CONFIGURATION
# =================================

MONGODB_URI=${config.MONGODB_URI}

# =================================
# SECURITY
# =================================

JWT_SECRET=${config.JWT_SECRET}
SESSION_SECRET=${config.SESSION_SECRET}
BCRYPT_ROUNDS=12

# =================================
# BRANDING
# =================================

BRAND_COMPANY_NAME="${config.BRAND_COMPANY_NAME}"
BRAND_PRIMARY_COLOR=${config.BRAND_PRIMARY_COLOR}
BRAND_SECONDARY_COLOR=${config.BRAND_SECONDARY_COLOR}
BRAND_ACCENT_COLOR=${config.BRAND_ACCENT_COLOR}

# =================================
# FEATURES
# =================================

FEATURE_SOP_SUBMISSIONS=true
FEATURE_SOP_TEMPLATES=true
FEATURE_USER_MANAGEMENT=true
FEATURE_MESSAGING=true
FEATURE_NOTIFICATIONS=true
FEATURE_REPORTING=true
FEATURE_PDF_EXPORT=true
FEATURE_EXCEL_EXPORT=true
FEATURE_CSV_EXPORT=true

# Premium Features
FEATURE_ANALYTICS=${config.FEATURE_ANALYTICS}
FEATURE_OFFLINE_MODE=${config.FEATURE_OFFLINE_MODE}
FEATURE_IOT_INTEGRATION=${config.FEATURE_IOT_INTEGRATION}
FEATURE_AI_INSIGHTS=${config.FEATURE_AI_INSIGHTS}

# =================================
# LIMITS
# =================================

LIMIT_MAX_USERS=${config.LIMIT_MAX_USERS}
LIMIT_MAX_SUBMISSIONS=${config.LIMIT_MAX_SUBMISSIONS}
LIMIT_MAX_TEMPLATES=${config.LIMIT_MAX_TEMPLATES}

# =================================
# CORS & SECURITY
# =================================

ALLOWED_ORIGINS=https://${config.CLIENT_DOMAIN}
CORS_CREDENTIALS=true

# =================================
# COMPLIANCE
# =================================

USDA_COMPLIANCE_MODE=true
AUDIT_TRAIL_ENABLED=true
DATA_RETENTION_DAYS=2555
`;

  return envContent;
}

/**
 * Main function to create client template
 */
async function createClientTemplate(clientName, options = {}) {
  try {
    console.log(`🏭 Creating client template for: ${clientName}`);
    
    // Validate client name
    if (!clientName || clientName.length < 2) {
      throw new Error('Client name must be at least 2 characters long');
    }
    
    const clientId = clientName.toLowerCase().replace(/[^a-z0-9]/g, '-');
    const clientDir = path.join(__dirname, CLIENTS_DIR, `salix-${clientId}`);
    
    // Check if client directory already exists
    if (fs.existsSync(clientDir)) {
      throw new Error(`Client directory already exists: ${clientDir}`);
    }
    
    // Create clients directory if it doesn't exist
    const clientsBaseDir = path.join(__dirname, CLIENTS_DIR);
    if (!fs.existsSync(clientsBaseDir)) {
      fs.mkdirSync(clientsBaseDir, { recursive: true });
      console.log(`📁 Created clients directory: ${clientsBaseDir}`);
    }
    
    // Clone template repository
    console.log('📥 Cloning template repository...');
    execSync(`git clone ${TEMPLATE_REPO} "${clientDir}"`, { stdio: 'inherit' });
    
    // Remove .git directory to start fresh
    const gitDir = path.join(clientDir, '.git');
    if (fs.existsSync(gitDir)) {
      execSync(`rm -rf "${gitDir}"`, { stdio: 'inherit' });
    }
    
    // Generate client configuration
    const config = generateClientConfig(clientName, options);
    
    // Create .env file
    const envContent = createEnvFile(config);
    fs.writeFileSync(path.join(clientDir, 'backend', '.env'), envContent);
    console.log('✅ Created .env file with client configuration');
    
    // Create client info file
    const clientInfo = {
      clientName,
      clientId,
      licenseKey: config.LICENSE_KEY,
      createdAt: new Date().toISOString(),
      tier: options.tier || 'standard',
      domain: config.CLIENT_DOMAIN,
      features: config.LICENSE_FEATURES.split(','),
      limits: {
        maxUsers: config.LIMIT_MAX_USERS,
        maxSubmissions: config.LIMIT_MAX_SUBMISSIONS,
        maxTemplates: config.LIMIT_MAX_TEMPLATES
      }
    };
    
    fs.writeFileSync(
      path.join(clientDir, 'client-info.json'),
      JSON.stringify(clientInfo, null, 2)
    );
    console.log('✅ Created client-info.json');
    
    // Initialize new git repository
    process.chdir(clientDir);
    execSync('git init', { stdio: 'inherit' });
    execSync('git add .', { stdio: 'inherit' });
    execSync(`git commit -m "Initial commit for ${clientName}"`, { stdio: 'inherit' });
    console.log('✅ Initialized new git repository');
    
    console.log('\n🎉 Client template created successfully!');
    console.log(`📁 Location: ${clientDir}`);
    console.log(`🔑 License Key: ${config.LICENSE_KEY}`);
    console.log(`🌐 Domain: ${config.CLIENT_DOMAIN}`);
    console.log('\n📋 Next Steps:');
    console.log('1. Update the MongoDB URI in the .env file');
    console.log('2. Deploy to Railway/Render/Fly.io');
    console.log('3. Configure DNS for the client domain');
    console.log('4. Test the deployment');
    
    return {
      success: true,
      clientDir,
      config,
      clientInfo
    };
    
  } catch (error) {
    console.error('❌ Error creating client template:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// CLI usage
if (require.main === module) {
  const clientName = process.argv[2];
  const tier = process.argv[3] || 'standard'; // standard, premium, enterprise
  
  if (!clientName) {
    console.log('Usage: node scripts/create-client-template.js <client-name> [tier]');
    console.log('Example: node scripts/create-client-template.js "Albion Meat Locker" premium');
    process.exit(1);
  }
  
  const options = {
    tier,
    maxUsers: tier === 'enterprise' ? '50' : tier === 'premium' ? '25' : '10'
  };
  
  createClientTemplate(clientName, options);
}

module.exports = { createClientTemplate };
