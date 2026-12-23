const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Helper to sign JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'fallback_secret', {
    expiresIn: '7d',
  });
};

// @desc    Register a new user (FARMER or BUYER)
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      role,
      location,
      locationName,
      businessName,
      businessType,
      preferredCrops,
      capacity,
      pickupAvailability,
      latitude,
      longitude,
    } = req.body;

    // Validate common fields
    if (!name || !email || !password || !phone || !role) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, password, phone, and role.',
      });
    }

    if (!['FARMER', 'BUYER'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role. Must be either FARMER or BUYER.',
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email already exists.',
      });
    }

    // Prepare preferred crops array if buyer
    let formattedPreferredCrops = [];
    if (preferredCrops) {
      if (Array.isArray(preferredCrops)) {
        formattedPreferredCrops = preferredCrops.map((c) => String(c).trim()).filter(Boolean);
      } else if (typeof preferredCrops === 'string') {
        formattedPreferredCrops = preferredCrops
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean);
      }
    }

    const effectiveLocationName = locationName || location || '';

    // Create user
    const newUser = await User.create({
      name,
      email,
      password,
      phone,
      role,
      businessName: role === 'BUYER' ? (businessName || '') : '',
      businessType: role === 'BUYER' ? (businessType || '') : '',
      preferredCrops: role === 'BUYER' ? formattedPreferredCrops : [],
      capacity: role === 'BUYER' ? (capacity || '') : '',
      pickupAvailability: role === 'BUYER' ? Boolean(pickupAvailability) : false,
      locationName: effectiveLocationName,
      latitude: latitude ? Number(latitude) : null,
      longitude: longitude ? Number(longitude) : null,
    });

    const token = generateToken(newUser._id);

    return res.status(201).json({
      success: true,
      message: `${role} registered successfully.`,
      token,
      user: newUser,
    });
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during registration.',
      error: error.message,
    });
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password.',
      });
    }

    // Explicitly select password since schema has select: false
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = generateToken(user._id);

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user,
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error during login.',
      error: error.message,
    });
  }
};

// @desc    Get currently authenticated user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    console.error('Get current user error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving current user.',
      error: error.message,
    });
  }
};

module.exports = {
  register,
  login,
  getMe,
};
