const express = require('express');
const {
  getBillingById,
  createBilling,
  payBilling,
  getBillingReports,
} = require('../controllers/billingController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/reports', protect, authorize('admin'), getBillingReports);
router.get('/:id', protect, authorize('admin', 'patient'), getBillingById);
router.post('/', protect, authorize('admin', 'doctor'), createBilling);
router.put('/:id/pay', protect, authorize('admin', 'patient'), payBilling);

module.exports = router;
