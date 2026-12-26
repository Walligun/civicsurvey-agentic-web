// Public read-only actions shared by CivicSurvey with any calling Open Agentic Website
// via bridge/action-bridge.html. Uses a fresh SurveyStore with zero visitor personal state.

import { SurveyData } from "../js/survey-data.js";
import { SurveyStore } from "../js/survey-store.js";

class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register(BridgeActions.getInspectionStateAction());
    actions.register(BridgeActions.getMbisRulesAction());
    actions.register(BridgeActions.computeMbisRiskAction());
  }

  static getInspectionStateAction() {
    return {
      name: "get_inspection_state",
      description: "Read the public Harbourview Mansion synthetic MBIS inspection summary, zones, repair catalog, HKD BOQ totals, and embodied carbon figures. Changes nothing and exposes no visitor drafts or private PINs.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => {
        const fresh = new SurveyStore();
        return {
          ...fresh.publicSnapshot(),
          partnerLinks: SurveyData.BUILDING.partnerLinks,
        };
      },
    };
  }

  static getMbisRulesAction() {
    return {
      name: "get_mbis_rules",
      description: "Read Hong Kong Buildings Ordinance (Cap. 123) MBIS severity classes (Class A, Class B, Class C), statutory rectification windows, and repair method specifications. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => ({
        scheme: SurveyData.BUILDING.statutoryScheme,
        noticeReference: SurveyData.BUILDING.noticeReference,
        rectificationWindowMonths: SurveyData.BUILDING.statutoryRectificationWindowMonths,
        severityClasses: SurveyData.SEVERITY_RULES,
        repairMethods: Object.values(SurveyData.REPAIR_METHODS),
      }),
    };
  }

  static computeMbisRiskAction() {
    return {
      name: "compute_mbis_risk",
      description: "Estimate HKD cost, embodied CO2e savings, peak electrical tool power (kW), and statutory MBIS rule for a repair method and quantity.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["severity", "repairMethodId", "quantity"],
        properties: {
          severity: {
            type: "string",
            enum: SurveyData.severityLevels(),
            description: "MBIS severity class.",
          },
          repairMethodId: {
            type: "string",
            enum: SurveyData.repairMethodIds(),
            description: "Repair method id.",
          },
          quantity: {
            type: "number",
            minimum: 1,
            maximum: 1000,
            description: "Estimated repair quantity.",
          },
          remedialStrategy: {
            type: "string",
            enum: ["low-carbon", "conventional"],
            description: "Material strategy (defaults to low-carbon).",
          },
        },
      },
      execute: (args) => {
        const fresh = new SurveyStore();
        return fresh.evaluateHypotheticalRisk(args);
      },
    };
  }
}

export const registerActions = BridgeActions.registerActions;
