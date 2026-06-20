const express = require('express');
const { body } = require('express-validator');
const {
  addTruck,
  getMyTrucks,
  getAllTrucks,
  getTruck,
  updateTruck,
  deleteTruck,
  updateTruckStatus,
  getTruckAnalytics,
} = require('../controllers/truckController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

// Validation rules
const truckValidation = [
  body('truckNumber').notEmpty().withMessage('Truck number is required'),
  body('truckType').notEmpty().withMessage('Truck type is required'),
  body('capacity.weight')
    .isNumeric()
    .withMessage('Weight capacity must be a number'),
  body('capacity.volume')
    .isNumeric()
    .withMessage('Volume capacity must be a number'),
  body('pricePerKm')
    .isNumeric()
    .withMessage('Price per km must be a number'),
  body('serviceRoutes')
    .isArray({ min: 1 })
    .withMessage('At least one service route is required'),
  validate,
];

// Routes
router.get('/', protect, getAllTrucks);
router.get('/my-trucks', protect, authorize('dealer'), getMyTrucks);
router.get('/analytics/stats', protect, authorize('dealer'), getTruckAnalytics);
router.get('/:id', protect, getTruck);
router.post('/', protect, authorize('dealer'), truckValidation, addTruck);
router.put('/:id', protect, authorize('dealer'), updateTruck);
router.put('/:id/status', protect, authorize('dealer'), updateTruckStatus);
router.delete('/:id', protect, authorize('dealer'), deleteTruck);

module.exports = router;
