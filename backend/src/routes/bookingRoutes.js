const express = require('express');
const { body } = require('express-validator');
const {
  createBooking,
  getWarehouseBookings,
  getDealerBookings,
  getBooking,
  approveBooking,
  rejectBooking,
  updateBookingStatus,
  cancelBooking,
} = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

// Validation rules
const bookingValidation = [
  body('shipmentId').notEmpty().withMessage('Shipment ID is required'),
  body('truckId').notEmpty().withMessage('Truck ID is required'),
  validate,
];

// Routes
router.get('/warehouse', protect, authorize('warehouse'), getWarehouseBookings);
router.get('/dealer', protect, authorize('dealer'), getDealerBookings);
router.get('/:id', protect, getBooking);
router.post('/', protect, authorize('warehouse'), bookingValidation, createBooking);
router.put('/:id/approve', protect, authorize('dealer'), approveBooking);
router.put('/:id/reject', protect, authorize('dealer'), rejectBooking);
router.put('/:id/status', protect, authorize('dealer'), updateBookingStatus);
router.delete('/:id', protect, cancelBooking);

module.exports = router;
