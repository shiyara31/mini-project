const express = require('express');
const router = express.Router();
const {
  adminLogin,
  createAdmin,
  getPendingUsers,
  getVerifiedUsers,
  approveUser,
  rejectUser,
  getBlockchainInfo
} = require('../controllers/adminController');
const { verifyAdmin } = require('../middleware/auth');

// Public routes
router.post('/login', adminLogin);
router.post('/create', createAdmin); // Remove this in production!

// Protected routes
router.get('/pending-users', verifyAdmin, getPendingUsers);
router.get('/verified-users', verifyAdmin, getVerifiedUsers);
router.put('/approve/:userId', verifyAdmin, approveUser);
router.put('/reject/:userId', verifyAdmin, rejectUser);
router.get('/blockchain-info', verifyAdmin, getBlockchainInfo);

module.exports = router;