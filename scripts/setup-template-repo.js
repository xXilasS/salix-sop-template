#!/usr/bin/env node

/**
 * 🏗️ TEMPLATE REPOSITORY SETUP
 * 
 * Creates a clean template repository from your current codebase
 * This template will be used to generate new client instances
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Files and directories to exclude from template
const EXCLUDE_PATTERNS = [
  'node_modules',
  '.git',
  'dist',
  'build',
  '.env',
  '.env.local',
  '.env.production',
  'logs',
  '*.log',
  'backend/logs',
  'backend/combined.log',
  'backend/error.log',
  'backend/server.log',
  'backend/backend.log',
  'client-info.json',
  'salix-clients',
  '.DS_Store',
  'Thumbs.db'
];

/**
 * Create .gitignore for template
 */
function createTemplateGitignore() {
  const gitignoreContent = `# Dependencies
node_modules/
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Environment variables
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# Build outputs
dist/
build/
*.tgz
*.tar.gz

# Logs
logs/
*.log
backend/logs/
backend/*.log

# Runtime data
pids/
*.pid
*.seed
*.pid.lock

# Coverage directory used by tools like istanbul
coverage/
*.lcov

# nyc test coverage
.nyc_output

# Dependency directories
node_modules/
jspm_packages/

# Optional npm cache directory
.npm

# Optional eslint cache
.eslintcache

# Optional REPL history
.node_repl_history

# Output of 'npm pack'
*.tgz

# Yarn Integrity file
.yarn-integrity

# dotenv environment variables file
.env

# parcel-bundler cache (https://parceljs.org/)
.cache
.parcel-cache

# next.js build output
.next

# nuxt.js build output
.nuxt

# vuepress build output
.vuepress/dist

# Serverless directories
.serverless

# FuseBox cache
.fusebox/

# DynamoDB Local files
.dynamodb/

# TernJS port file
.tern-port

# Client-specific files
client-info.json
salix-clients/

# OS generated files
.DS_Store
.DS_Store?
._*
.Spotlight-V100
.Trashes
ehthumbs.db
Thumbs.db
`;

  return gitignoreContent;
}

/**
 * Create template README
 */
function createTemplateReadme(templateName = 'Salix SOP Template') {
  const readmeContent = `# ${templateName}

This is a template repository for creating new Salix SOP client instances.

## 🚀 Quick Start

### For New Client Setup:

1. **Clone this template:**
   \`\`\`bash
   git clone <this-repo-url> salix-<client-name>
   cd salix-<client-name>
   \`\`\`

2. **Configure environment:**
   \`\`\`bash
   cp backend/.env.example backend/.env
   # Edit backend/.env with client-specific values
   \`\`\`

3. **Install dependencies:**
   \`\`\`bash
   # Backend
   cd backend
   npm install
   
   # Frontend
   cd ../frontend
   npm install
   \`\`\`

4. **Deploy to Railway/Render/Fly.io:**
   - Connect your git repository
   - Set environment variables
   - Deploy!

## 🔧 Configuration

### Required Environment Variables:

\`\`\`env
# Client Configuration
CLIENT_NAME="Your Client Name"
CLIENT_ID=your-client-id
CLIENT_DOMAIN=yourclient.salixsop.com

# License
LICENSE_KEY=SALIX-CLIENT-2025-XXXXXXXX
LICENSE_EXPIRY_DATE=2025-12-31
LICENSE_MAX_USERS=10

# Database
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/client-db

# Security
JWT_SECRET=your-unique-jwt-secret
SESSION_SECRET=your-unique-session-secret
\`\`\`

### Optional Branding:

\`\`\`env
# Branding
BRAND_COMPANY_NAME="Your Company"
BRAND_PRIMARY_COLOR=#2563eb
BRAND_SECONDARY_COLOR=#64748b
BRAND_ACCENT_COLOR=#059669
\`\`\`

## 📋 Features

- ✅ SOP Management
- ✅ User Authentication
- ✅ PDF Export
- ✅ Excel Export
- ✅ Messaging System
- ✅ Notifications
- ✅ Audit Trail
- ✅ USDA Compliance

### Premium Features (License Dependent):
- 🔒 Offline Mode
- 🔒 IoT Integration
- 🔒 AI Insights
- 🔒 Advanced Analytics

## 🛠️ Development

\`\`\`bash
# Start backend
cd backend
npm run dev

# Start frontend (in another terminal)
cd frontend
npm run dev
\`\`\`

## 📞 Support

For support and licensing questions:
- Email: support@salixsop.com
- Website: https://salixsop.com
- Documentation: https://docs.salixsop.com

---

**Generated from Salix SOP Template v1.0**
`;

  return readmeContent;
}

/**
 * Create template package.json
 */
function createTemplatePackageJson() {
  const packageJson = {
    "name": "salix-sop-template",
    "version": "1.0.0",
    "description": "Salix SOP System - Client Template",
    "private": true,
    "scripts": {
      "install-all": "cd backend && npm install && cd ../frontend && npm install",
      "start": "cd backend && npm start",
      "dev": "cd backend && npm run dev",
      "build": "cd frontend && npm run build",
      "test": "cd backend && npm test"
    },
    "keywords": [
      "sop",
      "compliance",
      "usda",
      "salix",
      "template"
    ],
    "author": "Salix Technologies",
    "license": "PROPRIETARY"
  };

  return JSON.stringify(packageJson, null, 2);
}

/**
 * Manual directory copy function (cross-platform)
 */
function copyDirectoryRecursive(src, dest, excludePatterns = []) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }

  const items = fs.readdirSync(src);

  for (const item of items) {
    const srcPath = path.join(src, item);
    const destPath = path.join(dest, item);

    // Check if item should be excluded
    const shouldExclude = excludePatterns.some(pattern => {
      if (pattern.includes('*')) {
        const regex = new RegExp(pattern.replace(/\*/g, '.*'));
        return regex.test(item);
      }
      return item === pattern || srcPath.includes(pattern);
    });

    if (shouldExclude) {
      console.log(`⏭️ Skipping: ${item}`);
      continue;
    }

    const stat = fs.statSync(srcPath);

    if (stat.isDirectory()) {
      copyDirectoryRecursive(srcPath, destPath, excludePatterns);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

/**
 * Main setup function
 */
async function setupTemplateRepo() {
  try {
    console.log('🏗️ Setting up Salix SOP Template Repository...');
    
    const currentDir = process.cwd();
    const templateDir = path.join(currentDir, '..', 'salix-sop-template');
    
    // Create template directory
    if (!fs.existsSync(templateDir)) {
      fs.mkdirSync(templateDir, { recursive: true });
      console.log(`📁 Created template directory: ${templateDir}`);
    }
    
    // Copy current codebase to template (excluding specified patterns)
    console.log('📋 Copying codebase to template...');

    // Windows-compatible file copying
    try {
      // Use robocopy on Windows for better file copying
      if (process.platform === 'win32') {
        const excludeDirs = EXCLUDE_PATTERNS.filter(p => !p.includes('*')).map(p => `"${p}"`).join(' ');
        execSync(`robocopy . "${templateDir}" /E /XD ${excludeDirs} /XF *.log .env .env.local .env.production`, { stdio: 'inherit' });
      } else {
        // Unix systems
        const excludeArgs = EXCLUDE_PATTERNS.map(pattern => `--exclude='${pattern}'`).join(' ');
        execSync(`rsync -av ${excludeArgs} ./ "${templateDir}/"`, { stdio: 'inherit' });
      }
    } catch (error) {
      // Manual copy fallback for any platform
      console.log('📋 Using manual copy method...');
      copyDirectoryRecursive('.', templateDir, EXCLUDE_PATTERNS);
    }
    
    // Create template-specific files
    console.log('📝 Creating template-specific files...');
    
    // .gitignore
    fs.writeFileSync(
      path.join(templateDir, '.gitignore'),
      createTemplateGitignore()
    );
    
    // README.md
    fs.writeFileSync(
      path.join(templateDir, 'README.md'),
      createTemplateReadme()
    );
    
    // package.json
    fs.writeFileSync(
      path.join(templateDir, 'package.json'),
      createTemplatePackageJson()
    );
    
    // Create .env.example in backend
    const envExamplePath = path.join(templateDir, 'backend', '.env.example');
    if (fs.existsSync(envExamplePath)) {
      console.log('✅ .env.example already exists');
    } else {
      console.log('⚠️ .env.example not found, you may need to create it manually');
    }
    
    // Initialize git repository
    console.log('🔧 Initializing git repository...');
    process.chdir(templateDir);
    
    execSync('git init', { stdio: 'inherit' });
    execSync('git add .', { stdio: 'inherit' });
    execSync('git commit -m "Initial template commit"', { stdio: 'inherit' });
    
    console.log('\n🎉 Template repository setup complete!');
    console.log(`📁 Template location: ${templateDir}`);
    console.log('\n📋 Next Steps:');
    console.log('1. Push the template to GitHub:');
    console.log('   git remote add origin <your-template-repo-url>');
    console.log('   git push -u origin main');
    console.log('2. Update the TEMPLATE_REPO URL in scripts/create-client-template.js');
    console.log('3. Test creating a client with: node scripts/create-client-template.js "Test Client"');
    
    return {
      success: true,
      templateDir
    };
    
  } catch (error) {
    console.error('❌ Error setting up template repository:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// CLI usage
if (require.main === module) {
  setupTemplateRepo();
}

module.exports = { setupTemplateRepo };
