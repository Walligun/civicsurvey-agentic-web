// Registers GreenBid Exchange's local-only website actions.
import { GreenBidApp } from "./js/app.js";

class GreenBidSiteActions {
  static registerActions(actions) {
    actions.register(GreenBidSiteActions.getCatalogStateAction());
    actions.register(GreenBidSiteActions.quoteEcoMaterialAction());
    actions.register(GreenBidSiteActions.reserveQuoteAction());
  }

  static getCatalogStateAction() {
    return {
      name: "get_catalog_state",
      description: "Read the GreenBid low-carbon repair material catalog, CIC ratings, HKD unit rates, embodied CO2e factors, stock levels, active quote holds, and current version. Call before answering about SKUs, prices, lead times, or stock.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => GreenBidApp.page.getState(),
    };
  }

  static quoteEcoMaterialAction() {
    return {
      name: "quote_eco_material",
      description: "Calculate an itemized HKD quote with volume discounts (3% at >=25 units, 6% at >=50 units), lead time, and embodied CO2e savings for a material SKU or category. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["quantity"],
        properties: {
          sku: {
            type: "string",
            enum: GreenBidApp.page.skuList(),
            description: "Material SKU from website_get_catalog_state.",
          },
          category: {
            type: "string",
            enum: GreenBidApp.page.categoryList(),
            description: "Repair category if SKU is not supplied.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: 800,
            description: "Order quantity in the material's unit.",
          },
        },
      },
      execute: (args) => GreenBidApp.page.quoteMaterial(args),
    };
  }

  static reserveQuoteAction() {
    return {
      name: "reserve_quote",
      description: "Lock an irreversible 14-day synthetic quote hold on GreenBid Exchange. Ask first for sku, quantity, contactName, and contactEmail. In the turn you call it, first call website_get_catalog_state and pass its latest version as expectedVersion. The browser asks the visitor to confirm.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["sku", "quantity", "contactName", "contactEmail", "expectedVersion"],
        properties: {
          sku: {
            type: "string",
            enum: GreenBidApp.page.skuList(),
            description: "Material SKU from website_get_catalog_state.",
          },
          quantity: {
            type: "integer",
            minimum: 1,
            maximum: 800,
            description: "Order quantity.",
          },
          contactName: {
            type: "string",
            minLength: 2,
            maxLength: 80,
            description: "Contact name for the quote hold.",
          },
          contactEmail: {
            type: "string",
            minLength: 5,
            maxLength: 120,
            description: "Contact email for the quote hold.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 1,
            description: "Latest version read in this turn from website_get_catalog_state.",
          },
        },
      },
      execute: (args) => GreenBidApp.page.reserveQuote(args),
    };
  }
}

export const registerActions = GreenBidSiteActions.registerActions;
