const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  getSOPSubmissionsData,
  getSOPTemplatesData,
  getUserData,
  getSystemConfiguration,
  getTenantData,
  getLocationData,
  getFormFieldDefinitions,
  getFileAttachments,
  getAuditLogs,
  getComplianceRules,
  getUserSettings,
  getRBACRoles,
  getNotifications,
  getEmailTemplates,
  getConversations,
  getDashboardMetrics
} = require('../controllers/backup.controller');

// All backup routes require authentication
router.use(protect);

// SOP Submissions data (Admin/Manager only)
router.get('/sop-submissions', getSOPSubmissionsData);

// SOP Templates data (Admin/Manager only)
router.get('/sop-templates', getSOPTemplatesData);

// User data (Admin only - sensitive)
router.get('/user-data', getUserData);

// System configuration (Admin/Manager only)
router.get('/system-configuration', getSystemConfiguration);

// Tenant data (Admin/Manager only)
router.get('/tenant-data', getTenantData);

// Location data (Admin/Manager only)
router.get('/location-data', getLocationData);

// Form field definitions (Admin/Manager only)
router.get('/form-field-definitions', getFormFieldDefinitions);

// File attachments (Admin/Manager only)
router.get('/file-attachments', getFileAttachments);

// Audit logs (Admin/Manager only)
router.get('/audit-logs', getAuditLogs);

// Compliance rules (Admin/Manager only)
router.get('/compliance-rules', getComplianceRules);

// User settings (Admin/Manager only)
router.get('/user-settings', getUserSettings);

// RBAC roles (Admin only - sensitive)
router.get('/rbac-roles', getRBACRoles);

// Notifications (Admin/Manager only)
router.get('/notifications', getNotifications);

// Email templates (Admin/Manager only)
router.get('/email-templates', getEmailTemplates);

// Conversations (Admin only - sensitive)
router.get('/conversations', getConversations);

// Dashboard metrics (Admin/Manager only)
router.get('/dashboard-metrics', getDashboardMetrics);

module.exports = router;
