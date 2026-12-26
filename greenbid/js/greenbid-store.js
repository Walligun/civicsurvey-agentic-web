// Deterministic quote calculation, bulk discount rules, embodied carbon savings,
// and quote-hold reservation store for GreenBid Exchange. No DOM access.

import { GreenBidData } from "./catalog-data.js";

export class GreenBidStore {
  constructor() {
    this.version = 1;
    this.quotes = [];
    this.nextQuoteSeq = 1;
  }

  static formatHkd(n) {
    return `HK$${Math.round(Number(n || 0)).toLocaleString("en-US")}`;
  }

  static itemBySku(sku) {
    return GreenBidData.MATERIALS.find((m) => m.sku === sku) || null;
  }

  static itemByCategory(category) {
    return GreenBidData.MATERIALS.find((m) => m.category === category) || null;
  }

  /**
   * Compute a deterministic eco-material quote with volume discount tiers.
   */
  priceMaterial({ sku, category, quantity }) {
    const item = sku ? GreenBidStore.itemBySku(sku) : GreenBidStore.itemByCategory(category);
    if (!item) {
      return { ok: false, field: "sku", reason: `No eco-material matches sku "${sku || ""}" or category "${category || ""}".` };
    }
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < item.minQty) {
      return { ok: false, field: "quantity", reason: `Minimum order quantity for ${item.sku} is ${item.minQty} ${item.unit}.` };
    }
    if (qty > item.stockAvailable) {
      return { ok: false, field: "quantity", reason: `Requested ${qty} ${item.unit} exceeds current stock (${item.stockAvailable} ${item.unit}).` };
    }
    const discountPct = qty >= 50 ? 6 : qty >= 25 ? 3 : 0;
    const grossEcoHkd = qty * item.ecoUnitRateHkd;
    const discountHkd = Math.round(grossEcoHkd * (discountPct / 100));
    const netEcoHkd = grossEcoHkd - discountHkd;
    const conventionalHkd = qty * item.conventionalBaselineHkd;
    const ecoCo2Kg = qty * item.embodiedCo2KgPerUnit;
    const conventionalCo2Kg = qty * item.conventionalCo2KgPerUnit;
    const co2SavedKg = Math.max(0, conventionalCo2Kg - ecoCo2Kg);
    const co2ReductionPct = Number(((co2SavedKg / conventionalCo2Kg) * 100).toFixed(1));

    return {
      ok: true,
      sku: item.sku,
      category: item.category,
      name: item.name,
      supplier: item.supplier,
      cicRating: item.cicRating,
      unit: item.unit,
      quantity: qty,
      discountPct,
      netEcoHkd,
      netEcoFormatted: GreenBidStore.formatHkd(netEcoHkd),
      conventionalHkd,
      conventionalFormatted: GreenBidStore.formatHkd(conventionalHkd),
      netPremiumHkd: netEcoHkd - conventionalHkd,
      ecoCo2Kg,
      conventionalCo2Kg,
      co2SavedKg,
      co2ReductionPct,
      leadTimeDays: item.leadTimeDays,
      stockRemaining: item.stockAvailable,
    };
  }

  problem(args) {
    const priced = this.priceMaterial({ sku: args.sku, quantity: args.quantity });
    return priced.ok ? null : priced.reason;
  }

  summaryLines(args) {
    const priced = this.priceMaterial({ sku: args.sku, quantity: args.quantity });
    if (!priced.ok) return [priced.reason];
    return [
      `Material: ${priced.name} (${priced.sku})`,
      `Supplier: ${priced.supplier} · CIC ${priced.cicRating}`,
      `Quantity: ${priced.quantity} ${priced.unit} · Lead time: ${priced.leadTimeDays} days`,
      `Quoted Eco Total: ${priced.netEcoFormatted}${priced.discountPct ? ` (includes ${priced.discountPct}% volume discount)` : ""}`,
      `Embodied Carbon Saved: ${priced.co2SavedKg} kg CO2e (-${priced.co2ReductionPct}% vs conventional)`,
      "No online payment is taken here — this locks a 14-day synthetic demo quote hold.",
    ];
  }

  detailErrors(args, details) {
    const errors = {};
    const p = this.problem(args);
    if (p) errors.request = p;
    const name = String(details.contactName || "").trim();
    if (name.length < 2 || name.length > 80) {
      errors.contactName = "Enter a contact name between 2 and 80 characters.";
    }
    const email = String(details.contactEmail || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.contactEmail = "Enter a valid contact email address.";
    }
    return errors;
  }

  checkReserveQuote(args) {
    const priced = this.priceMaterial({ sku: args.sku, quantity: args.quantity });
    if (!priced.ok) return priced;
    const name = String(args.contactName || "").trim();
    if (name.length < 2 || name.length > 80) {
      return { ok: false, field: "contactName", reason: "Contact name must be 2 to 80 characters." };
    }
    const email = String(args.contactEmail || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, field: "contactEmail", reason: "Provide a valid contact email address." };
    }
    const expectedVersion = Number(args.expectedVersion);
    if (args.expectedVersion !== undefined && (!Number.isInteger(expectedVersion) || expectedVersion !== this.version)) {
      return { ok: false, field: "expectedVersion", reason: `Catalog state changed (expected v${args.expectedVersion}, current v${this.version}). Read GreenBid state again.` };
    }
    return {
      ok: true,
      priced,
      contactName: name,
      contactEmail: email,
    };
  }

  reserveQuote(args) {
    const check = this.checkReserveQuote(args);
    if (!check.ok) return check;
    const reference = `GBQ-${String(this.nextQuoteSeq).padStart(4, "0")}`;
    this.nextQuoteSeq += 1;
    const record = {
      reference,
      createdAt: new Date().toISOString(),
      validDays: 14,
      sku: check.priced.sku,
      materialName: check.priced.name,
      supplier: check.priced.supplier,
      quantity: check.priced.quantity,
      unit: check.priced.unit,
      netEcoHkd: check.priced.netEcoHkd,
      netEcoFormatted: check.priced.netEcoFormatted,
      co2SavedKg: check.priced.co2SavedKg,
      leadTimeDays: check.priced.leadTimeDays,
      contactName: check.contactName,
      contactEmail: check.contactEmail,
    };
    this.quotes.unshift(record);
    this.version += 1;
    return {
      ok: true,
      reference: record.reference,
      summary: `${record.quantity} ${record.unit} of ${record.sku} (${record.netEcoFormatted}, saves ${record.co2SavedKg} kg CO2e, ${record.leadTimeDays}-day lead time)`,
      validDays: record.validDays,
      netEcoFormatted: record.netEcoFormatted,
      co2SavedKg: record.co2SavedKg,
      newVersion: this.version,
    };
  }

  submit(request, details) {
    return this.reserveQuote({
      sku: request.sku,
      quantity: request.quantity,
      contactName: details.contactName,
      contactEmail: details.contactEmail,
    });
  }

  publicSnapshot() {
    return {
      site: GreenBidData.SITE_INFO,
      version: this.version,
      materials: GreenBidData.MATERIALS,
      activeQuoteHolds: this.quotes.map((q) => ({
        reference: q.reference,
        sku: q.sku,
        materialName: q.materialName,
        quantity: q.quantity,
        unit: q.unit,
        netEcoFormatted: q.netEcoFormatted,
        co2SavedKg: q.co2SavedKg,
        validDays: q.validDays,
      })),
    };
  }
}
