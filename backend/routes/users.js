const express = require('express');
const router = express.Router();
const { register, login, getProfile } = require('../controllers/userController');
const { verifyToken, verifyUserStatus } = require('../middleware/auth');

const upload = require('../middleware/upload');

// Public routes
router.post('/register', upload.single('certificate'), register);
router.post('/login', login);

// Protected routes
router.get('/profile', verifyToken, verifyUserStatus, getProfile);

module.exports = router;