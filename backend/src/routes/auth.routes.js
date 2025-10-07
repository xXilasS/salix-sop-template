const express = require('express');
const { register, login, logout, getMe, changePassword } = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth');
const { auditAuth } = require('../middleware/auditMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', auditAuth('login'), login);
router.post('/logout', auditAuth('logout'), logout);
router.get('/me', protect, getMe);
router.put('/change-password', protect, auditAuth('change_password'), changePassword);

module.exports = router;
