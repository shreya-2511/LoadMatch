const express = require('express');
const { body } = require('express-validator');
const {
  createShipment,
  runOptimization,
  getMyShipments,
  getShipment,
  updateShipment,
  selectTruck,
  deleteShipment,
} = require('../controllers/shipmentController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

// Validation rules
const shipmentValidation = [
  body('cargo.description').notEmpty().withMessage('Cargo description is required'),
  body('cargo.weight')
    .isNumeric()
    .withMessage('Weight must be a number'),
  body('cargo.volume')
    .isNumeric()
    .withMessage('Volume must be a number'),
  body('cargo.numberOfBoxes')
    .isInt({ min: 1 })
    .withMessage('Number of boxes must be at least 1'),
  body('destination.city').notEmpty().withMessage('Destination city is required'),
  body('destination.state').notEmpty().withMessage('Destination state is required'),
  body('deadline').isISO8601().withMessage('Valid deadline is required'),
  validate,
];

// Routes
router.get('/my-shipments', protect, authorize('warehouse'), getMyShipments);
router.get('/:id', protect, getShipment);
router.post('/', protect, authorize('warehouse'), shipmentValidation, createShipment);
router.post('/:id/optimize', protect, authorize('warehouse'), runOptimization);
router.put('/:id', protect, authorize('warehouse'), updateShipment);
router.put('/:id/select-truck', protect, authorize('warehouse'), selectTruck);
router.delete('/:id', protect, authorize('warehouse'), deleteShipment);

module.exports = router;
