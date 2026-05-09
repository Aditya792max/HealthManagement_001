const express = require('express');
const {
  getAppointments,
  getAppointmentById,
  bookAppointment,
  rescheduleAppointment,
  cancelAppointment,
} = require('../controllers/appointmentController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', protect, authorize('admin', 'doctor', 'patient'), getAppointments);
router.get('/:id', protect, authorize('admin', 'doctor', 'patient'), getAppointmentById);
router.post('/book', protect, authorize('admin', 'patient'), bookAppointment);
router.put('/:id/reschedule', protect, authorize('admin', 'doctor', 'patient'), rescheduleAppointment);
router.delete('/:id/cancel', protect, authorize('admin', 'doctor', 'patient'), cancelAppointment);

module.exports = router;
