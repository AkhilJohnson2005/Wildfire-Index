// ================================
// DEBUG: Wildfire Risk Map with Validation
// ================================

var region = ee.FeatureCollection("FAO/GAUL/2015/level1")
  .filter(ee.Filter.eq('ADM1_NAME', 'California'))
  .geometry();

// ⚠️ USE A DATE WITHIN VIIRS V001 COVERAGE: 2012-01-19 to 2024-06-16
var predictionDate = '2023-07-15'; // ✅ Valid
var startDate = ee.Date(predictionDate).advance(-7, 'day');

// Load and inspect each layer
var ndvi = ee.ImageCollection('MODIS/061/MOD13Q1')
  .filterBounds(region)
  .filterDate(startDate, predictionDate)
  .select('NDVI')
  .mean()
  .multiply(0.0001);

var erc = ee.ImageCollection('IDAHO_EPSCOR/GRIDMET')
  .filterBounds(region)
  .filterDate(startDate, predictionDate)
  .select('erc')
  .mean();

var slope = ee.Terrain.slope(ee.Image('USGS/SRTMGL1_003'));
var landcover = ee.ImageCollection('ESA/WorldCover/v100').first().select('Map');
var fireProne = landcover.eq(10).or(landcover.eq(20)).or(landcover.eq(30));

// Normalize
var ndviRisk = ndvi.multiply(-1).add(1).clamp(0, 1);
var ercRisk = erc.unitScale(0, 150);
var slopeRisk = slope.unitScale(0, 45);
var lcRisk = fireProne;

// Combine
var fri = ndviRisk.add(ercRisk).add(slopeRisk).add(lcRisk).divide(4).clip(region);

// 🔍 Add a non-NaN fallback
fri = fri.unmask(0); // Replace NaN with 0

// Visualize in Code Editor
Map.centerObject(region, 6);
Map.addLayer(fri, {min: 0, max: 1, palette: ['green','yellow','orange','red']}, 'Fire Risk');

// Export
Export.image.toDrive({
  image: fri,
  description: 'Wildfire_Risk_Fixed',
  folder: 'GEE_Export',
  fileNamePrefix: 'wildfire_risk_fixed',
  region: region,
  scale: 1000,
  maxPixels: 1e10
});