const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../config/database');
const blockchain = require('../utils/blockchain');

// Admin login
const adminLogin = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username and password are required'
      });
    }

    // Check if admin exists
    db.get(
      'SELECT * FROM admins WHERE username = ?',
      [username],
      async (err, admin) => {
        if (err) {
          return res.status(500).json({
            success: false,
            message: 'Database error'
          });
        }

        if (!admin) {
          return res.status(401).json({
            success: false,
            message: 'Invalid credentials'
          });
        }

        // Verify password
        const isValidPassword = await bcrypt.compare(password, admin.password);

        if (!isValidPassword) {
          return res.status(401).json({
            success: false,
            message: 'Invalid credentials'
          });
        }

        // Generate JWT token
        const token = jwt.sign(
          { id: admin.id, role: 'admin' },
          process.env.JWT_SECRET,
          { expiresIn: '7d' }
        );

        res.json({
          success: true,
          message: 'Login successful',
          data: {
            token,
            admin: {
              id: admin.id,
              username: admin.username
            }
          }
        });
      }
    );
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// Create admin (only for initial setup - should be removed in production)
const createAdmin = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username and password are required'
      });
    }

    // Check if admin already exists
    db.get(
      'SELECT * FROM admins WHERE username = ?',
      [username],
      async (err, existingAdmin) => {
        if (err) {
          return res.status(500).json({
            success: false,
            message: 'Database error'
          });
        }

        if (existingAdmin) {
          return res.status(400).json({
            success: false,
            message: 'Admin already exists'
          });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);
        const adminId = uuidv4();
        const now = Date.now();

        db.run(
          'INSERT INTO admins (id, username, password, created_at) VALUES (?, ?, ?, ?)',
          [adminId, username, hashedPassword, now],
          function (err) {
            if (err) {
              return res.status(500).json({
                success: false,
                message: 'Failed to create admin'
              });
            }

            res.status(201).json({
              success: true,
              message: 'Admin created successfully',
              data: {
                id: adminId,
                username
              }
            });
          }
        );
      }
    );
  } catch (error) {
    console.error('Create admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// Get all pending users
const getPendingUsers = (req, res) => {
  db.all(
    'SELECT id, name, email, type, license_id, phone, address, certificate_path, created_at FROM users WHERE status = "pending" ORDER BY created_at ASC',
    [],
    (err, users) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Database error'
        });
      }

      const parsedUsers = users.map(u => {
        let certPath = u.certificate_path;
        if (certPath) {
          const normalizedPath = certPath.replace(/\\/g, '/');
          const uploadsIndex = normalizedPath.indexOf('uploads/');
          if (uploadsIndex !== -1) {
            certPath = normalizedPath.substring(uploadsIndex);
          }
        }
        return {
          ...u,
          certificate_path: certPath,
          createdAt: new Date(u.created_at).toISOString()
        };
      });

      res.json({
        success: true,
        data: parsedUsers
      });
    }
  );
};

// Get all verified users
const getVerifiedUsers = (req, res) => {
  db.all(
    'SELECT id, name, email, type, license_id, phone, address, block_hash, created_at FROM users WHERE status = "verified" ORDER BY created_at DESC',
    [],
    (err, users) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Database error'
        });
      }

      const parsedUsers = users.map(u => ({
        ...u,
        createdAt: new Date(u.created_at).toISOString()
      }));

      res.json({
        success: true,
        data: parsedUsers
      });
    }
  );
};

// Approve user registration
const approveUser = (req, res) => {
  const { userId } = req.params;

  db.get(
    'SELECT * FROM users WHERE id = ?',
    [userId],
    (err, user) => {
      if (err) {
        console.error('Database error:', err);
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

      if (user.status !== 'pending') {
        return res.status(400).json({
          success: false,
          message: 'User is not pending approval'
        });
      }

      // Add user to blockchain
      const blockHash = blockchain.addUserToBlockchain({
        id: user.id,
        name: user.name,
        email: user.email,
        type: user.type,
        licenseId: user.license_id
      });

      // Update user status
      const now = Date.now();
      db.run(
        'UPDATE users SET status = ?, block_hash = ?, updated_at = ? WHERE id = ?',
        ['verified', blockHash, now, userId],
        function (err) {
          if (err) {
            console.error('Update error:', err);
            return res.status(500).json({
              success: false,
              message: 'Failed to approve user',
              error: err.message
            });
          }

          console.log(`✅ User ${userId} approved successfully`);

          res.json({
            success: true,
            message: 'User approved and added to blockchain',
            data: {
              userId,
              blockHash,
              status: 'verified'
            }
          });
        }
      );
    }
  );
};

// Reject user registration
const rejectUser = (req, res) => {
  const { userId } = req.params;
  const { reason } = req.body;

  db.get(
    'SELECT * FROM users WHERE id = ?',
    [userId],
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

      if (user.status !== 'pending') {
        return res.status(400).json({
          success: false,
          message: 'User is not pending approval'
        });
      }

      // Update user status - FIXED
      const now = Date.now();
      db.run(
        'UPDATE users SET status = ?, updated_at = ? WHERE id = ?',
        ['rejected', now, userId],
        function (err) {
          if (err) {
            return res.status(500).json({
              success: false,
              message: 'Failed to reject user'
            });
          }

          res.json({
            success: true,
            message: 'User registration rejected',
            data: {
              userId,
              status: 'rejected',
              reason: reason || 'No reason provided'
            }
          });
        }
      );
    }
  );
};

// Get blockchain info
const getBlockchainInfo = (req, res) => {
  const info = blockchain.getChainInfo();
  res.json({
    success: true,
    data: info
  });
};

module.exports = {
  adminLogin,
  createAdmin,
  getPendingUsers,
  getVerifiedUsers,
  approveUser,
  rejectUser,
  getBlockchainInfo
};