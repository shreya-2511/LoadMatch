const Shipment = require('../models/Shipment');
const optimizationEngine = require('../services/optimizationEngine');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/responseFormatter');

/**
 * @desc    Create a new shipment
 * @route   POST /api/shipments
 * @access  Private (Warehouse only)
 */
const createShipment = async (req, res, next) => {
  try {
    const shipmentData = {
      ...req.body,
      warehouse: req.user.id,
    };

    const shipment = await Shipment.create(shipmentData);

    successResponse(res, 201, 'Shipment created successfully', { shipment });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Run optimization for a shipment
 * @route   POST /api/shipments/:id/optimize
 * @access  Private (Warehouse only)
 */
const runOptimization = async (req, res, next) => {
  try {
    const shipment = await Shipment.findById(req.params.id);

    if (!shipment) {
      return errorResponse(res, 404, 'Shipment not found');
    }

    // Check ownership
    if (shipment.warehouse.toString() !== req.user.id) {
      return errorResponse(res, 403, 'Not authorized to optimize this shipment');
    }

    // Prepare shipment data for optimization
    const shipmentData = {
      weight: shipment.cargo.weight,
      volume: shipment.cargo.volume,
      destination: shipment.destination,
      origin: shipment.origin,
      distance: shipment.distance,
    };

    // Run optimization engine
    const optimizationResults = await optimizationEngine.findBestTrucks(
      shipmentData
    );

    if (optimizationResults.length === 0) {
      return errorResponse(res, 404, 'No suitable trucks found for this shipment');
    }

    // Save optimization results
    shipment.optimizationResults = optimizationResults;
    shipment.status = 'optimization-run';
    await shipment.save();

    successResponse(res, 200, 'Optimization completed successfully', {
      shipment,
      results: optimizationResults,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all shipments for warehouse
 * @route   GET /api/shipments/my-shipments
 * @access  Private (Warehouse only)
 */
const getMyShipments = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    const query = { warehouse: req.user.id };
    if (status) {
      query.status = status;
    }

    const shipments = await Shipment.find(query)
      .populate('selectedTruck', 'truckNumber truckType capacity')
      .sort('-createdAt')
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Shipment.countDocuments(query);

    paginatedResponse(res, 200, shipments, { page, limit, total });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single shipment
 * @route   GET /api/shipments/:id
 * @access  Private
 */
const getShipment = async (req, res, next) => {
  try {
    const shipment = await Shipment.findById(req.params.id)
      .populate('warehouse', 'name company phone')
      .populate('selectedTruck')
      .populate({
        path: 'optimizationResults.truck',
        select: 'truckNumber truckType capacity dealer',
        populate: {
          path: 'dealer',
          select: 'name company phone',
        },
      });

    if (!shipment) {
      return errorResponse(res, 404, 'Shipment not found');
    }

    successResponse(res, 200, 'Shipment retrieved successfully', { shipment });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update shipment
 * @route   PUT /api/shipments/:id
 * @access  Private (Warehouse only - own shipments)
 */
const updateShipment = async (req, res, next) => {
  try {
    let shipment = await Shipment.findById(req.params.id);

    if (!shipment) {
      return errorResponse(res, 404, 'Shipment not found');
    }

    // Check ownership
    if (shipment.warehouse.toString() !== req.user.id) {
      return errorResponse(res, 403, 'Not authorized to update this shipment');
    }

    // Can't update if already booked or in transit
    if (['booked', 'assigned', 'picked', 'in-transit', 'delivered'].includes(shipment.status)) {
      return errorResponse(res, 400, 'Cannot update shipment in current status');
    }

    shipment = await Shipment.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    successResponse(res, 200, 'Shipment updated successfully', { shipment });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Select truck for shipment
 * @route   PUT /api/shipments/:id/select-truck
 * @access  Private (Warehouse only)
 */
const selectTruck = async (req, res, next) => {
  try {
    const { truckId } = req.body;

    const shipment = await Shipment.findById(req.params.id);

    if (!shipment) {
      return errorResponse(res, 404, 'Shipment not found');
    }

    // Check ownership
    if (shipment.warehouse.toString() !== req.user.id) {
      return errorResponse(res, 403, 'Not authorized to update this shipment');
    }

    // Check if optimization was run
    if (shipment.optimizationResults.length === 0) {
      return errorResponse(res, 400, 'Please run optimization first');
    }

    shipment.selectedTruck = truckId;
    shipment.status = 'awaiting-booking';
    await shipment.save();

    successResponse(res, 200, 'Truck selected successfully', { shipment });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete/Cancel shipment
 * @route   DELETE /api/shipments/:id
 * @access  Private (Warehouse only)
 */
const deleteShipment = async (req, res, next) => {
  try {
    const shipment = await Shipment.findById(req.params.id);

    if (!shipment) {
      return errorResponse(res, 404, 'Shipment not found');
    }

    // Check ownership
    if (shipment.warehouse.toString() !== req.user.id) {
      return errorResponse(res, 403, 'Not authorized to delete this shipment');
    }

    // Can't delete if in progress
    if (['picked', 'in-transit'].includes(shipment.status)) {
      return errorResponse(res, 400, 'Cannot delete shipment in current status');
    }

    shipment.status = 'cancelled';
    await shipment.save();

    successResponse(res, 200, 'Shipment cancelled successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createShipment,
  runOptimization,
  getMyShipments,
  getShipment,
  updateShipment,
  selectTruck,
  deleteShipment,
};
