const Truck = require('../models/Truck');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/responseFormatter');

/**
 * @desc    Add a new truck
 * @route   POST /api/trucks
 * @access  Private (Dealer only)
 */
const addTruck = async (req, res, next) => {
  try {
    const truckData = {
      ...req.body,
      dealer: req.user.id,
    };

    const truck = await Truck.create(truckData);

    successResponse(res, 201, 'Truck added successfully', { truck });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all trucks for a dealer
 * @route   GET /api/trucks/my-trucks
 * @access  Private (Dealer only)
 */
const getMyTrucks = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    const query = { dealer: req.user.id };
    if (status) {
      query.currentStatus = status;
    }

    const trucks = await Truck.find(query)
      .sort('-createdAt')
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Truck.countDocuments(query);

    paginatedResponse(res, 200, trucks, { page, limit, total });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all available trucks
 * @route   GET /api/trucks
 * @access  Private
 */
const getAllTrucks = async (req, res, next) => {
  try {
    const { status, truckType, page = 1, limit = 20 } = req.query;

    const query = { isActive: true };
    if (status) {
      query.currentStatus = status;
    }
    if (truckType) {
      query.truckType = truckType;
    }

    const trucks = await Truck.find(query)
      .populate('dealer', 'name company phone')
      .sort('-createdAt')
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Truck.countDocuments(query);

    paginatedResponse(res, 200, trucks, { page, limit, total });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single truck
 * @route   GET /api/trucks/:id
 * @access  Private
 */
const getTruck = async (req, res, next) => {
  try {
    const truck = await Truck.findById(req.params.id).populate(
      'dealer',
      'name company phone email'
    );

    if (!truck) {
      return errorResponse(res, 404, 'Truck not found');
    }

    successResponse(res, 200, 'Truck retrieved successfully', { truck });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update truck
 * @route   PUT /api/trucks/:id
 * @access  Private (Dealer only - own trucks)
 */
const updateTruck = async (req, res, next) => {
  try {
    let truck = await Truck.findById(req.params.id);

    if (!truck) {
      return errorResponse(res, 404, 'Truck not found');
    }

    // Check ownership
    if (truck.dealer.toString() !== req.user.id && req.user.role !== 'admin') {
      return errorResponse(res, 403, 'Not authorized to update this truck');
    }

    truck = await Truck.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    successResponse(res, 200, 'Truck updated successfully', { truck });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete truck
 * @route   DELETE /api/trucks/:id
 * @access  Private (Dealer only - own trucks)
 */
const deleteTruck = async (req, res, next) => {
  try {
    const truck = await Truck.findById(req.params.id);

    if (!truck) {
      return errorResponse(res, 404, 'Truck not found');
    }

    // Check ownership
    if (truck.dealer.toString() !== req.user.id && req.user.role !== 'admin') {
      return errorResponse(res, 403, 'Not authorized to delete this truck');
    }

    // Soft delete - mark as inactive
    truck.isActive = false;
    await truck.save();

    successResponse(res, 200, 'Truck deleted successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update truck status
 * @route   PUT /api/trucks/:id/status
 * @access  Private (Dealer only)
 */
const updateTruckStatus = async (req, res, next) => {
  try {
    const { currentStatus } = req.body;

    const truck = await Truck.findById(req.params.id);

    if (!truck) {
      return errorResponse(res, 404, 'Truck not found');
    }

    // Check ownership
    if (truck.dealer.toString() !== req.user.id && req.user.role !== 'admin') {
      return errorResponse(res, 403, 'Not authorized to update this truck');
    }

    truck.currentStatus = currentStatus;
    await truck.save();

    successResponse(res, 200, 'Truck status updated successfully', { truck });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get truck analytics
 * @route   GET /api/trucks/analytics/stats
 * @access  Private (Dealer only)
 */
const getTruckAnalytics = async (req, res, next) => {
  try {
    const trucks = await Truck.find({ dealer: req.user.id });

    const analytics = {
      totalTrucks: trucks.length,
      available: trucks.filter((t) => t.currentStatus === 'available').length,
      booked: trucks.filter((t) => t.currentStatus === 'booked').length,
      inTransit: trucks.filter((t) => t.currentStatus === 'in-transit').length,
      maintenance: trucks.filter((t) => t.currentStatus === 'maintenance').length,
      totalTrips: trucks.reduce((sum, t) => sum + t.totalTrips, 0),
      totalRevenue: trucks.reduce((sum, t) => sum + t.totalRevenue, 0),
      averageUtilization:
        trucks.reduce((sum, t) => sum + t.averageUtilization, 0) /
        (trucks.length || 1),
    };

    successResponse(res, 200, 'Analytics retrieved successfully', analytics);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  addTruck,
  getMyTrucks,
  getAllTrucks,
  getTruck,
  updateTruck,
  deleteTruck,
  updateTruckStatus,
  getTruckAnalytics,
};
