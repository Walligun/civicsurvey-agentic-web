// Registers CivicSurvey's local-only website actions with the Open Agentic Web runtime.
// Only names listed in agent-manifest.json -> actions.agentTools become website_* tools.

import { App } from "./js/app.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getInspectionStateAction());
    actions.register(SiteActions.getMbisRulesAction());
    actions.register(SiteActions.computeMbisRiskAction());
    actions.register(SiteActions.logDefectPinAction());
    actions.register(SiteActions.updateRemedialPlanAction());
    actions.register(SiteActions.sealTenderDossierAction());
    actions.register(SiteActions.revokeTenderDossierAction());
  }

  static getInspectionStateAction() {
    return {
      name: "get_inspection_state",
      description: "Read the building inspection ledger, zones, repair catalog, HKD BOQ totals, embodied carbon savings, partner links, sealed dossiers, today's date, and current ledger version. Call before answering about defects, costs, carbon, or partner links, and again in each turn that needs the latest version.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getState(),
    };
  }

  static getMbisRulesAction() {
    return {
      name: "get_mbis_rules",
      description: "Read Hong Kong Buildings Ordinance (Cap. 123) MBIS severity classes (Class A, Class B, Class C), statutory rectification windows, and repair method specifications. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getMbisRules(),
    };
  }

  static computeMbisRiskAction() {
    return {
      name: "compute_mbis_risk",
      description: "Estimate HKD cost, embodied CO2e savings, peak electrical tool power (kW), and statutory MBIS rule for a repair method and quantity without changing the floor plan.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["severity", "repairMethodId", "quantity"],
        properties: {
          severity: {
            type: "string",
            enum: App.page.severityLevels(),
            description: "MBIS severity class.",
          },
          repairMethodId: {
            type: "string",
            enum: App.page.repairMethodIds(),
            description: "Repair method id from website_get_inspection_state.",
          },
          quantity: {
            type: "number",
            minimum: 1,
            maximum: 1000,
            description: "Estimated repair quantity in the method's unit.",
          },
          remedialStrategy: {
            type: "string",
            enum: ["low-carbon", "conventional"],
            description: "Material strategy (defaults to low-carbon).",
          },
        },
      },
      execute: (args) => App.page.computeMbisRisk(args),
    };
  }

  static logDefectPinAction() {
    return {
      name: "log_defect_pin",
      description: "Call it only when the visitor asks to log or pin a new defect on the architectural floor plan. Adds one defect to the visible ledger and SVG map, returning the updated version and summary. Does not seal a tender dossier.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["zoneId", "title", "severity", "repairMethodId", "quantity"],
        properties: {
          zoneId: {
            type: "string",
            enum: App.page.zoneIds(),
            description: "Architectural zone id from website_get_inspection_state.",
          },
          title: {
            type: "string",
            minLength: 5,
            maxLength: 140,
            description: "Short engineering description of the defect.",
          },
          severity: {
            type: "string",
            enum: App.page.severityLevels(),
            description: "MBIS severity class.",
          },
          repairMethodId: {
            type: "string",
            enum: App.page.repairMethodIds(),
            description: "Repair method id from website_get_inspection_state.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: 500,
            description: "Whole-number repair quantity.",
          },
          remedialStrategy: {
            type: "string",
            enum: ["low-carbon", "conventional"],
            description: "Material strategy (defaults to low-carbon).",
          },
          moisturePct: {
            type: "number",
            minimum: 0,
            maximum: 100,
            description: "Optional moisture meter reading (%).",
          },
          crackWidthMm: {
            type: "number",
            minimum: 0,
            maximum: 50,
            description: "Optional crack width (mm).",
          },
          inspectorNote: {
            type: "string",
            maxLength: 240,
            description: "Optional field inspection note.",
          },
        },
      },
      execute: (args) => App.page.logDefectPin(args),
    };
  }

  static updateRemedialPlanAction() {
    return {
      name: "update_remedial_plan",
      description: "Call it only when the visitor asks to update an existing defect's material strategy (low-carbon or conventional), severity, or quantity. Returns the new version and recalculated BOQ/carbon totals.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["defectId"],
        properties: {
          defectId: {
            type: "string",
            minLength: 3,
            maxLength: 20,
            description: "Defect id from website_get_inspection_state, such as DEF-004.",
          },
          remedialStrategy: {
            type: "string",
            enum: ["low-carbon", "conventional"],
            description: "Updated material specification.",
          },
          severity: {
            type: "string",
            enum: App.page.severityLevels(),
            description: "Updated MBIS severity class.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: 500,
            description: "Updated repair quantity.",
          },
        },
      },
      execute: (args) => App.page.updateRemedialPlan(args),
    };
  }

  static sealTenderDossierAction() {
    return {
      name: "seal_tender_dossier",
      description: "Seal an irreversible Web Crypto SHA-256 MBIS tender dossier for the current defect ledger. First ask for signatoryName, signatoryRole, and targetTenderCloseDate (YYYY-MM-DD). In the turn you call it, first call website_get_inspection_state and pass its latest version as expectedVersion. The browser asks the visitor to confirm. Issues a private verification PIN directly in sly_data (never ask for or invent a PIN).",
      effect: "irreversible",
      slyData: {
        reads: [],
        writes: ["dossier_secret_pin"],
      },
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["signatoryName", "signatoryRole", "targetTenderCloseDate", "expectedVersion"],
        properties: {
          signatoryName: {
            type: "string",
            minLength: 2,
            maxLength: 80,
            description: "Name of the Registered Inspector or IO Chairperson.",
          },
          signatoryRole: {
            type: "string",
            minLength: 2,
            maxLength: 80,
            description: "Role of the signatory, such as Registered Inspector or IO Chair.",
          },
          targetTenderCloseDate: {
            type: "string",
            format: "date",
            description: "Target tender closing date in YYYY-MM-DD format.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 1,
            description: "Latest ledger version read in this turn from website_get_inspection_state.",
          },
        },
      },
      execute: (args) => App.page.sealTenderDossier(args),
    };
  }

  static revokeTenderDossierAction() {
    return {
      name: "revoke_tender_dossier",
      description: "Revoke a previously sealed MBIS tender dossier. Ask for dossierId and revokeReason. Uses the private dossier_secret_pin held automatically in sly_data when present (never ask the visitor for the PIN). The browser asks the visitor to confirm before revoking.",
      effect: "irreversible",
      slyData: {
        reads: ["dossier_secret_pin"],
        writes: [],
      },
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["dossierId", "revokeReason"],
        properties: {
          dossierId: {
            type: "string",
            minLength: 4,
            maxLength: 32,
            description: "Sealed dossier id from website_get_inspection_state, such as CS-MBIS-0001.",
          },
          revokeReason: {
            type: "string",
            minLength: 4,
            maxLength: 160,
            description: "Short reason for revoking the tender dossier.",
          },
        },
      },
      execute: (args, context) => {
        const pin = context?.slyData?.dossier_secret_pin || null;
        return App.page.revokeTenderDossier(args, pin);
      },
    };
  }
}

export const registerActions = SiteActions.registerActions;
