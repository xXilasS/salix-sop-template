# Salix SOP Template

This is a template repository for creating new Salix SOP client instances.

## 🚀 Quick Start

### For New Client Setup:

1. **Clone this template:**
   ```bash
   git clone <this-repo-url> salix-<client-name>
   cd salix-<client-name>
   ```

2. **Configure environment:**
   ```bash
   cp backend/.env.example backend/.env
   # Edit backend/.env with client-specific values
   ```

3. **Install dependencies:**
   ```bash
   # Backend
   cd backend
   npm install
   
   # Frontend
   cd ../frontend
   npm install
   ```

4. **Deploy to Railway/Render/Fly.io:**
   - Connect your git repository
   - Set environment variables
   - Deploy!

## 🔧 Configuration

### Required Environment Variables:

```env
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
```

### Optional Branding:

```env
# Branding
BRAND_COMPANY_NAME="Your Company"
BRAND_PRIMARY_COLOR=#2563eb
BRAND_SECONDARY_COLOR=#64748b
BRAND_ACCENT_COLOR=#059669
```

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

```bash
# Start backend
cd backend
npm run dev

# Start frontend (in another terminal)
cd frontend
npm run dev
```

## 📞 Support

For support and licensing questions:
- Email: support@salixsop.com
- Website: https://salixsop.com
- Documentation: https://docs.salixsop.com

---

**Generated from Salix SOP Template v1.0**
