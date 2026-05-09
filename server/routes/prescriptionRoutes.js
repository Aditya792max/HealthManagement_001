const express = require('express');
const {
  getPrescriptionById,
  getPatientPrescriptions,
  createPrescription,
  updatePrescription,
} = require('../controllers/prescriptionController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/patient/:patientId', protect, authorize('admin', 'doctor', 'patient'), getPatientPrescriptions);
router.get('/:id', protect, authorize('admin', 'doctor', 'patient'), getPrescriptionById);
router.post('/', protect, authorize('admin', 'doctor'), createPrescription);
router.put('/:id', protect, authorize('admin', 'doctor'), updatePrescription);

module.exports = router;
