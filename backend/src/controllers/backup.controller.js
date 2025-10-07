const { asyncHandler } = require('../utils/responseHandler');
const SOPSubmission = require('../models/SOPSubmission');
const SOPTemplate = require('../models/SOPTemplate');
const User = require('../models/User');
const Tenant = require('../models/Tenant');
const Location = require('../models/Location');
const SystemConfiguration = require('../models/SystemConfiguration');
const FormFieldDefinition = require('../models/FormFieldDefinition');
const FileAttachment = require('../models/FileAttachment');
const AuditLog = require('../models/AuditLog');
const ComplianceRule = require('../models/ComplianceRule');
const UserSettings = require('../models/UserSettings');
const Notification = require('../models/Notification');
const EmailTemplate = require('../models/EmailTemplate');
const Conversation = require('../models/Conversation');
const DashboardMetrics = require('../models/DashboardMetrics');

/**
 * @desc    Get SOP submissions data for backup
 * @route   GET /api/backup/sop-submissions
 * @access  Private (Admin/Manager only)
 */
exports.getSOPSubmissionsData = asyncHandler(async (req, res) => {
  // Check if user has admin or manager role
  if (!req.user || (req.user.legacyRole !== 'admin' && req.user.legacyRole !== 'manager')) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin or Manager role required.'
    });
  }

  try {
    const submissions = await SOPSubmission.find({ tenant: req.user.tenant })
      .populate('template', 'name category version')
      .populate('submittedBy', 'name email')
      .populate('reviewedBy', 'name email')
      .select('-__v')
      .sort({ createdAt: -1 })
      .limit(1000); // Limit for performance

    // Aggregate statistics
    const stats = await SOPSubmission.aggregate([
      { $match: { tenant: req.user.tenant } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const submissionsByStatus = {};
    stats.forEach(stat => {
      submissionsByStatus[stat._id] = stat.count;
    });

    const totalSubmissions = await SOPSubmission.countDocuments({ tenant: req.user.tenant });

    res.json({
      success: true,
      data: {
        totalSubmissions,
        submissionsByStatus,
        submissions: submissions.slice(0, 50), // Return recent submissions for backup
        exportedAt: new Date().toISOString(),
        exportedBy: req.user.name
      }
    });
  } catch (error) {
    console.error('Error fetching SOP submissions data:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch SOP submissions data'
    });
  }
});

/**
 * @desc    Get SOP templates data for backup
 * @route   GET /api/backup/sop-templates
 * @access  Private (Admin/Manager only)
 */
exports.getSOPTemplatesData = asyncHandler(async (req, res) => {
  if (!req.user || (req.user.legacyRole !== 'admin' && req.user.legacyRole !== 'manager')) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin or Manager role required.'
    });
  }

  try {
    const templates = await SOPTemplate.find({ tenant: req.user.tenant })
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .select('-__v')
      .sort({ createdAt: -1 });

    // Aggregate by category
    const categoryStats = await SOPTemplate.aggregate([
      { $match: { tenant: req.user.tenant } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 }
        }
      }
    ]);

    const templatesByCategory = {};
    categoryStats.forEach(stat => {
      templatesByCategory[stat._id] = stat.count;
    });

    const totalTemplates = templates.length;
    const activeTemplates = templates.filter(t => t.isActive).length;
    const draftTemplates = templates.filter(t => !t.isActive).length;

    res.json({
      success: true,
      data: {
        totalTemplates,
        activeTemplates,
        draftTemplates,
        templatesByCategory,
        templates,
        exportedAt: new Date().toISOString(),
        exportedBy: req.user.name
      }
    });
  } catch (error) {
    console.error('Error fetching SOP templates data:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch SOP templates data'
    });
  }
});

/**
 * @desc    Get user data for backup (Admin only)
 * @route   GET /api/backup/user-data
 * @access  Private (Admin only)
 */
exports.getUserData = asyncHandler(async (req, res) => {
  if (!req.user || req.user.legacyRole !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin role required.'
    });
  }

  try {
    const users = await User.find({ tenant: req.user.tenant })
      .select('-password -passwordResetToken -__v')
      .sort({ createdAt: -1 });

    // Aggregate by role
    const roleStats = await User.aggregate([
      { $match: { tenant: req.user.tenant } },
      {
        $group: {
          _id: '$legacyRole',
          count: { $sum: 1 }
        }
      }
    ]);

    const usersByRole = {};
    roleStats.forEach(stat => {
      usersByRole[stat._id] = stat.count;
    });

    const totalUsers = users.length;
    const activeUsers = users.filter(u => u.isActive).length;
    const lastUserActivity = users.reduce((latest, user) => {
      if (user.lastActivity && (!latest || user.lastActivity > latest)) {
        return user.lastActivity;
      }
      return latest;
    }, null);

    res.json({
      success: true,
      data: {
        totalUsers,
        activeUsers,
        usersByRole,
        lastUserActivity,
        users: users.map(user => ({
          _id: user._id,
          name: user.name,
          email: user.email,
          legacyRole: user.legacyRole,
          isActive: user.isActive,
          lastLogin: user.lastLogin,
          createdAt: user.createdAt
        })),
        exportedAt: new Date().toISOString(),
        exportedBy: req.user.name
      }
    });
  } catch (error) {
    console.error('Error fetching user data:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user data'
    });
  }
});

/**
 * @desc    Get system configuration for backup
 * @route   GET /api/backup/system-configuration
 * @access  Private (Admin/Manager only)
 */
exports.getSystemConfiguration = asyncHandler(async (req, res) => {
  if (!req.user || (req.user.legacyRole !== 'admin' && req.user.legacyRole !== 'manager')) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin or Manager role required.'
    });
  }

  try {
    const configurations = await SystemConfiguration.find({ isActive: true })
      .select('-changeHistory -__v')
      .sort({ category: 1, key: 1 });

    // Group by category
    const configByCategory = {};
    configurations.forEach(config => {
      if (!configByCategory[config.category]) {
        configByCategory[config.category] = [];
      }
      configByCategory[config.category].push({
        key: config.key,
        name: config.name,
        value: config.config.value,
        description: config.description
      });
    });

    res.json({
      success: true,
      data: {
        totalConfigurations: configurations.length,
        configByCategory,
        complianceSettings: {
          requireDigitalSignature: true,
          autoApprovalThreshold: 95,
          retentionPeriod: 2555,
          backupFrequency: 'daily'
        },
        notificationSettings: {
          emailNotifications: true,
          smsNotifications: false,
          dailyReports: true,
          weeklyReports: true
        },
        systemSettings: {
          maxSessionDuration: 30,
          autoSaveInterval: 60,
          backupRetention: 90
        },
        exportedAt: new Date().toISOString(),
        exportedBy: req.user.name
      }
    });
  } catch (error) {
    console.error('Error fetching system configuration:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch system configuration'
    });
  }
});

/**
 * @desc    Get tenant data for backup
 * @route   GET /api/backup/tenant-data
 * @access  Private (Admin/Manager only)
 */
exports.getTenantData = asyncHandler(async (req, res) => {
  if (!req.user || (req.user.legacyRole !== 'admin' && req.user.legacyRole !== 'manager')) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin or Manager role required.'
    });
  }

  try {
    const tenant = await Tenant.findById(req.user.tenant)
      .select('-__v')
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email');

    if (!tenant) {
      return res.status(404).json({
        success: false,
        message: 'Tenant not found'
      });
    }

    res.json({
      success: true,
      data: {
        totalTenants: 1,
        activeTenants: tenant.status.isActive ? 1 : 0,
        tenantInfo: {
          companyName: tenant.companyName,
          subdomain: tenant.subdomain,
          status: tenant.status.isActive ? 'active' : 'inactive',
          subscriptionTier: tenant.subscription?.tier || 'basic',
          createdAt: tenant.createdAt,
          lastActivity: tenant.status.lastActivityAt
        },
        exportedAt: new Date().toISOString(),
        exportedBy: req.user.name
      }
    });
  } catch (error) {
    console.error('Error fetching tenant data:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch tenant data'
    });
  }
});

/**
 * @desc    Get location data for backup
 * @route   GET /api/backup/location-data
 * @access  Private (Admin/Manager only)
 */
exports.getLocationData = asyncHandler(async (req, res) => {
  if (!req.user || (req.user.legacyRole !== 'admin' && req.user.legacyRole !== 'manager')) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin or Manager role required.'
    });
  }

  try {
    const locations = await Location.find({ tenant: req.user.tenant })
      .select('-__v')
      .sort({ name: 1 });

    // Aggregate by type
    const typeStats = {};
    locations.forEach(location => {
      const type = location.type || 'unknown';
      typeStats[type] = (typeStats[type] || 0) + 1;
    });

    const totalLocations = locations.length;
    const activeLocations = locations.filter(l => l.isActive).length;

    res.json({
      success: true,
      data: {
        totalLocations,
        activeLocations,
        locationsByType: typeStats,
        locations: locations.map(location => ({
          _id: location._id,
          name: location.name,
          type: location.type,
          address: location.address,
          isActive: location.isActive,
          settings: location.settings,
          createdAt: location.createdAt
        })),
        exportedAt: new Date().toISOString(),
        exportedBy: req.user.name
      }
    });
  } catch (error) {
    console.error('Error fetching location data:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch location data'
    });
  }
});

/**
 * @desc    Get form field definitions for backup
 * @route   GET /api/backup/form-field-definitions
 * @access  Private (Admin/Manager only)
 */
exports.getFormFieldDefinitions = asyncHandler(async (req, res) => {
  if (!req.user || (req.user.legacyRole !== 'admin' && req.user.legacyRole !== 'manager')) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin or Manager role required.'
    });
  }

  try {
    const formFields = await FormFieldDefinition.find({ isActive: true })
      .populate('tenant', 'name')
      .select('-__v')
      .sort({ category: 1, name: 1 });

    res.json({
      success: true,
      data: {
        totalFormFields: formFields.length,
        formFields: formFields.map(field => ({
          id: field._id,
          name: field.name,
          type: field.type,
          category: field.category,
          required: field.required,
          tenant: field.tenant?.name,
          createdAt: field.createdAt
        })),
        exportedAt: new Date().toISOString(),
        exportedBy: req.user.name
      }
    });
  } catch (error) {
    console.error('Error fetching form field definitions:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch form field definitions'
    });
  }
});

/**
 * @desc    Get file attachments for backup
 * @route   GET /api/backup/file-attachments
 * @access  Private (Admin/Manager only)
 */
exports.getFileAttachments = asyncHandler(async (req, res) => {
  if (!req.user || (req.user.legacyRole !== 'admin' && req.user.legacyRole !== 'manager')) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin or Manager role required.'
    });
  }

  try {
    const files = await FileAttachment.find({ isActive: true })
      .select('-__v -security.encryptionKey')
      .sort({ uploadDate: -1 });

    res.json({
      success: true,
      data: {
        totalFiles: files.length,
        files: files.map(file => ({
          id: file._id,
          filename: file.filename,
          originalName: file.originalName,
          mimeType: file.mimeType,
          size: file.size,
          attachedTo: file.attachedTo,
          uploadDate: file.uploadDate,
          status: file.status
        })),
        exportedAt: new Date().toISOString(),
        exportedBy: req.user.name
      }
    });
  } catch (error) {
    console.error('Error fetching file attachments:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch file attachments'
    });
  }
});

/**
 * @desc    Get audit logs for backup
 * @route   GET /api/backup/audit-logs
 * @access  Private (Admin/Manager only)
 */
exports.getAuditLogs = asyncHandler(async (req, res) => {
  if (!req.user || (req.user.legacyRole !== 'admin' && req.user.legacyRole !== 'manager')) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin or Manager role required.'
    });
  }

  try {
    // Get recent audit logs (last 6 months for backup)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const auditLogs = await AuditLog.find({
      timestamp: { $gte: sixMonthsAgo }
    })
      .populate('user', 'name email')
      .select('-__v -request.headers -request.body')
      .sort({ timestamp: -1 })
      .limit(10000); // Limit to prevent huge backups

    res.json({
      success: true,
      data: {
        totalLogs: auditLogs.length,
        auditLogs: auditLogs.map(log => ({
          id: log._id,
          action: log.action,
          user: log.user?.name || 'System',
          target: log.target,
          status: log.status,
          timestamp: log.timestamp,
          ipAddress: log.request?.ipAddress
        })),
        exportedAt: new Date().toISOString(),
        exportedBy: req.user.name,
        timeRange: {
          from: sixMonthsAgo.toISOString(),
          to: new Date().toISOString()
        }
      }
    });
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch audit logs'
    });
  }
});

/**
 * @desc    Get compliance rules for backup
 * @route   GET /api/backup/compliance-rules
 * @access  Private (Admin/Manager only)
 */
exports.getComplianceRules = asyncHandler(async (req, res) => {
  if (!req.user || (req.user.legacyRole !== 'admin' && req.user.legacyRole !== 'manager')) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin or Manager role required.'
    });
  }

  try {
    const complianceRules = await ComplianceRule.find({ status: { $ne: 'deprecated' } })
      .populate('tenant', 'name')
      .select('-__v -testCases')
      .sort({ priority: 1, category: 1 });

    res.json({
      success: true,
      data: {
        totalRules: complianceRules.length,
        complianceRules: complianceRules.map(rule => ({
          id: rule._id,
          ruleId: rule.ruleId,
          name: rule.name,
          regulationType: rule.regulationType,
          category: rule.category,
          status: rule.status,
          priority: rule.priority,
          tenant: rule.tenant?.name,
          effectiveDate: rule.effectiveDate,
          createdAt: rule.createdAt
        })),
        exportedAt: new Date().toISOString(),
        exportedBy: req.user.name
      }
    });
  } catch (error) {
    console.error('Error fetching compliance rules:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch compliance rules'
    });
  }
});

/**
 * @desc    Get user settings for backup
 * @route   GET /api/backup/user-settings
 * @access  Private (Admin/Manager only)
 */
exports.getUserSettings = asyncHandler(async (req, res) => {
  if (!req.user || (req.user.legacyRole !== 'admin' && req.user.legacyRole !== 'manager')) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin or Manager role required.'
    });
  }

  try {
    const userSettings = await UserSettings.find()
      .populate('user', 'name email')
      .select('-__v')
      .sort({ updatedAt: -1 });

    res.json({
      success: true,
      data: {
        totalSettings: userSettings.length,
        userSettings: userSettings.map(setting => ({
          id: setting._id,
          user: setting.user?.name,
          preferences: setting.preferences,
          notifications: setting.notifications,
          updatedAt: setting.updatedAt
        })),
        exportedAt: new Date().toISOString(),
        exportedBy: req.user.name
      }
    });
  } catch (error) {
    console.error('Error fetching user settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user settings'
    });
  }
});

/**
 * @desc    Get RBAC roles for backup
 * @route   GET /api/backup/rbac-roles
 * @access  Private (Admin only)
 */
exports.getRBACRoles = asyncHandler(async (req, res) => {
  if (!req.user || req.user.legacyRole !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin role required for RBAC data.'
    });
  }

  try {
    // Try to get Role model, fallback to legacy roles if not available
    let roles = [];
    try {
      const Role = require('../models/Role');
      roles = await Role.find({ isActive: true })
        .select('-__v')
        .sort({ name: 1 });
    } catch (modelError) {
      // Fallback to legacy role information from users
      const users = await User.find()
        .select('legacyRole')
        .distinct('legacyRole');

      roles = users.map(role => ({
        name: role,
        type: 'legacy',
        permissions: []
      }));
    }

    res.json({
      success: true,
      data: {
        totalRoles: roles.length,
        roles: roles,
        exportedAt: new Date().toISOString(),
        exportedBy: req.user.name
      }
    });
  } catch (error) {
    console.error('Error fetching RBAC roles:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch RBAC roles'
    });
  }
});

/**
 * @desc    Get notifications for backup
 * @route   GET /api/backup/notifications
 * @access  Private (Admin/Manager only)
 */
exports.getNotifications = asyncHandler(async (req, res) => {
  if (!req.user || (req.user.legacyRole !== 'admin' && req.user.legacyRole !== 'manager')) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin or Manager role required.'
    });
  }

  try {
    // Get recent notifications (last 3 months)
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

    const notifications = await Notification.find({
      createdAt: { $gte: threeMonthsAgo }
    })
      .populate('recipients.user', 'name email')
      .populate('relatedUser', 'name email')
      .select('-__v')
      .sort({ createdAt: -1 })
      .limit(5000);

    res.json({
      success: true,
      data: {
        totalNotifications: notifications.length,
        notifications: notifications.map(notification => ({
          id: notification._id,
          type: notification.type,
          recipients: notification.recipients?.map(r => r.user?.name).filter(Boolean) || [],
          relatedUser: notification.relatedUser?.name,
          title: notification.title,
          message: notification.message,
          createdAt: notification.createdAt
        })),
        exportedAt: new Date().toISOString(),
        exportedBy: req.user.name,
        timeRange: {
          from: threeMonthsAgo.toISOString(),
          to: new Date().toISOString()
        }
      }
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notifications'
    });
  }
});

/**
 * @desc    Get email templates for backup
 * @route   GET /api/backup/email-templates
 * @access  Private (Admin/Manager only)
 */
exports.getEmailTemplates = asyncHandler(async (req, res) => {
  if (!req.user || (req.user.legacyRole !== 'admin' && req.user.legacyRole !== 'manager')) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin or Manager role required.'
    });
  }

  try {
    const emailTemplates = await EmailTemplate.find({ isActive: true })
      .select('-__v')
      .sort({ category: 1, name: 1 });

    res.json({
      success: true,
      data: {
        totalTemplates: emailTemplates.length,
        emailTemplates: emailTemplates.map(template => ({
          id: template._id,
          name: template.name,
          category: template.category,
          subject: template.subject,
          createdAt: template.createdAt
        })),
        exportedAt: new Date().toISOString(),
        exportedBy: req.user.name
      }
    });
  } catch (error) {
    console.error('Error fetching email templates:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch email templates'
    });
  }
});

/**
 * @desc    Get conversations for backup
 * @route   GET /api/backup/conversations
 * @access  Private (Admin only - sensitive data)
 */
exports.getConversations = asyncHandler(async (req, res) => {
  if (!req.user || req.user.legacyRole !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin role required for conversation data.'
    });
  }

  try {
    // Get recent conversations (last 1 month)
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

    const conversations = await Conversation.find({
      createdAt: { $gte: oneMonthAgo }
    })
      .populate('participants', 'name email')
      .select('-__v')
      .sort({ updatedAt: -1 })
      .limit(1000);

    res.json({
      success: true,
      data: {
        totalConversations: conversations.length,
        conversations: conversations.map(conversation => ({
          id: conversation._id,
          title: conversation.title,
          participants: conversation.participants?.map(p => p.name),
          messageCount: conversation.messageCount || 0,
          createdAt: conversation.createdAt,
          updatedAt: conversation.updatedAt
        })),
        exportedAt: new Date().toISOString(),
        exportedBy: req.user.name,
        timeRange: {
          from: oneMonthAgo.toISOString(),
          to: new Date().toISOString()
        }
      }
    });
  } catch (error) {
    console.error('Error fetching conversations:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch conversations'
    });
  }
});

/**
 * @desc    Get dashboard metrics for backup
 * @route   GET /api/backup/dashboard-metrics
 * @access  Private (Admin/Manager only)
 */
exports.getDashboardMetrics = asyncHandler(async (req, res) => {
  if (!req.user || (req.user.legacyRole !== 'admin' && req.user.legacyRole !== 'manager')) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Admin or Manager role required.'
    });
  }

  try {
    // Get recent metrics (last 1 month)
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

    const dashboardMetrics = await DashboardMetrics.find({
      timestamp: { $gte: oneMonthAgo }
    })
      .select('-__v -dataPoints')
      .sort({ timestamp: -1 })
      .limit(1000);

    res.json({
      success: true,
      data: {
        totalMetrics: dashboardMetrics.length,
        dashboardMetrics: dashboardMetrics.map(metric => ({
          id: metric._id,
          metricName: metric.metricName,
          category: metric.category,
          value: metric.value,
          timestamp: metric.timestamp
        })),
        exportedAt: new Date().toISOString(),
        exportedBy: req.user.name,
        timeRange: {
          from: oneMonthAgo.toISOString(),
          to: new Date().toISOString()
        }
      }
    });
  } catch (error) {
    console.error('Error fetching dashboard metrics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard metrics'
    });
  }
});
