const mongoose = require('mongoose');

const shipmentSchema = new mongoose.Schema(
  {
    warehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    shipmentNumber: {
      type: String,
      required: true,
      unique: true,
    },
    cargo: {
      description: {
        type: String,
        required: [true, 'Please provide cargo description'],
      },
      weight: {
        type: Number,
        required: [true, 'Please provide weight in kg'],
      },
      volume: {
        type: Number,
        required: [true, 'Please provide volume in cubic meters'],
      },
      numberOfBoxes: {
        type: Number,
        required: [true, 'Please provide number of boxes'],
      },
      cargoType: {
        type: String,
        enum: ['general', 'fragile', 'perishable', 'hazardous', 'valuable'],
        default: 'general',
      },
    },
    origin: {
      address: String,
      city: {
        type: String,
        required: true,
      },
      state: {
        type: String,
        required: true,
      },
      zipCode: String,
      coordinates: {
        latitude: Number,
        longitude: Number,
      },
    },
    destination: {
      address: String,
      city: {
        type: String,
        required: true,
      },
      state: {
        type: String,
        required: true,
      },
      zipCode: String,
      coordinates: {
        latitude: Number,
        longitude: Number,
      },
    },
    distance: {
      type: Number, // in kilometers
      default: 0,
    },
    deadline: {
      type: Date,
      required: [true, 'Please provide delivery deadline'],
    },
    status: {
      type: String,
      enum: [
        'pending',
        'optimization-run',
        'awaiting-booking',
        'booked',
        'assigned',
        'picked',
        'in-transit',
        'delivered',
        'cancelled',
      ],
      default: 'pending',
    },
    optimizationResults: [
      {
        truck: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Truck',
        },
        utilizationScore: Number,
        distanceScore: Number,
        costEfficiency: Number,
        co2Impact: Number,
        overallScore: Number,
        estimatedCost: Number,
        estimatedCO2: Number,
      },
    ],
    selectedTruck: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Truck',
      default: null,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Auto-generate shipment number
shipmentSchema.pre('save', async function (next) {
  if (!this.shipmentNumber) {
    const count = await mongoose.model('Shipment').countDocuments();
    this.shipmentNumber = `SHP${Date.now()}${count + 1}`;
  }
  next();
});

module.exports = mongoose.model('Shipment', shipmentSchema);
