// Synthetic low-carbon building repair material & RGBC contractor registry for GreenBid Exchange.
// Independent federated peer Open Agentic Website callable by CivicSurvey and any other OAW site.

export class GreenBidData {
  static SITE_INFO = Object.freeze({
    name: "GreenBid Eco-Material & Contractor Exchange (Synthetic Demo)",
    region: "Hong Kong SAR (Kowloon & Hong Kong Island)",
    certificationStandard: "CIC Green Product Certification / ISO 14067 Embodied Carbon Verified",
    civicsurveyUrl: "https://walligun.github.io/civicsurvey-agentic-web/",
    inspectorUrl: "https://walligun.github.io/civicsurvey-agentic-web/inspector/",
  });

  static MATERIALS = Object.freeze([
    {
      sku: "GB-GGBS-40",
      category: "spalling-repair",
      name: "40% GGBS Low-Carbon Polymer Repair Mortar + Recycled Rebar Splice",
      supplier: "HarbourCrete Green Materials Ltd. (Demo)",
      unit: "m2",
      ecoUnitRateHkd: 4480,
      conventionalBaselineHkd: 4200,
      embodiedCo2KgPerUnit: 47,
      conventionalCo2KgPerUnit: 86,
      leadTimeDays: 5,
      minQty: 5,
      stockAvailable: 350,
      cicRating: "Platinum",
    },
    {
      sku: "GB-LIME-SIL",
      category: "mosaic-tile-rendering",
      name: "Mineral Lime-Silicate Breathable External Render (Zero-VOC)",
      supplier: "Kowloon EcoCoat Systems (Demo)",
      unit: "m2",
      ecoUnitRateHkd: 1960,
      conventionalBaselineHkd: 1850,
      embodiedCo2KgPerUnit: 24,
      conventionalCo2KgPerUnit: 44,
      leadTimeDays: 4,
      minQty: 10,
      stockAvailable: 800,
      cicRating: "Gold",
    },
    {
      sku: "GB-COOL-ELASTO",
      category: "waterproofing-membrane",
      name: "Water-Based Cool-Roof Elastomeric Membrane (SRI 85, Low-VOC)",
      supplier: "PearlRiver Waterproofing Tech (Demo)",
      unit: "m2",
      ecoUnitRateHkd: 1580,
      conventionalBaselineHkd: 1450,
      embodiedCo2KgPerUnit: 27,
      conventionalCo2KgPerUnit: 52,
      leadTimeDays: 3,
      minQty: 10,
      stockAvailable: 620,
      cicRating: "Platinum",
    },
    {
      sku: "GB-FSC-FRP60",
      category: "fire-door-upgrade",
      name: "FSC-Certified Solid Core 60-Min Fire-Rated Door & Intumescent Set",
      supplier: "TimberSafe HK Assemblies (Demo)",
      unit: "set",
      ecoUnitRateHkd: 13200,
      conventionalBaselineHkd: 12800,
      embodiedCo2KgPerUnit: 88,
      conventionalCo2KgPerUnit: 145,
      leadTimeDays: 12,
      minQty: 1,
      stockAvailable: 45,
      cicRating: "Gold",
    },
    {
      sku: "GB-HDPE-RECYC",
      category: "drainage-stack-repipe",
      name: "Recycled-Content Acoustic HDPE / Ductile Iron Drainage Stack Kit",
      supplier: "MetroPipe Circular Works (Demo)",
      unit: "m",
      ecoUnitRateHkd: 2420,
      conventionalBaselineHkd: 2300,
      embodiedCo2KgPerUnit: 35,
      conventionalCo2KgPerUnit: 64,
      leadTimeDays: 6,
      minQty: 5,
      stockAvailable: 400,
      cicRating: "Gold",
    },
  ]);

  static skuList() {
    return GreenBidData.MATERIALS.map((m) => m.sku);
  }

  static categoryList() {
    return GreenBidData.MATERIALS.map((m) => m.category);
  }
}
