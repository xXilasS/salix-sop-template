/**
 * ENTERPRISE SECURITY MIDDLEWARE
 * Advanced security controls for meat processing facility compliance
 * Implements industry-standard security patterns for SOP management
 */

const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const { logger } = require('../utils/logger');

/**
 * ENTERPRISE RATE LIMITING
 * Protects against abuse while allowing normal operations
 */
const createRateLimit = (windowMs, max, message, skipSuccessfulRequests = true) => {
  return rateLimit({
    windowMs,
    max,
    message: {
      success: false,
      message,
      retryAfter: Math.ceil(windowMs / 1000)
    },
    skipSuccessfulRequests,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      logger.warn('Rate limit exceeded:', {
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        path: req.path,
        method: req.method,
        userId: req.user?._id,
        timestamp: new Date()
      });
      
      res.status(429).json({
        success: false,
        message: 'Too many requests. Please try again later.',
        retryAfter: Math.ceil(windowMs / 1000)
      });
    }
  });
};

// Different rate limits for different operations
const rateLimits = {
  // General API access - generous for normal operations
  general: createRateLimit(15 * 60 * 1000, 1000, 'Too many requests from this IP'),
  
  // Authentication - stricter to prevent brute force
  auth: createRateLimit(15 * 60 * 1000, 10, 'Too many authentication attempts'),
  
  // SOP submissions - moderate to allow batch operations
  submissions: createRateLimit(60 * 1000, 50, 'Too many submission requests'),
  
  // Admin operations - strict for security
  admin: createRateLimit(60 * 1000, 20, 'Too many admin requests'),
  
  // File uploads - very strict due to resource usage
  uploads: createRateLimit(60 * 1000, 5, 'Too many file uploads')
};

/**
 * ENTERPRISE AUDIT LOGGING MIDDLEWARE
 * Comprehensive logging for compliance and security monitoring
 */
const enterpriseAuditLogger = (action, resourceType) => {
  return (req, res, next) => {
    const startTime = Date.now();
    
    // Capture request details
    const auditData = {
      action,
      resourceType,
      userId: req.user?._id,
      userEmail: req.user?.email,
      userRole: req.user?.role?.name || req.user?.legacyRole || req.user?.role,
      tenantId: req.user?.tenant,
      method: req.method,
      path: req.path,
      query: req.query,
      params: req.params,
      ipAddress: req.headers['x-forwarded-for'] || req.socket.remoteAddress,
      userAgent: req.headers['user-agent'],
      timestamp: new Date(),
      sessionId: req.sessionID,
      requestId: req.headers['x-request-id'] || `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };

    // Add request ID to response headers for tracking
    res.setHeader('X-Request-ID', auditData.requestId);

    // Capture response details
    const originalSend = res.send;
    res.send = function(data) {
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      
      const responseAudit = {
        ...auditData,
        statusCode: res.statusCode,
        responseTime,
        success: res.statusCode < 400,
        dataSize: Buffer.byteLength(data || '', 'utf8'),
        endTime: new Date()
      };

      // Log based on status code and action sensitivity
      if (res.statusCode >= 400) {
        logger.error('Enterprise Audit - Error:', responseAudit);
      } else if (['create', 'update', 'delete', 'approve', 'reject'].includes(action)) {
        logger.warn('Enterprise Audit - Sensitive Action:', responseAudit);
      } else {
        logger.info('Enterprise Audit - Access:', responseAudit);
      }

      // Call original send
      originalSend.call(this, data);
    };

    next();
  };
};

/**
 * TENANT ISOLATION MIDDLEWARE
 * Ensures multi-tenant security for enterprise deployments
 */
const tenantIsolation = (req, res, next) => {
  // Skip for system-level operations
  if (req.path.startsWith('/api/system') || req.path.startsWith('/api/health')) {
    return next();
  }

  // Ensure user has tenant assignment
  if (!req.user?.tenant) {
    logger.error('Tenant isolation violation - No tenant assigned:', {
      userId: req.user?._id,
      userEmail: req.user?.email,
      path: req.path,
      method: req.method,
      timestamp: new Date()
    });

    return res.status(403).json({
      success: false,
      message: 'Access denied: No tenant assignment',
      code: 'TENANT_ISOLATION_VIOLATION'
    });
  }

  // Add tenant filter to query operations
  if (['GET'].includes(req.method)) {
    req.tenantFilter = { tenant: req.user.tenant };
  }

  // Validate tenant access for write operations
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    req.tenantId = req.user.tenant;
  }

  next();
};

/**
 * SECURITY HEADERS MIDDLEWARE
 * Enterprise-grade security headers for compliance
 */
const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'", "https://api.railway.app"],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: []
    }
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
  noSniff: true,
  frameguard: { action: 'deny' },
  xssFilter: true,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' }
});

/**
 * INPUT VALIDATION MIDDLEWARE
 * Sanitizes and validates input for security
 */
const inputValidation = (req, res, next) => {
  // Sanitize common injection patterns
  const sanitizeValue = (value) => {
    if (typeof value === 'string') {
      // Remove potential script injections
      return value
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/javascript:/gi, '')
        .replace(/on\w+\s*=/gi, '');
    }
    return value;
  };

  // Recursively sanitize object
  const sanitizeObject = (obj) => {
    if (obj && typeof obj === 'object') {
      for (const key in obj) {
        if (obj.hasOwnProperty(key)) {
          obj[key] = sanitizeObject(obj[key]);
        }
      }
    } else {
      obj = sanitizeValue(obj);
    }
    return obj;
  };

  // Sanitize request body
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }

  // Sanitize query parameters
  if (req.query) {
    req.query = sanitizeObject(req.query);
  }

  next();
};

/**
 * COMPLIANCE MONITORING MIDDLEWARE
 * Tracks compliance-related activities for audit trails
 */
const complianceMonitoring = (req, res, next) => {
  // Track compliance-sensitive operations
  const complianceActions = [
    'approve_submission',
    'reject_submission',
    'request_revision',
    'submit_sop',
    'create_template',
    'update_template',
    'delete_submission'
  ];

  const action = req.route?.path?.includes('approve') ? 'approve_submission' :
                 req.route?.path?.includes('reject') ? 'reject_submission' :
                 req.route?.path?.includes('submit') ? 'submit_sop' :
                 req.method === 'POST' && req.path.includes('sop-submissions') ? 'create_submission' :
                 req.method === 'DELETE' ? 'delete_submission' : 'access_data';

  if (complianceActions.includes(action)) {
    const complianceLog = {
      action,
      userId: req.user?._id,
      userRole: req.user?.role?.name || req.user?.legacyRole || req.user?.role,
      resourceId: req.params?.id,
      resourceType: req.path.includes('sop-submissions') ? 'sop_submission' : 
                   req.path.includes('sop-templates') ? 'sop_template' : 'unknown',
      timestamp: new Date(),
      ipAddress: req.headers['x-forwarded-for'] || req.socket.remoteAddress,
      userAgent: req.headers['user-agent'],
      complianceLevel: 'high',
      regulatoryImpact: true
    };

    logger.warn('Compliance Action Detected:', complianceLog);
  }

  next();
};

module.exports = {
  rateLimits,
  enterpriseAuditLogger,
  tenantIsolation,
  securityHeaders,
  inputValidation,
  complianceMonitoring
};
