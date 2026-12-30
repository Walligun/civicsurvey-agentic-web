// Synthetic public-good Hong Kong aging building dataset & statutory MBIS Cap. 123 rules.
// All building names, addresses, defect records, and pricing figures are fictional demo data
// created for the Open Agentic Web Challenge (zero client or confidential data).

export class SurveyData {
  static BUILDING = Object.freeze({
    id: "HK-KWN-1968-088",
    name: "Harbourview Mansion (Synthetic Demo)",
    address: "88 Synthetic Promenade, Hung Hom, Kowloon, Hong Kong",
    occupationPermitYear: 1968,
    buildingAgeYears: 58,
    storeys: 12,
    units: 72,
    grossFloorAreaSqm: 5400,
    statutoryScheme: "Hong Kong Buildings Ordinance (Cap. 123) — Mandatory Building Inspection Scheme (MBIS)",
    noticeReference: "MBIS-DEMO-2026-8841",
    statutoryRectificationWindowMonths: 12,
    partnerLinks: {
      greenbid: "https://walligun.github.io/civicsurvey-agentic-web/greenbid/",
      carbonPulse: "https://carbonpulse-oracle-262249810904.us-central1.run.app/",
      inspector: "https://walligun.github.io/civicsurvey-agentic-web/inspector/",
    },
  });

  // Architectural zones mapped onto the interactive SVG floor plan (viewBox 0 0 760 440).
  static ZONES = Object.freeze([
    {
      id: "facade-west",
      name: "West External Facade & Canopy",
      shortName: "West Facade",
      areaSqm: 420,
      svgRect: { x: 28, y: 52, w: 120, h: 336 },
      pinDefault: { x: 88, y: 170 },
      elementGroup: "External Elements & Structural Projections",
    },
    {
      id: "podium-deck",
      name: "Podium Waterproofing & Planter Slab",
      shortName: "Podium Slab",
      areaSqm: 310,
      svgRect: { x: 168, y: 52, w: 230, h: 158 },
      pinDefault: { x: 282, y: 132 },
      elementGroup: "Structural Slab & Waterproofing",
    },
    {
      id: "fire-stair-core",
      name: "Protected Fire Escape Staircase Core",
      shortName: "Fire Stair Core",
      areaSqm: 145,
      svgRect: { x: 418, y: 52, w: 150, h: 158 },
      pinDefault: { x: 492, y: 132 },
      elementGroup: "Fire Safety Elements (MOE / FRC)",
    },
    {
      id: "roof-parapet",
      name: "Main Roof Parapet & Potable Tank Room",
      shortName: "Roof & Parapet",
      areaSqm: 380,
      svgRect: { x: 588, y: 52, w: 144, h: 336 },
      pinDefault: { x: 660, y: 165 },
      elementGroup: "External Elements & Structural Elements",
    },
    {
      id: "corridor-transfer",
      name: "3/F Transfer Plate Corridor & Ceiling Soffit",
      shortName: "Transfer Corridor",
      areaSqm: 260,
      svgRect: { x: 168, y: 230, w: 230, h: 158 },
      pinDefault: { x: 282, y: 310 },
      elementGroup: "Structural Concrete & Load-Bearing Frame",
    },
    {
      id: "drainage-stack",
      name: "Rear Lightwell Cast-Iron Drainage Stack",
      shortName: "Drainage Stack",
      areaSqm: 95,
      svgRect: { x: 418, y: 230, w: 150, h: 158 },
      pinDefault: { x: 492, y: 310 },
      elementGroup: "Drainage System (Foul & Rainwater)",
    },
  ]);

  // Statutory MBIS / Cap. 123 classification rules (simplified engineering rubric for transparent evaluation).
  static SEVERITY_RULES = Object.freeze({
    "Class A": {
      label: "Class A — Immediate Danger (s.26 / Emergency Make-Safe)",
      riskPoints: 40,
      statutoryAction: "Immediate hoarding / make-safe within 7 days; emergency Registered Inspector (RI) notification.",
      targetDays: 14,
      color: "#b91c1c",
    },
    "Class B": {
      label: "Class B — Mandatory MBIS Rectification",
      riskPoints: 22,
      statutoryAction: "Include in statutory MBIS repair tender within 6 months under Registered General Building Contractor (RGBC).",
      targetDays: 180,
      color: "#b45309",
    },
    "Class C": {
      label: "Class C — Preventive Maintenance",
      riskPoints: 8,
      statutoryAction: "Monitor in routine cyclical maintenance plan; optional bundling with MBIS scaffold to save cost.",
      targetDays: 365,
      color: "#0f766e",
    },
  });

  // Grounded repair item catalog (unit rates in HKD, conventional vs. low-carbon embodied CO2e per unit).
  static REPAIR_METHODS = Object.freeze({
    "spalling-repair": {
      id: "spalling-repair",
      name: "Reinforced Concrete Spalling & Rebar Passivation",
      unit: "m2",
      conventionalRateHkd: 4200,
      ecoRateHkd: 4550,
      conventionalCo2KgPerUnit: 86,
      ecoCo2KgPerUnit: 49,
      ecoMaterialSpec: "40% GGBS Low-Carbon Polymer-Modified Mortar + Recycled-Content Rebar Splice",
      peakPowerKw: 6.5,
      workHoursPerUnit: 4.5,
    },
    "mosaic-tile-rendering": {
      id: "mosaic-tile-rendering",
      name: "Debonded External Mosaic Tile Stripping & Breathable Render",
      unit: "m2",
      conventionalRateHkd: 1850,
      ecoRateHkd: 2020,
      conventionalCo2KgPerUnit: 44,
      ecoCo2KgPerUnit: 25,
      ecoMaterialSpec: "Mineral Lime-Silicate Low-VOC External Coating (Zero Solvent)",
      peakPowerKw: 4.0,
      workHoursPerUnit: 2.2,
    },
    "waterproofing-membrane": {
      id: "waterproofing-membrane",
      name: "Roof / Podium Waterproofing Membrane & Screed Renewal",
      unit: "m2",
      conventionalRateHkd: 1450,
      ecoRateHkd: 1620,
      conventionalCo2KgPerUnit: 52,
      ecoCo2KgPerUnit: 28,
      ecoMaterialSpec: "Water-Based Cool-Roof Elastomeric Membrane (SRI >= 82, Low-VOC)",
      peakPowerKw: 3.2,
      workHoursPerUnit: 1.8,
    },
    "fire-door-upgrade": {
      id: "fire-door-upgrade",
      name: "1-Hour FRP Fire-Rated Door Leaf, Closer & Intumescent Seal",
      unit: "set",
      conventionalRateHkd: 12800,
      ecoRateHkd: 13600,
      conventionalCo2KgPerUnit: 145,
      ecoCo2KgPerUnit: 92,
      ecoMaterialSpec: "FSC-Certified Solid Core Timber 60-Min FRP Assembly",
      peakPowerKw: 1.5,
      workHoursPerUnit: 6.0,
    },
    "drainage-stack-repipe": {
      id: "drainage-stack-repipe",
      name: "Corroded Cast-Iron Foul/Rainwater Stack Replacement",
      unit: "m",
      conventionalRateHkd: 2300,
      ecoRateHkd: 2480,
      conventionalCo2KgPerUnit: 64,
      ecoCo2KgPerUnit: 37,
      ecoMaterialSpec: "Recycled-Content Ductile Iron / Low-Carbon HDPE Acoustic Pipe",
      peakPowerKw: 2.4,
      workHoursPerUnit: 2.5,
    },
  });

  // v3.0 Hong Kong grid electricity emission benchmarks for CarbonPulse Oracle (Hop 2).
  static CARBON_GRID_BENCHMARKS = Object.freeze({
    clp: Object.freeze({
      id: "clp",
      code: "CLP",
      name: "CLP Power Hong Kong",
      zhName: "中華電力 (九龍及新界)",
      region: "Kowloon & New Territories (Hung Hom Site Grid)",
      factorKgPerKwh: 0.50,
      offPeakReductionPct: 22,
      optimalWindow: "02:00–06:00 & 13:00–15:00 HKT",
    }),
    hke: Object.freeze({
      id: "hke",
      code: "HKE",
      name: "HK Electric (HKE)",
      zhName: "香港電燈 (香港島及南丫島)",
      region: "Hong Kong Island & Lamma Grid",
      factorKgPerKwh: 0.59,
      offPeakReductionPct: 18,
      optimalWindow: "01:00–05:30 & 13:30–15:30 HKT",
    }),
  });

  // v3.0 Alkali-Activated Geopolymer ultra-low-carbon repair rates (HKSMM4 Sec. VII / BEAM Plus Pathway).
  static GEOPOLYMER_RATES = Object.freeze({
    "spalling-repair": Object.freeze({
      rateHkd: 4920,
      co2KgPerUnit: 28,
      spec: "Alkali-Activated Slag/Fly-Ash Geopolymer Structural Mortar + Recycled Rebar",
    }),
    "mosaic-tile-rendering": Object.freeze({
      rateHkd: 2180,
      co2KgPerUnit: 16,
      spec: "Geopolymer Mineral Silicate Zero-VOC Breathable Render",
    }),
    "waterproofing-membrane": Object.freeze({
      rateHkd: 1760,
      co2KgPerUnit: 18,
      spec: "Bio-Elastomeric Cool-Roof Membrane on Geopolymer Levelling Screed (SRI >= 88)",
    }),
    "fire-door-upgrade": Object.freeze({
      rateHkd: 14400,
      co2KgPerUnit: 64,
      spec: "Reclaimed FSC Hardwood + Mineral-Core 60-Min FRP Assembly",
    }),
    "drainage-stack-repipe": Object.freeze({
      rateHkd: 2680,
      co2KgPerUnit: 22,
      spec: "100% Recycled Post-Industrial Acoustic HDPE Stack System",
    }),
  });

  // Initial inspected defects for the synthetic Hong Kong tenement block.
  static INITIAL_DEFECTS = Object.freeze([
    {
      id: "DEF-001",
      zoneId: "facade-west",
      title: "Exposed rusted reinforcement & spalling concrete at 4/F cantilevered canopy soffit",
      severity: "Class A",
      repairMethodId: "spalling-repair",
      quantity: 14,
      moisturePct: 24.5,
      crackWidthMm: 3.4,
      remedialStrategy: "low-carbon",
      x: 78,
      y: 142,
      inspectorNote: "Hammer-tap hollowing across 14 m2; loose spalls pose pedestrian falling hazard above public pavement.",
    },
    {
      id: "DEF-002",
      zoneId: "facade-west",
      title: "Debonded external mosaic tiles with vertical hairline crazing (6/F–9/F)",
      severity: "Class B",
      repairMethodId: "mosaic-tile-rendering",
      quantity: 48,
      moisturePct: 16.2,
      crackWidthMm: 0.8,
      remedialStrategy: "low-carbon",
      x: 98,
      y: 268,
      inspectorNote: "Infrared thermography confirms air pockets across 48 m2 of west-facing facade tiles.",
    },
    {
      id: "DEF-003",
      zoneId: "podium-deck",
      title: "Failed bitumen waterproofing under planter box causing active seepage to 2/F ceiling",
      severity: "Class B",
      repairMethodId: "waterproofing-membrane",
      quantity: 36,
      moisturePct: 31.0,
      crackWidthMm: 1.2,
      remedialStrategy: "low-carbon",
      x: 274,
      y: 126,
      inspectorNote: "Active staining and efflorescence on underside of slab; moisture meter reads 31%.",
    },
    {
      id: "DEF-004",
      zoneId: "fire-stair-core",
      title: "Warped fire-rated lobby doors at 5/F & 8/F with defective self-closers",
      severity: "Class A",
      repairMethodId: "fire-door-upgrade",
      quantity: 2,
      moisturePct: 11.0,
      crackWidthMm: 0,
      remedialStrategy: "conventional",
      x: 494,
      y: 132,
      inspectorNote: "Doors fail to latch fully; missing intumescent smoke seals compromise 60-min fire compartmentation.",
    },
    {
      id: "DEF-005",
      zoneId: "drainage-stack",
      title: "Severe external corrosion & weeping joint on 100mm cast-iron foul stack",
      severity: "Class B",
      repairMethodId: "drainage-stack-repipe",
      quantity: 18,
      moisturePct: 28.4,
      crackWidthMm: 1.5,
      remedialStrategy: "low-carbon",
      x: 492,
      y: 306,
      inspectorNote: "Pipe wall thinning observed at 3/F–7/F brackets; leakage accelerates adjacent concrete carbonation.",
    },
    {
      id: "DEF-006",
      zoneId: "roof-parapet",
      title: "Hairline shrinkage cracks along north-east roof parapet coping",
      severity: "Class C",
      repairMethodId: "waterproofing-membrane",
      quantity: 22,
      moisturePct: 13.5,
      crackWidthMm: 0.4,
      remedialStrategy: "low-carbon",
      x: 656,
      y: 218,
      inspectorNote: "No structural distress; bundle with main MBIS roof works to save mobilization cost.",
    },
  ]);

  static zoneIds() {
    return SurveyData.ZONES.map((z) => z.id);
  }

  static repairMethodIds() {
    return Object.keys(SurveyData.REPAIR_METHODS);
  }

  static severityLevels() {
    return Object.keys(SurveyData.SEVERITY_RULES);
  }
}
