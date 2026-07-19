const express = require('express');
const router = express.Router();
const {
  createPrescription,
  getDoctorPrescriptions,
  scanPrescription,
  dispensePrescription,
  getPrescriptionHistory
} = require('../controllers/prescriptionController');
const { 
  verifyToken, 
  verifyDoctor, 
  verifyPharmacy, 
  verifyUserStatus 
} = require('../middleware/auth');

// Doctor routes
router.post(
  '/create',
  verifyToken,
  verifyUserStatus,
  verifyDoctor,
  createPrescription
);

router.get(
  '/my-prescriptions',
  verifyToken,
  verifyUserStatus,
  verifyDoctor,
  getDoctorPrescriptions
);

// Pharmacy routes
router.get(
  '/scan/:qrCode',
  verifyToken,
  verifyUserStatus,
  verifyPharmacy,
  scanPrescription
);

router.post(
  '/dispense/:qrCode',
  verifyToken,
  verifyUserStatus,
  verifyPharmacy,
  dispensePrescription
);

// Common routes
router.get(
  '/history/:prescriptionId',
  verifyToken,
  verifyUserStatus,
  getPrescriptionHistory
);

module.exports = router;