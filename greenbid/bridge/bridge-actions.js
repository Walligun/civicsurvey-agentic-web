// Actions GreenBid Exchange shares with calling Open Agentic Websites via bridge/action-bridge.html.
// Public catalog & carbon quote reads are open to every site ("*").
// The partner write window is restricted to exact authorized caller origins.

import { GreenBidData } from "../js/catalog-data.js";
import { GreenBidStore } from "../js/greenbid-store.js";
import { QuoteWindow } from "./quote-window.js";

class GreenBidBridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register(GreenBidBridgeActions.getCatalogStateAction());
    actions.register(GreenBidBridgeActions.quoteEcoMaterialAction());
    actions.register(QuoteWindow.definition());
  }

  static getCatalogStateAction() {
    return {
      name: "get_catalog_state",
      description: "Read the public GreenBid CIC-certified low-carbon building repair material catalog, HKD unit rates, embodied CO2e factors, stock levels, and lead times. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: GreenBidBridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => new GreenBidStore().publicSnapshot(),
    };
  }

  static quoteEcoMaterialAction() {
    return {
      name: "quote_eco_material",
      description: "Calculate an itemized HKD eco-material quote with volume discounts (3% at >=25 units, 6% at >=50 units), lead time, and embodied CO2e savings for a material SKU or category. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: GreenBidBridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["quantity"],
        properties: {
          sku: {
            type: "string",
            enum: GreenBidData.skuList(),
            description: "Material SKU from website_get_catalog_state.",
          },
          category: {
            type: "string",
            enum: GreenBidData.categoryList(),
            description: "Repair category if SKU is not supplied.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: 800,
            description: "Order quantity.",
          },
        },
      },
      execute: (args) => new GreenBidStore().priceMaterial(args),
    };
  }
}

export const registerActions = GreenBidBridgeActions.registerActions;
