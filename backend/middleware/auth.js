const jwt = require('jsonwebtoken');
const { db } = require('../config/database');

// Verify JWT token
const verifyToken = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(403).json({ 
      success: false, 
      message: 'No token provided' 
    });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid or expired token' 
      });
    }
    req.userId = decoded.id;
    req.userType = decoded.type;
    next();
  });
};

// Verify user is doctor
const verifyDoctor = (req, res, next) => {
  if (req.userType !== 'doctor') {
    return res.status(403).json({ 
      success: false, 
      message: 'Access denied. Doctor only.' 
    });
  }
  next();
};

// Verify user is pharmacy
const verifyPharmacy = (req, res, next) => {
  if (req.userType !== 'pharmacy') {
    return res.status(403).json({ 
      success: false, 
      message: 'Access denied. Pharmacy only.' 
    });
  }
  next();
};

// Verify user is verified (not pending)
const verifyUserStatus = (req, res, next) => {
  db.get(
    'SELECT status FROM users WHERE id = ?',
    [req.userId],
    (err, user) => {
      if (err) {
        return res.status(500).json({ 
          success: false, 
          message: 'Database error' 
        });
      }

      if (!user || user.status !== 'verified') {
        return res.status(403).json({ 
          success: false, 
          message: 'Account not verified yet' 
        });
      }

      next();
    }
  );
};

// Verify admin token
const verifyAdmin = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];

  if (!token) {
    return res.status(403).json({ 
      success: false, 
      message: 'No token provided' 
    });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err || decoded.role !== 'admin') {
      return res.status(401).json({ 
        success: false, 
        message: 'Admin access required' 
      });
    }
    req.adminId = decoded.id;
    next();
  });
};

module.exports = {
  verifyToken,
  verifyDoctor,
  verifyPharmacy,
  verifyUserStatus,
  verifyAdmin
};