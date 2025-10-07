const User = require('../models/User');
const { generateToken } = require('../utils/jwtUtils');
const { logIpAddress } = require('../utils/ipLogger');
const { logger } = require('../utils/logger');

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
exports.register = async(req, res) => {
  try {
    const { name, email, password, role } = req.body;

    // Basic validation
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password'
      });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email'
      });
    }

    // Password length validation
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters'
      });
    }

    // Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'User already exists'
      });
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      role: role || 'qa' // Default to QA role if not specified
    });

    if (user) {
      res.status(201).json({
        success: true,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role
        },
        token: generateToken(user._id)
      });
    }
  } catch (error) {
    logger.error('Register error:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      ...(process.env.NODE_ENV === 'development' && { details: error.message })
    });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async(req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      });
    }

    // DEVELOPMENT MODE: Disabled - now using real database
    // if (process.env.NODE_ENV === 'development' && email === 'admin@salix.com' && password === 'admin123') {
    //   console.log('🔧 Development mode: Using hardcoded admin user');
    //   const devUser = {
    //     _id: 'dev-admin-id',
    //     name: 'Admin User',
    //     email: 'admin@salix.com',
    //     role: 'admin',
    //     legacyRole: 'admin'
    //   };
    //   const token = generateToken('dev-admin-id');
    //   return res.status(200).json({
    //     success: true,
    //     user: devUser,
    //     token
    //   });
    // }

    // Normal database lookup for production or other credentials
    const user = await User.findOne({ email }).populate('role').select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if password matches
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // At this point, we have a valid user from database
    // Update last login timestamp and increment login count
    await User.findByIdAndUpdate(user._id, {
      lastLogin: new Date(),
      $inc: { loginCount: 1 }
    });

    // Generate token
    const token = generateToken(user._id);

    // Log IP address, user agent, and username for security audit
    const ipAddress = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];
    logIpAddress(ipAddress, userAgent, user.name || user.email);

    // Determine the role to return (RBAC role or legacy role)
    let userRole = user.legacyRole || 'qa'; // Default fallback

    // Use RBAC role if available (populated)
    if (user.role && typeof user.role === 'object' && user.role.name) {
      userRole = user.role.name;
    }
    // Fall back to legacy role if RBAC role is a string
    else if (user.role && typeof user.role === 'string') {
      userRole = user.role;
    }

    const cookieOptions = {
      httpOnly: true,
      expires: new Date(Date.now() + parseInt(process.env.JWT_COOKIE_EXPIRE || '7') * 24 * 60 * 60 * 1000),
      secure: process.env.NODE_ENV === 'production'
    };

    res.status(200).cookie('token', token, cookieOptions).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: userRole,
        legacyRole: user.legacyRole,
        rbacRole: user.role // Include RBAC role for future use
      },
      token
    });
  } catch (error) {
    // Use proper logging instead of console.error
    logger.error('Login error:', { error: error.message, stack: error.stack });

    res.status(500).json({
      success: false,
      message: 'Internal server error',
      ...(process.env.NODE_ENV === 'development' && { details: error.message })
    });
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async(req, res) => {
  try {
    const user = await User.findById(req.user._id);

    res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    logger.error('Get Me error:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      ...(process.env.NODE_ENV === 'development' && { details: error.message })
    });
  }
};

// @desc    Log user out
// @route   POST /api/auth/logout
// @access  Private
exports.logout = (req, res) => {
  res.cookie('token', 'none', {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true
  });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully'
  });
};

// @desc    Change user password
// @route   PUT /api/auth/change-password
// @access  Private
exports.changePassword = async(req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Validation
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide current password and new password'
      });
    }

    // Password length validation
    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters'
      });
    }

    // Get user with password field
    const user = await User.findById(req.user._id).select('+password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check current password
    const isCurrentPasswordValid = await user.matchPassword(currentPassword);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Update password (will be hashed by pre-save middleware)
    user.password = newPassword;
    await user.save();

    // Log the password change for security audit
    const ipAddress = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'];
    logger.info('Password changed:', {
      userId: user._id,
      email: user.email,
      ipAddress,
      userAgent,
      timestamp: new Date()
    });

    res.status(200).json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    logger.error('Change password error:', { error: error.message, stack: error.stack });
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      ...(process.env.NODE_ENV === 'development' && { details: error.message })
    });
  }
};
