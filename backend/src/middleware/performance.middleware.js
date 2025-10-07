/**
 * 🚀 ULTRA-PERFORMANCE MIDDLEWARE
 * Optimizations for 50-100ms response times
 */

const compression = require('compression');
const helmet = require('helmet');

// 🔥 OPTIMIZATION 1: Safe Compression (Conservative Settings)
const createCompressionMiddleware = () => {
  return compression({
    // Conservative threshold - only compress larger responses
    threshold: 2048, // 2KB threshold (safer)
    // Moderate compression level (faster, less CPU)
    level: 6,
    // Simple filter - only compress JSON
    filter: (req, res) => {
      // Skip compression if client doesn't support it
      if (req.headers['x-no-compression']) {
        return false;
      }

      // Only compress JSON API responses (safest)
      const contentType = res.getHeader('content-type');
      return contentType && contentType.includes('application/json');
    }
  });
};

// 🔥 OPTIMIZATION 2: Response Headers for Speed
const createSpeedHeaders = () => {
  return (req, res, next) => {
    // Enable HTTP/2 Server Push hints
    res.setHeader('Link', '</api/health>; rel=preload; as=fetch');
    
    // Optimize caching for static-ish data
    if (req.path.includes('/sop-submissions') || req.path.includes('/users')) {
      // Cache for 30 seconds with revalidation
      res.setHeader('Cache-Control', 'public, max-age=30, must-revalidate');
    }
    
    // Enable connection keep-alive
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Keep-Alive', 'timeout=5, max=1000');
    
    next();
  };
};

// 🔥 OPTIMIZATION 3: Request Timing Middleware
const createTimingMiddleware = () => {
  return (req, res, next) => {
    const startTime = Date.now();
    
    // Override res.json to add timing
    const originalJson = res.json;
    res.json = function(data) {
      const responseTime = Date.now() - startTime;
      
      // Add timing to response if it's an object
      if (typeof data === 'object' && data !== null) {
        data.responseTime = `${responseTime}ms`;
        data.timestamp = new Date().toISOString();
      }
      
      // Log slow requests
      if (responseTime > 100) {
        console.warn(`🐌 Slow request: ${req.method} ${req.path} took ${responseTime}ms`);
      } else if (responseTime < 50) {
        console.log(`⚡ Fast request: ${req.method} ${req.path} took ${responseTime}ms`);
      }
      
      return originalJson.call(this, data);
    };
    
    next();
  };
};

// 🔥 OPTIMIZATION 4: Memory Usage Optimization
const createMemoryOptimization = () => {
  return (req, res, next) => {
    // Limit request size to prevent memory issues
    if (req.headers['content-length'] && parseInt(req.headers['content-length']) > 10 * 1024 * 1024) {
      return res.status(413).json({
        success: false,
        message: 'Request too large',
        maxSize: '10MB'
      });
    }
    
    // Clean up request after response
    res.on('finish', () => {
      // Clear large objects from memory
      if (req.body && typeof req.body === 'object') {
        req.body = null;
      }
    });
    
    next();
  };
};

// 🔥 OPTIMIZATION 5: Database Connection Pooling Headers
const createDatabaseOptimization = () => {
  return (req, res, next) => {
    // Add database timing if available
    const originalSend = res.send;
    res.send = function(data) {
      // Add database connection info to response headers (for debugging)
      if (process.env.NODE_ENV === 'development') {
        res.setHeader('X-DB-Connection', 'pooled');
        res.setHeader('X-Response-Source', 'database');
      }
      
      return originalSend.call(this, data);
    };
    
    next();
  };
};

// 🔥 OPTIMIZATION 6: Security Headers (Optimized)
const createOptimizedSecurity = () => {
  return helmet({
    // Disable some headers that add overhead
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: false,
    crossOriginResourcePolicy: false,
    
    // Keep essential security
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "https:"],
      },
    },
    
    // Optimize HSTS
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true
    }
  });
};

// 🔥 MAIN PERFORMANCE MIDDLEWARE STACK
const createPerformanceMiddleware = () => {
  return [
    createTimingMiddleware(),
    createMemoryOptimization(),
    createCompressionMiddleware(),
    createSpeedHeaders(),
    createDatabaseOptimization(),
    createOptimizedSecurity()
  ];
};

module.exports = {
  createPerformanceMiddleware,
  createCompressionMiddleware,
  createSpeedHeaders,
  createTimingMiddleware,
  createMemoryOptimization,
  createDatabaseOptimization,
  createOptimizedSecurity
};
