/**
 * CO2 Calculator Utility
 * Provides functions to calculate CO2 emissions and savings
 */

// Standard emission factors (kg CO2 per liter)
const EMISSION_FACTORS = {
  diesel: 2.68,
  petrol: 2.31,
  electric: 0,
  hybrid: 1.2,
};

// Average fuel efficiency by truck type (km per liter)
const AVERAGE_MILEAGE = {
  'Small (Pickup)': 8,
  'Medium (Box Truck)': 6,
  'Large (Semi-Trailer)': 4,
  'Extra Large (Container)': 3.5,
  Refrigerated: 3,
  Flatbed: 5,
};

/**
 * Calculate CO2 emission for a trip
 * @param {string} fuelType - Type of fuel
 * @param {number} distance - Distance in km
 * @param {number} mileage - Fuel efficiency in km/liter
 * @returns {number} - CO2 emission in kg
 */
const calculateCO2Emission = (fuelType, distance, mileage) => {
  const emissionFactor = EMISSION_FACTORS[fuelType] || EMISSION_FACTORS.diesel;

  if (fuelType === 'electric') {
    return 0;
  }

  const fuelConsumed = distance / mileage;
  const co2Emitted = fuelConsumed * emissionFactor;

  return Math.round(co2Emitted * 100) / 100;
};

/**
 * Calculate CO2 saved by optimal truck utilization
 * @param {number} utilizationPercentage - Truck capacity utilization %
 * @param {number} actualCO2 - Actual CO2 emitted
 * @returns {number} - CO2 saved in kg
 */
const calculateCO2Saved = (utilizationPercentage, actualCO2) => {
  // If utilization is above 70%, we save CO2 by avoiding multiple trips
  if (utilizationPercentage >= 70) {
    const trips = Math.ceil(100 / utilizationPercentage);
    const wouldBeCO2 = actualCO2 * trips;
    const saved = wouldBeCO2 - actualCO2;
    return Math.round(saved * 100) / 100;
  }

  return 0;
};

/**
 * Compare emissions between different truck options
 * @param {Array} trucks - Array of truck options with distances
 * @returns {Object} - Comparison data
 */
const compareTruckEmissions = (trucks) => {
  const comparisons = trucks.map((truck) => {
    const emission = calculateCO2Emission(
      truck.fuelType,
      truck.distance,
      truck.mileage
    );

    return {
      truckId: truck.id,
      truckType: truck.type,
      emission,
      fuelType: truck.fuelType,
    };
  });

  // Sort by lowest emission
  comparisons.sort((a, b) => a.emission - b.emission);

  return {
    bestOption: comparisons[0],
    allOptions: comparisons,
  };
};

/**
 * Calculate total environmental impact for a year
 * @param {number} totalTrips - Number of trips
 * @param {number} avgCO2PerTrip - Average CO2 per trip
 * @returns {Object} - Environmental metrics
 */
const calculateAnnualImpact = (totalTrips, avgCO2PerTrip) => {
  const totalCO2 = totalTrips * avgCO2PerTrip;
  const treesNeeded = Math.ceil(totalCO2 / 21); // One tree absorbs ~21 kg CO2/year

  return {
    totalCO2Kg: Math.round(totalCO2),
    totalCO2Tons: Math.round((totalCO2 / 1000) * 100) / 100,
    treesNeededToOffset: treesNeeded,
    equivalentCars: Math.round((totalCO2 / 4600) * 100) / 100, // Average car emits 4.6 tons/year
  };
};

module.exports = {
  calculateCO2Emission,
  calculateCO2Saved,
  compareTruckEmissions,
  calculateAnnualImpact,
  EMISSION_FACTORS,
  AVERAGE_MILEAGE,
};
