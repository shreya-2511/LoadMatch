const mongoose = require('mongoose');

const truckSchema = new mongoose.Schema(
  {
    dealer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    truckNumber: {
      type: String,
      required: [true, 'Please provide truck number'],
      unique: true,
      uppercase: true,
    },
    truckType: {
      type: String,
      required: [true, 'Please provide truck type'],
      enum: [
        'Small (Pickup)',
        'Medium (Box Truck)',
        'Large (Semi-Trailer)',
        'Extra Large (Container)',
        'Refrigerated',
        'Flatbed',
      ],
    },
    capacity: {
      weight: {
        type: Number,
        required: [true, 'Please provide weight capacity in kg'],
      },
      volume: {
        type: Number,
        required: [true, 'Please provide volume capacity in cubic meters'],
      },
    },
    dimensions: {
      length: Number, // meters
      width: Number, // meters
      height: Number, // meters
    },
    serviceRoutes: [
      {
        type: String,
        required: true,
      },
    ],
    pricePerKm: {
      type: Number,
      required: [true, 'Please provide price per km'],
    },
    currentStatus: {
      type: String,
      enum: ['available', 'booked', 'in-transit', 'maintenance'],
      default: 'available',
    },
    currentLocation: {
      city: String,
      state: String,
      coordinates: {
        latitude: Number,
        longitude: Number,
      },
    },
    fuelType: {
      type: String,
      enum: ['diesel', 'petrol', 'electric', 'hybrid'],
      default: 'diesel',
    },
    emissionFactor: {
      type: Number,
      default: 2.68, // kg CO2 per liter of diesel
    },
    averageMileage: {
      type: Number, // km per liter
      default: 5,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    totalTrips: {
      type: Number,
      default: 0,
    },
    totalRevenue: {
      type: Number,
      default: 0,
    },
    averageUtilization: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Index for faster queries
truckSchema.index({ dealer: 1, currentStatus: 1 });
truckSchema.index({ serviceRoutes: 1 });

module.exports = mongoose.model('Truck', truckSchema);
