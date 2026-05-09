const express = require('express');
const {
  getPatientRecords,
  createRecordForPatient,
  updateRecord,
  deleteRecordUpload,
  downloadRecord,
} = require('../controllers/recordController');
const { protect, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

router.post(
  '/patients/:id',
  protect,
  authorize('admin', 'doctor'),
  upload.array('attachments', 5),
  createRecordForPatient,
);
router.put(
  '/:id',
  protect,
  authorize('admin', 'doctor'),
  upload.array('attachments', 5),
  updateRecord,
);
router.delete('/:id/upload', protect, authorize('admin', 'doctor'), deleteRecordUpload);
router.get('/:id/download', protect, authorize('admin', 'doctor', 'patient'), downloadRecord);
router.get('/patient/:id', protect, authorize('admin', 'doctor', 'patient'), getPatientRecords);

module.exports = router;
