const express = require('express');
const router = express.Router();
const {
  authUser,
  registerUser,
  verifyEmail,
  resendVerificationEmail,
  getUsers,
  updateUserPermissions,
} = require('../controllers/userController.js');
const { protect, requireSuperAdmin } = require('../middleware/authMiddleware.js');

// Auth / registro / verificación (públicos)
router.post('/login', authUser);
router.post('/', registerUser);
router.get('/verify/:token', verifyEmail);
router.post('/resend-verification', resendVerificationEmail);

// Gestión de usuarios (únicamente SuperAdmin)
router.route('/')
  .get(protect, requireSuperAdmin, getUsers);

router.route('/:id')
  .patch(protect, requireSuperAdmin, updateUserPermissions);

module.exports = router;
