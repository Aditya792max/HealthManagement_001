const express = require('express');
const { updateUserRole, deleteUser, getAuditLogs } = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.put('/users/:id/role', protect, authorize('admin'), updateUserRole);
router.delete('/users/:id', protect, authorize('admin'), deleteUser);
router.get('/logs', protect, authorize('admin'), getAuditLogs);

module.exports = router;
