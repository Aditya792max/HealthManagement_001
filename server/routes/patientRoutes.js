const express = require('express');
const {
  getPatients,
  getPatientById,
  createPatient,
  updatePatient,
  deletePatient,
  getPatientHistory,
} = require('../controllers/patientController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', protect, authorize('admin', 'doctor', 'patient'), getPatients);
router.post('/', protect, authorize('admin', 'patient'), createPatient);
router.put('/:id', protect, authorize('admin', 'patient'), updatePatient);
router.delete('/:id', protect, authorize('admin'), deletePatient);
router.get('/:id/history', protect, authorize('admin', 'doctor', 'patient'), getPatientHistory);
router.get('/:id', protect, authorize('admin', 'doctor', 'patient'), getPatientById);

module.exports = router;
