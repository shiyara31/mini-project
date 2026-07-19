const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../config/database');

// Register new user (doctor or pharmacy)
const register = async (req, res) => {
  try {
    const { name, email, password, type, licenseId, phone, address } = req.body;
    const certificatePath = req.file ? 'uploads/certificates/' + req.file.filename : null;

    // Validate input
    if (!name || !email || !password || !type || !licenseId || !phone || !address) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    if (!certificatePath) {
      return res.status(400).json({
        success: false,
        message: 'Certificate document is required'
      });
    }

    if (!['doctor', 'pharmacy'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user type'
      });
    }

    // Check if user already exists
    db.get(
      'SELECT * FROM users WHERE email = ? OR license_id = ?',
      [email, licenseId],
      async (err, existingUser) => {
        if (err) {
          return res.status(500).json({
            success: false,
            message: 'Database error'
          });
        }

        if (existingUser) {
          return res.status(400).json({
            success: false,
            message: 'User with this email or license ID already exists'
          });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user
        const userId = uuidv4();
        const now = Date.now();

        db.run(
          `INSERT INTO users (id, name, email, password, type, license_id, phone, address, status, certificate_path, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)`,
          [userId, name, email, hashedPassword, type, licenseId, phone, address, certificatePath, now, now],
          function (err) {
            if (err) {
              console.error('DB INSERT ERROR:', err);
              return res.status(500).json({
                success: false,
                message: 'Failed to create user'
              });
            }

            res.status(201).json({
              success: true,
              message: 'Registration successful. Waiting for admin verification.',
              data: {
                id: userId,
                name,
                email,
                type,
                status: 'pending'
              }
            });
          }
        );
      }
    );
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// Login user
const login = async (req, res) => {
  try {
    const { email, password, type } = req.body;

    if (!email || !password || !type) {
      return res.status(400).json({
        success: false,
        message: 'Email, password, and type are required'
      });
    }

    // Find user by email and type
    db.get(
      'SELECT * FROM users WHERE email = ? AND type = ?',
      [email, type],
      async (err, user) => {
        if (err) {
          return res.status(500).json({
            success: false,
            message: 'Database error'
          });
        }

        if (!user) {
          return res.status(401).json({
            success: false,
            message: 'Invalid credentials'
          });
        }

        // Verify password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
          return res.status(401).json({
            success: false,
            message: 'Invalid credentials'
          });
        }

        if (user.status === 'pending') {
          return res.status(403).json({
            success: false,
            message: 'Account pending verification'
          });
        }

        if (user.status === 'rejected') {
          return res.status(403).json({
            success: false,
            message: 'Account has been rejected'
          });
        }

        // Generate JWT token
        const token = jwt.sign(
          { id: user.id, type: user.type },
          process.env.JWT_SECRET,
          { expiresIn: '7d' }
        );

        res.json({
          success: true,
          message: 'Login successful',
          data: {
            token,
            user: {
              id: user.id,
              name: user.name,
              email: user.email,
              type: user.type,
              licenseId: user.license_id,
              phone: user.phone,
              address: user.address,
              status: user.status
            }
          }
        });
      }
    );
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// Get user profile
const getProfile = (req, res) => {
  db.get(
    'SELECT id, name, email, type, license_id, phone, address, status, block_hash FROM users WHERE id = ?',
    [req.userId],
    (err, user) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Database error'
        });
      }

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.json({
        success: true,
        data: user
      });
    }
  );
};

module.exports = {
  register,
  login,
  getProfile
};