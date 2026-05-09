const express = require('express');
const {
  getDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  deleteDoctor,
  getDoctorSchedule,
} = require('../controllers/doctorController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', protect, authorize('admin', 'doctor', 'patient'), getDoctors);
router.post('/', protect, authorize('admin', 'doctor'), createDoctor);
router.put('/:id', protect, authorize('admin', 'doctor'), updateDoctor);
router.delete('/:id', protect, authorize('admin'), deleteDoctor);
router.get('/:id/schedule', protect, authorize('admin', 'doctor'), getDoctorSchedule);
router.get('/:id', protect, authorize('admin', 'doctor', 'patient'), getDoctorById);

module.exports = router;
