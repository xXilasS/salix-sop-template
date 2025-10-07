const express = require('express');
const {
  getSubmissions,
  getSubmission,
  createSubmission,
  updateSubmission,
  submitSubmission,
  resubmitSubmission,
  approveSubmission,
  rejectSubmission,
  requestRevision,
  getAuditTrail,
  deleteSubmission
} = require('../controllers/sopSubmission.controller');
const { protect, authorize } = require('../middleware/auth');
const { auditRequest } = require('../middleware/auditMiddleware');
const { sopSubmissionValidationRules } = require('../middleware/validation');
const {
  rateLimits,
  enterpriseAuditLogger,
  tenantIsolation,
  inputValidation,
  complianceMonitoring
} = require('../middleware/enterpriseSecurity.middleware');
const SOPSubmission = require('../models/SOPSubmission');

const router = express.Router();

// ENTERPRISE SECURITY MIDDLEWARE STACK
// Apply security controls in order of importance

// 1. Rate limiting for submission operations
router.use(rateLimits.submissions);

// 2. Input validation and sanitization
router.use(inputValidation);

// 3. Tenant isolation for multi-tenant security
router.use(tenantIsolation);

// 4. Compliance monitoring for regulatory tracking
router.use(complianceMonitoring);

// Resource finder function for audit middleware
router.use((req, res, next) => {
  req.findResourceById = async(id) => {
    return SOPSubmission.findById(id);
  };
  next();
});

// Legacy audit middleware (keeping for compatibility)
router.use(auditRequest('sop_submission'));

// ENTERPRISE ACCESS CONTROL - Option 2 (Open Access) Implementation
// Routes accessible to all authenticated users with enhanced audit logging

router.get('/',
  enterpriseAuditLogger('view_submissions', 'sop_submission'),
  getSubmissions
);

router.get('/:id',
  enterpriseAuditLogger('view_submission', 'sop_submission'),
  getSubmission
);

// ENTERPRISE QA OPERATIONS - Enhanced with audit logging
router.post(
  '/',
  authorize('qa', 'admin'),
  enterpriseAuditLogger('create_submission', 'sop_submission'),
  sopSubmissionValidationRules.create,
  createSubmission
);

// Route for submitting a draft submission
router.put(
  '/:id/submit',
  authorize('qa', 'admin'),
  enterpriseAuditLogger('submit_submission', 'sop_submission'),
  submitSubmission
);

// Route for resubmitting corrected submission
router.put(
  '/:id/resubmit',
  authorize('qa', 'admin'),
  enterpriseAuditLogger('resubmit_submission', 'sop_submission'),
  resubmitSubmission
);

// ENTERPRISE COMPLIANCE OPERATIONS - Critical audit logging
router.put(
  '/:id/approve',
  authorize('admin', 'usda'),
  enterpriseAuditLogger('approve_submission', 'sop_submission'),
  approveSubmission
);

router.put(
  '/:id/reject',
  authorize('admin', 'usda'),
  enterpriseAuditLogger('reject_submission', 'sop_submission'),
  rejectSubmission
);

// Route for requesting revision
router.put(
  '/:id/request-revision',
  authorize('admin', 'usda'),
  enterpriseAuditLogger('request_revision', 'sop_submission'),
  requestRevision
);

// Route for audit trail (Admin and USDA only)
router.get(
  '/:id/audit-trail',
  authorize('admin', 'usda'),
  enterpriseAuditLogger('view_audit_trail', 'sop_submission'),
  getAuditTrail
);

// ENTERPRISE MODIFICATION OPERATIONS - Ownership-based access with audit
router.put(
  '/:id',
  enterpriseAuditLogger('update_submission', 'sop_submission'),
  updateSubmission
);

router.delete(
  '/:id',
  enterpriseAuditLogger('delete_submission', 'sop_submission'),
  deleteSubmission
);

module.exports = router;
