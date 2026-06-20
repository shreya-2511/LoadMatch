const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    bookingNumber: {
      type: String,
      required: true,
      unique: true,
    },
    shipment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shipment',
      required: true,
    },
    warehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    truck: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Truck',
      required: true,
    },
    dealer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: [
        'requested',
        'approved',
        'rejected',
        'assigned',
        'picked',
        'in-transit',
        'delivered',
        'cancelled',
      ],
      default: 'requested',
    },
    pricing: {
      basePrice: {
        type: Number,
        required: true,
      },
      distanceCharge: Number,
      additionalCharges: Number,
      totalPrice: {
        type: Number,
        required: true,
      },
    },
    timeline: {
      requestedAt: {
        type: Date,
        default: Date.now,
      },
      approvedAt: Date,
      pickedAt: Date,
      inTransitAt: Date,
      deliveredAt: Date,
    },
    tracking: {
      currentLocation: {
        city: String,
        state: String,
        coordinates: {
          latitude: Number,
          longitude: Number,
        },
      },
      estimatedDelivery: Date,
      actualDelivery: Date,
      updates: [
        {
          timestamp: {
            type: Date,
            default: Date.now,
          },
          status: String,
          location: String,
          note: String,
        },
      ],
    },
    performance: {
      utilizationPercentage: Number,
      co2Saved: Number,
      costSavings: Number,
      actualCO2Emission: Number,
    },
    driverDetails: {
      name: String,
      phone: String,
      licenseNumber: String,
    },
    notes: String,
    rejectionReason: String,
  },
  {
    timestamps: true,
  }
);

// Auto-generate booking number
bookingSchema.pre('save', async function (next) {
  if (!this.bookingNumber) {
    const count = await mongoose.model('Booking').countDocuments();
    this.bookingNumber = `BKG${Date.now()}${count + 1}`;
  }
  next();
});

// Index for faster queries
bookingSchema.index({ warehouse: 1, status: 1 });
bookingSchema.index({ dealer: 1, status: 1 });
bookingSchema.index({ truck: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
