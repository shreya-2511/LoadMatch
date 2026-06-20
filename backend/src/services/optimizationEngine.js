const Truck = require('../models/Truck');

/**
 * Smart Truck Optimization Engine
 * Matches shipments with best-fit trucks based on multiple parameters
 */
class OptimizationEngine {
  /**
   * Find best matching trucks for a shipment
   * @param {Object} shipmentData - Shipment details (weight, volume, destination, etc.)
   * @returns {Array} - Sorted array of trucks with scores
   */
  async findBestTrucks(shipmentData) {
    const { weight, volume, destination, origin } = shipmentData;

    // Get all available trucks
    const availableTrucks = await Truck.find({
      currentStatus: 'available',
      isActive: true,
    }).populate('dealer', 'name company serviceRoutes');

    if (availableTrucks.length === 0) {
      return [];
    }

    // Score each truck
    const scoredTrucks = [];

    for (const truck of availableTrucks) {
      // Check if truck has minimum capacity
      if (
        truck.capacity.weight < weight ||
        truck.capacity.volume < volume
      ) {
        continue; // Skip trucks that are too small
      }

      // Calculate utilization score (higher is better)
      const utilizationScore = this.calculateUtilizationScore(
        weight,
        volume,
        truck
      );

      // Calculate distance/route score
      const distanceScore = this.calculateDistanceScore(
        destination,
        truck.serviceRoutes
      );

      // Calculate cost efficiency
      const costEfficiency = this.calculateCostEfficiency(
        truck,
        weight,
        volume,
        shipmentData.distance || 100
      );

      // Calculate CO2 impact
      const co2Impact = this.calculateCO2Impact(
        truck,
        shipmentData.distance || 100,
        weight,
        volume
      );

      // Calculate overall score (weighted average)
      const overallScore =
        utilizationScore * 0.35 +
        distanceScore * 0.25 +
        costEfficiency * 0.25 +
        co2Impact * 0.15;

      scoredTrucks.push({
        truck: truck._id,
        truckDetails: truck,
        utilizationScore: Math.round(utilizationScore * 100) / 100,
        distanceScore: Math.round(distanceScore * 100) / 100,
        costEfficiency: Math.round(costEfficiency * 100) / 100,
        co2Impact: Math.round(co2Impact * 100) / 100,
        overallScore: Math.round(overallScore * 100) / 100,
        estimatedCost: this.estimateCost(
          truck,
          shipmentData.distance || 100
        ),
        estimatedCO2: this.estimateCO2Emission(
          truck,
          shipmentData.distance || 100
        ),
        utilizationPercentage: Math.round(
          (volume / truck.capacity.volume) * 100
        ),
      });
    }

    // Sort by overall score (highest first)
    scoredTrucks.sort((a, b) => b.overallScore - a.overallScore);

    // Return top 10 matches
    return scoredTrucks.slice(0, 10);
  }

  /**
   * Calculate utilization score (0-100)
   * Optimal utilization is between 70-95%
   */
  calculateUtilizationScore(weight, volume, truck) {
    const volumeUtilization = (volume / truck.capacity.volume) * 100;
    const weightUtilization = (weight / truck.capacity.weight) * 100;

    const avgUtilization = (volumeUtilization + weightUtilization) / 2;

    // Optimal range: 70-95%
    if (avgUtilization >= 70 && avgUtilization <= 95) {
      return 100; // Perfect utilization
    } else if (avgUtilization >= 50 && avgUtilization < 70) {
      return 80; // Good utilization
    } else if (avgUtilization >= 40 && avgUtilization < 50) {
      return 60; // Acceptable
    } else if (avgUtilization > 95) {
      return 50; // Overloaded risk
    } else {
      return 30; // Poor utilization
    }
  }

  /**
   * Calculate distance/route matching score (0-100)
   */
  calculateDistanceScore(destination, serviceRoutes) {
    if (!destination || !serviceRoutes || serviceRoutes.length === 0) {
      return 50; // Default score
    }

    const destinationCity = destination.city?.toLowerCase();
    const destinationState = destination.state?.toLowerCase();

    // Check if destination matches any service route
    const routeMatch = serviceRoutes.some((route) => {
      const routeLower = route.toLowerCase();
      return (
        routeLower.includes(destinationCity) ||
        routeLower.includes(destinationState)
      );
    });

    return routeMatch ? 100 : 40;
  }

  /**
   * Calculate cost efficiency score (0-100)
   * Lower cost per km = higher score
   */
  calculateCostEfficiency(truck, weight, volume, distance) {
    const baseCost = truck.pricePerKm * distance;
    const utilizationFactor = volume / truck.capacity.volume;

    // Better utilization = lower effective cost per unit
    const effectiveCost = baseCost / utilizationFactor;

    // Normalize score (assuming average cost is 50 per km)
    const avgCost = 50 * distance;
    const score = Math.max(0, 100 - (effectiveCost / avgCost) * 100);

    return Math.min(100, score);
  }

  /**
   * Calculate CO2 impact score (0-100)
   * Lower emissions = higher score
   */
  calculateCO2Impact(truck, distance, weight, volume) {
    const co2Emission = this.estimateCO2Emission(truck, distance);
    const utilizationFactor = volume / truck.capacity.volume;

    // Effective CO2 per unit of cargo
    const effectiveCO2 = co2Emission / utilizationFactor;

    // Electric trucks get bonus score
    if (truck.fuelType === 'electric') {
      return 100;
    } else if (truck.fuelType === 'hybrid') {
      return 80;
    }

    // Lower CO2 = higher score
    const avgCO2 = distance * 0.5; // Average emission baseline
    const score = Math.max(0, 100 - (effectiveCO2 / avgCO2) * 100);

    return Math.min(100, score);
  }

  /**
   * Estimate total cost for the trip
   */
  estimateCost(truck, distance) {
    const baseCost = truck.pricePerKm * distance;
    const additionalCharges = baseCost * 0.1; // 10% additional charges
    return Math.round(baseCost + additionalCharges);
  }

  /**
   * Estimate CO2 emission for the trip (in kg)
   */
  estimateCO2Emission(truck, distance) {
    if (truck.fuelType === 'electric') {
      return 0; // Zero emissions
    }

    const fuelConsumed = distance / truck.averageMileage; // liters
    const co2Emitted = fuelConsumed * truck.emissionFactor; // kg CO2

    return Math.round(co2Emitted * 100) / 100;
  }

  /**
   * Calculate CO2 saved by optimized loading
   * Compares fully loaded vs partially loaded trips
   */
  calculateCO2Saved(utilizationPercentage, totalCO2) {
    if (utilizationPercentage >= 70) {
      // Assume 30% savings from optimal loading
      const savedPercentage = 0.3;
      return Math.round(totalCO2 * savedPercentage * 100) / 100;
    }
    return 0;
  }

  /**
   * Calculate cost savings from optimization
   */
  calculateCostSavings(utilizationPercentage, totalCost) {
    if (utilizationPercentage >= 70) {
      // Assume 20% cost savings from optimal loading
      const savedPercentage = 0.2;
      return Math.round(totalCost * savedPercentage);
    }
    return 0;
  }
}

module.exports = new OptimizationEngine();
