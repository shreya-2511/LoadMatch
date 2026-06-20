const Booking = require('../models/Booking');
const Shipment = require('../models/Shipment');
const Truck = require('../models/Truck');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/responseFormatter');
const optimizationEngine = require('../services/optimizationEngine');

/**
 * @desc    Create booking request
 * @route   POST /api/bookings
 * @access  Private (Warehouse only)
 */
const createBooking = async (req, res, next) => {
  try {
    const { shipmentId, truckId, notes } = req.body;

    // Get shipment
    const shipment = await Shipment.findById(shipmentId);
    if (!shipment) {
      return errorResponse(res, 404, 'Shipment not found');
    }

    // Check ownership
    if (shipment.warehouse.toString() !== req.user.id) {
      return errorResponse(res, 403, 'Not authorized');
    }

    // Get truck and dealer
    const truck = await Truck.findById(truckId);
    if (!truck) {
      return errorResponse(res, 404, 'Truck not found');
    }

    if (truck.currentStatus !== 'available') {
      return errorResponse(res, 400, 'Truck is not available');
    }

    // Calculate pricing
    const distance = shipment.distance || 100;
    const basePrice = truck.pricePerKm * distance;
    const additionalCharges = basePrice * 0.1;
    const totalPrice = basePrice + additionalCharges;

    // Calculate performance metrics
    const utilizationPercentage = Math.round(
      (shipment.cargo.volume / truck.capacity.volume) * 100
    );

    const estimatedCO2 = optimizationEngine.estimateCO2Emission(
      truck,
      distance
    );

    const co2Saved = optimizationEngine.calculateCO2Saved(
      utilizationPercentage,
      estimatedCO2
    );

    const costSavings = optimizationEngine.calculateCostSavings(
      utilizationPercentage,
      totalPrice
    );

    // Create booking
    const booking = await Booking.create({
      shipment: shipmentId,
      warehouse: req.user.id,
      truck: truckId,
      dealer: truck.dealer,
      pricing: {
        basePrice,
        distanceCharge: basePrice,
        additionalCharges,
        totalPrice,
      },
      performance: {
        utilizationPercentage,
        co2Saved,
        costSavings,
        actualCO2Emission: estimatedCO2,
      },
      notes,
    });

    // Update shipment
    shipment.status = 'booked';
    shipment.selectedTruck = truckId;
    shipment.booking = booking._id;
    await shipment.save();

    // Update truck status
    truck.currentStatus = 'booked';
    await truck.save();

    await booking.populate([
      { path: 'shipment' },
      { path: 'truck' },
      { path: 'dealer', select: 'name company phone email' },
    ]);

    successResponse(res, 201, 'Booking request created successfully', {
      booking,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all bookings for warehouse
 * @route   GET /api/bookings/warehouse
 * @access  Private (Warehouse only)
 */
const getWarehouseBookings = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    const query = { warehouse: req.user.id };
    if (status) {
      query.status = status;
    }

    const bookings = await Booking.find(query)
      .populate('shipment')
      .populate('truck', 'truckNumber truckType capacity')
      .populate('dealer', 'name company phone')
      .sort('-createdAt')
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Booking.countDocuments(query);

    paginatedResponse(res, 200, bookings, { page, limit, total });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all bookings for dealer
 * @route   GET /api/bookings/dealer
 * @access  Private (Dealer only)
 */
const getDealerBookings = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    const query = { dealer: req.user.id };
    if (status) {
      query.status = status;
    }

    const bookings = await Booking.find(query)
      .populate('shipment')
      .populate('truck', 'truckNumber truckType capacity')
      .populate('warehouse', 'name company phone')
      .sort('-createdAt')
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Booking.countDocuments(query);

    paginatedResponse(res, 200, bookings, { page, limit, total });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single booking
 * @route   GET /api/bookings/:id
 * @access  Private
 */
const getBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('shipment')
      .populate('truck')
      .populate('warehouse', 'name company phone email')
      .populate('dealer', 'name company phone email');

    if (!booking) {
      return errorResponse(res, 404, 'Booking not found');
    }

    successResponse(res, 200, 'Booking retrieved successfully', { booking });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Approve booking (Dealer)
 * @route   PUT /api/bookings/:id/approve
 * @access  Private (Dealer only)
 */
const approveBooking = async (req, res, next) => {
  try {
    const { driverDetails } = req.body;

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return errorResponse(res, 404, 'Booking not found');
    }

    // Check if dealer owns this booking
    if (booking.dealer.toString() !== req.user.id) {
      return errorResponse(res, 403, 'Not authorized');
    }

    if (booking.status !== 'requested') {
      return errorResponse(res, 400, 'Booking cannot be approved');
    }

    booking.status = 'approved';
    booking.timeline.approvedAt = Date.now();
    if (driverDetails) {
      booking.driverDetails = driverDetails;
    }
    await booking.save();

    // Update shipment status
    await Shipment.findByIdAndUpdate(booking.shipment, {
      status: 'assigned',
    });

    successResponse(res, 200, 'Booking approved successfully', { booking });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reject booking (Dealer)
 * @route   PUT /api/bookings/:id/reject
 * @access  Private (Dealer only)
 */
const rejectBooking = async (req, res, next) => {
  try {
    const { rejectionReason } = req.body;

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return errorResponse(res, 404, 'Booking not found');
    }

    // Check if dealer owns this booking
    if (booking.dealer.toString() !== req.user.id) {
      return errorResponse(res, 403, 'Not authorized');
    }

    if (booking.status !== 'requested') {
      return errorResponse(res, 400, 'Booking cannot be rejected');
    }

    booking.status = 'rejected';
    booking.rejectionReason = rejectionReason;
    await booking.save();

    // Update truck status back to available
    await Truck.findByIdAndUpdate(booking.truck, {
      currentStatus: 'available',
    });

    // Update shipment status
    await Shipment.findByIdAndUpdate(booking.shipment, {
      status: 'awaiting-booking',
    });

    successResponse(res, 200, 'Booking rejected', { booking });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update booking status (tracking)
 * @route   PUT /api/bookings/:id/status
 * @access  Private (Dealer only)
 */
const updateBookingStatus = async (req, res, next) => {
  try {
    const { status, location, note } = req.body;

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return errorResponse(res, 404, 'Booking not found');
    }

    // Check if dealer owns this booking
    if (booking.dealer.toString() !== req.user.id) {
      return errorResponse(res, 403, 'Not authorized');
    }

    booking.status = status;

    // Update timeline
    if (status === 'picked') {
      booking.timeline.pickedAt = Date.now();
    } else if (status === 'in-transit') {
      booking.timeline.inTransitAt = Date.now();
    } else if (status === 'delivered') {
      booking.timeline.deliveredAt = Date.now();
      booking.tracking.actualDelivery = Date.now();
    }

    // Add tracking update
    booking.tracking.updates.push({
      status,
      location,
      note,
    });

    if (location) {
      booking.tracking.currentLocation = location;
    }

    await booking.save();

    // Update shipment status
    await Shipment.findByIdAndUpdate(booking.shipment, { status });

    // Update truck status
    const truck = await Truck.findById(booking.truck);
    if (status === 'delivered') {
      truck.currentStatus = 'available';
      truck.totalTrips += 1;
      truck.totalRevenue += booking.pricing.totalPrice;
      
      // Update average utilization
      const newAvgUtilization =
        (truck.averageUtilization * (truck.totalTrips - 1) +
          booking.performance.utilizationPercentage) /
        truck.totalTrips;
      truck.averageUtilization = newAvgUtilization;
    } else if (status === 'in-transit') {
      truck.currentStatus = 'in-transit';
    }
    await truck.save();

    successResponse(res, 200, 'Booking status updated successfully', {
      booking,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cancel booking
 * @route   DELETE /api/bookings/:id
 * @access  Private
 */
const cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return errorResponse(res, 404, 'Booking not found');
    }

    // Check authorization
    const isWarehouse = booking.warehouse.toString() === req.user.id;
    const isDealer = booking.dealer.toString() === req.user.id;

    if (!isWarehouse && !isDealer) {
      return errorResponse(res, 403, 'Not authorized');
    }

    // Can't cancel if already in transit or delivered
    if (['in-transit', 'delivered'].includes(booking.status)) {
      return errorResponse(res, 400, 'Cannot cancel booking in current status');
    }

    booking.status = 'cancelled';
    await booking.save();

    // Update truck status
    await Truck.findByIdAndUpdate(booking.truck, {
      currentStatus: 'available',
    });

    // Update shipment status
    await Shipment.findByIdAndUpdate(booking.shipment, {
      status: 'awaiting-booking',
    });

    successResponse(res, 200, 'Booking cancelled successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createBooking,
  getWarehouseBookings,
  getDealerBookings,
  getBooking,
  approveBooking,
  rejectBooking,
  updateBookingStatus,
  cancelBooking,
};
