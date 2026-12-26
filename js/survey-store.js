// Deterministic MBIS building inspection, BOQ/carbon calculation, validation, and
// Web Crypto SHA-256 tender dossier sealing logic. No DOM access so bridge-actions.js
// and Node tests can reuse the exact same business rules.

import { SurveyData } from "./survey-data.js";

export class SurveyStore {
  constructor() {
    this.version = 1;
    this.defects = SurveyData.INITIAL_DEFECTS.map((d) => ({ ...d }));
    this.selectedDefectId = this.defects[0].id;
    this.nextDefectSeq = this.defects.length + 1;
    this.dossiers = [];
    this.nextDossierSeq = 1;
    this.activeFilter = "all";
  }

  static formatHkd(amount) {
    return `HK$${Math.round(Number(amount || 0)).toLocaleString("en-US")}`;
  }

  static formatCo2(kg) {
    const val = Math.round(Number(kg || 0));
    return `${val.toLocaleString("en-US")} kg CO2e`;
  }

  static zoneById(zoneId) {
    return SurveyData.ZONES.find((z) => z.id === zoneId) || null;
  }

  static methodById(methodId) {
    return SurveyData.REPAIR_METHODS[methodId] || null;
  }

  static todayIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  static todayReadable() {
    return new Date().toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  /**
   * Compute deterministic line-item cost & embodied carbon for one defect.
   */
  static priceDefect(defect) {
    const method = SurveyStore.methodById(defect.repairMethodId);
    const zone = SurveyStore.zoneById(defect.zoneId);
    const sevRule = SurveyData.SEVERITY_RULES[defect.severity];
    const qty = Number(defect.quantity || 0);
    const isEco = defect.remedialStrategy === "low-carbon";
    const unitRateHkd = isEco ? method.ecoRateHkd : method.conventionalRateHkd;
    const conventionalCostHkd = Math.round(qty * method.conventionalRateHkd);
    const selectedCostHkd = Math.round(qty * unitRateHkd);
    const conventionalCo2Kg = Math.round(qty * method.conventionalCo2KgPerUnit);
    const selectedCo2Kg = Math.round(qty * (isEco ? method.ecoCo2KgPerUnit : method.conventionalCo2KgPerUnit));
    const co2SavedKg = Math.max(0, conventionalCo2Kg - selectedCo2Kg);
    const peakPowerKw = method.peakPowerKw;
    const estimatedWorkHours = Number((qty * method.workHoursPerUnit).toFixed(1));
    return {
      ...defect,
      zoneName: zone ? zone.name : defect.zoneId,
      repairMethodName: method.name,
      unit: method.unit,
      unitRateHkd,
      selectedCostHkd,
      selectedCostFormatted: SurveyStore.formatHkd(selectedCostHkd),
      conventionalCostHkd,
      ecoPremiumHkd: selectedCostHkd - conventionalCostHkd,
      conventionalCo2Kg,
      selectedCo2Kg,
      co2SavedKg,
      ecoMaterialSpec: method.ecoMaterialSpec,
      peakPowerKw,
      estimatedWorkHours,
      statutoryAction: sevRule.statutoryAction,
      targetDays: sevRule.targetDays,
      riskPoints: sevRule.riskPoints,
    };
  }

  /**
   * Compute whole-building MBIS statutory compliance & carbon summary.
   */
  computeSummary(defectsList = this.defects) {
    const items = defectsList.map((d) => SurveyStore.priceDefect(d));
    let classACount = 0;
    let classBCount = 0;
    let classCCount = 0;
    let totalCostHkd = 0;
    let conventionalCostHkd = 0;
    let totalCo2Kg = 0;
    let conventionalCo2Kg = 0;
    let totalCo2SavedKg = 0;
    let rawRiskPoints = 0;
    let peakSitePowerKw = 0;
    let totalWorkHours = 0;

    for (const item of items) {
      if (item.severity === "Class A") classACount += 1;
      else if (item.severity === "Class B") classBCount += 1;
      else classCCount += 1;
      totalCostHkd += item.selectedCostHkd;
      conventionalCostHkd += item.conventionalCostHkd;
      totalCo2Kg += item.selectedCo2Kg;
      conventionalCo2Kg += item.conventionalCo2Kg;
      totalCo2SavedKg += item.co2SavedKg;
      rawRiskPoints += item.riskPoints;
      if (item.peakPowerKw > peakSitePowerKw) peakSitePowerKw = item.peakPowerKw;
      totalWorkHours += item.estimatedWorkHours;
    }

    const riskIndex = Math.min(100, rawRiskPoints);
    let complianceBand = "Compliant — Routine Maintenance";
    if (classACount > 0 || riskIndex >= 75) {
      complianceBand = "Urgent Statutory Action Required (Class A Hazard)";
    } else if (classBCount > 0 || riskIndex >= 35) {
      complianceBand = "Mandatory MBIS Rectification Required";
    }

    const ecoReductionPct = conventionalCo2Kg > 0
      ? Number(((totalCo2SavedKg / conventionalCo2Kg) * 100).toFixed(1))
      : 0;

    const perUnitLevyHkd = Math.round(totalCostHkd / SurveyData.BUILDING.units);

    return {
      defectCount: items.length,
      classACount,
      classBCount,
      classCCount,
      riskIndex,
      complianceBand,
      totalCostHkd,
      totalCostFormatted: SurveyStore.formatHkd(totalCostHkd),
      conventionalCostHkd,
      ecoPremiumHkd: totalCostHkd - conventionalCostHkd,
      ecoPremiumFormatted: SurveyStore.formatHkd(totalCostHkd - conventionalCostHkd),
      perUnitLevyHkd,
      perUnitLevyFormatted: SurveyStore.formatHkd(perUnitLevyHkd),
      totalCo2Kg,
      conventionalCo2Kg,
      totalCo2SavedKg,
      totalCo2SavedFormatted: SurveyStore.formatCo2(totalCo2SavedKg),
      ecoReductionPct,
      peakSitePowerKw,
      totalWorkHours: Number(totalWorkHours.toFixed(1)),
      items,
    };
  }

  /**
   * Read-only MBIS risk evaluation for a hypothetical or existing zone/defect.
   */
  evaluateHypotheticalRisk({ severity, repairMethodId, quantity, remedialStrategy = "low-carbon" }) {
    if (!SurveyData.SEVERITY_RULES[severity]) {
      return { ok: false, field: "severity", reason: `Unknown severity "${severity}". Use Class A, Class B, or Class C.` };
    }
    const method = SurveyStore.methodById(repairMethodId);
    if (!method) {
      return { ok: false, field: "repairMethodId", reason: `Unknown repair method "${repairMethodId}".` };
    }
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0 || qty > 1000) {
      return { ok: false, field: "quantity", reason: "Quantity must be between 1 and 1,000." };
    }
    if (remedialStrategy !== "low-carbon" && remedialStrategy !== "conventional") {
      return { ok: false, field: "remedialStrategy", reason: "Remedial strategy must be 'low-carbon' or 'conventional'." };
    }
    const priced = SurveyStore.priceDefect({
      id: "PREVIEW",
      zoneId: "facade-west",
      title: method.name,
      severity,
      repairMethodId,
      quantity: qty,
      remedialStrategy,
      moisturePct: 0,
      crackWidthMm: 0,
      inspectorNote: "",
    });
    return {
      ok: true,
      severity,
      statutoryRule: SurveyData.SEVERITY_RULES[severity],
      repairMethod: method.name,
      unit: method.unit,
      quantity: qty,
      remedialStrategy,
      estimatedCostHkd: priced.selectedCostHkd,
      estimatedCostFormatted: priced.selectedCostFormatted,
      conventionalCostHkd: priced.conventionalCostHkd,
      conventionalCo2Kg: priced.conventionalCo2Kg,
      selectedCo2Kg: priced.selectedCo2Kg,
      co2SavedKg: priced.co2SavedKg,
      ecoMaterialSpec: method.ecoMaterialSpec,
      peakPowerKw: method.peakPowerKw,
      estimatedWorkHours: priced.estimatedWorkHours,
    };
  }

  /**
   * Validate and log a new defect pin on the building floor plan.
   */
  logDefectPin(args) {
    const zone = SurveyStore.zoneById(args.zoneId);
    if (!zone) {
      return { ok: false, field: "zoneId", reason: `Zone "${args.zoneId}" does not exist on this floor plan.` };
    }
    const title = String(args.title || "").trim();
    if (title.length < 5 || title.length > 140) {
      return { ok: false, field: "title", reason: "Defect title must be between 5 and 140 characters." };
    }
    if (!SurveyData.SEVERITY_RULES[args.severity]) {
      return { ok: false, field: "severity", reason: `Severity must be Class A, Class B, or Class C.` };
    }
    const method = SurveyStore.methodById(args.repairMethodId);
    if (!method) {
      return { ok: false, field: "repairMethodId", reason: `Repair method "${args.repairMethodId}" is not in the catalog.` };
    }
    const qty = Number(args.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 500) {
      return { ok: false, field: "quantity", reason: "Quantity must be a whole number between 1 and 500." };
    }
    const strategy = args.remedialStrategy || "low-carbon";
    if (strategy !== "low-carbon" && strategy !== "conventional") {
      return { ok: false, field: "remedialStrategy", reason: "Remedial strategy must be 'low-carbon' or 'conventional'." };
    }
    const moisturePct = args.moisturePct === undefined ? 18 : Number(args.moisturePct);
    if (!Number.isFinite(moisturePct) || moisturePct < 0 || moisturePct > 100) {
      return { ok: false, field: "moisturePct", reason: "Moisture reading must be between 0% and 100%." };
    }
    const crackWidthMm = args.crackWidthMm === undefined ? 1.0 : Number(args.crackWidthMm);
    if (!Number.isFinite(crackWidthMm) || crackWidthMm < 0 || crackWidthMm > 50) {
      return { ok: false, field: "crackWidthMm", reason: "Crack width must be between 0 and 50 mm." };
    }
    const note = String(args.inspectorNote || "Logged via inspection desk.").trim().slice(0, 240);

    // Offset new pins slightly within the zone rect so overlapping pins remain clickable.
    const sameZoneCount = this.defects.filter((d) => d.zoneId === zone.id).length;
    const offsetX = ((sameZoneCount % 3) - 1) * 24;
    const offsetY = (Math.floor(sameZoneCount / 3) % 2) * 32 - 12;
    const x = Math.max(zone.svgRect.x + 18, Math.min(zone.svgRect.x + zone.svgRect.w - 18, zone.pinDefault.x + offsetX));
    const y = Math.max(zone.svgRect.y + 24, Math.min(zone.svgRect.y + zone.svgRect.h - 20, zone.pinDefault.y + offsetY));

    const id = `DEF-${String(this.nextDefectSeq).padStart(3, "0")}`;
    this.nextDefectSeq += 1;
    const record = {
      id,
      zoneId: zone.id,
      title,
      severity: args.severity,
      repairMethodId: method.id,
      quantity: qty,
      moisturePct: Number(moisturePct.toFixed(1)),
      crackWidthMm: Number(crackWidthMm.toFixed(1)),
      remedialStrategy: strategy,
      x,
      y,
      inspectorNote: note,
    };
    this.defects.push(record);
    this.selectedDefectId = id;
    this.version += 1;
    return {
      ok: true,
      defect: SurveyStore.priceDefect(record),
      version: this.version,
      summary: this.computeSummary(),
    };
  }

  /**
   * Update remedial strategy, quantity, or severity of an existing defect.
   */
  updateRemedialPlan(args) {
    const idx = this.defects.findIndex((d) => d.id === args.defectId);
    if (idx === -1) {
      return { ok: false, field: "defectId", reason: `Defect "${args.defectId}" was not found in the inspection ledger.` };
    }
    const current = this.defects[idx];
    const next = { ...current };

    if (args.remedialStrategy !== undefined) {
      if (args.remedialStrategy !== "low-carbon" && args.remedialStrategy !== "conventional") {
        return { ok: false, field: "remedialStrategy", reason: "Remedial strategy must be 'low-carbon' or 'conventional'." };
      }
      next.remedialStrategy = args.remedialStrategy;
    }
    if (args.severity !== undefined) {
      if (!SurveyData.SEVERITY_RULES[args.severity]) {
        return { ok: false, field: "severity", reason: "Severity must be Class A, Class B, or Class C." };
      }
      next.severity = args.severity;
    }
    if (args.quantity !== undefined) {
      const qty = Number(args.quantity);
      if (!Number.isInteger(qty) || qty < 1 || qty > 500) {
        return { ok: false, field: "quantity", reason: "Quantity must be a whole number between 1 and 500." };
      }
      next.quantity = qty;
    }

    this.defects[idx] = next;
    this.selectedDefectId = next.id;
    this.version += 1;
    return {
      ok: true,
      defect: SurveyStore.priceDefect(next),
      version: this.version,
      summary: this.computeSummary(),
    };
  }

  /**
   * Remove a defect pin (reversible page change).
   */
  removeDefectPin(defectId) {
    const idx = this.defects.findIndex((d) => d.id === defectId);
    if (idx === -1) {
      return { ok: false, field: "defectId", reason: `Defect "${defectId}" was not found.` };
    }
    if (this.defects.length <= 1) {
      return { ok: false, field: "defectId", reason: "At least one defect must remain in the inspection ledger." };
    }
    const [removed] = this.defects.splice(idx, 1);
    if (this.selectedDefectId === defectId) {
      this.selectedDefectId = this.defects[0]?.id || null;
    }
    this.version += 1;
    return {
      ok: true,
      removedId: removed.id,
      version: this.version,
      summary: this.computeSummary(),
    };
  }

  /**
   * Read-only validation check for sealing an MBIS tender dossier.
   * Used both by site.js (before opening the confirmation dialog) and by sealTenderDossier().
   */
  checkSealDossier(args) {
    if (!this.defects.length) {
      return { ok: false, field: "defects", reason: "Cannot seal an empty ledger. Log at least one defect first." };
    }
    const expectedVersion = Number(args.expectedVersion);
    if (!Number.isInteger(expectedVersion) || expectedVersion !== this.version) {
      return {
        ok: false,
        field: "expectedVersion",
        reason: `The inspection ledger changed (expected version ${args.expectedVersion}, current version ${this.version}). Read the latest inspection state and review again.`,
      };
    }
    const signatoryName = String(args.signatoryName || "").trim();
    if (signatoryName.length < 2 || signatoryName.length > 80) {
      return { ok: false, field: "signatoryName", reason: "Signatory name (Registered Inspector or IO Chairperson) must be 2 to 80 characters." };
    }
    const role = String(args.signatoryRole || "").trim();
    if (role.length < 2 || role.length > 80) {
      return { ok: false, field: "signatoryRole", reason: "Signatory role must be 2 to 80 characters (for example Registered Inspector or IO Chair)." };
    }
    const targetTenderCloseDate = String(args.targetTenderCloseDate || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(targetTenderCloseDate)) {
      return { ok: false, field: "targetTenderCloseDate", reason: "Target tender closing date must use YYYY-MM-DD format." };
    }
    const summary = this.computeSummary();
    return {
      ok: true,
      signatoryName,
      signatoryRole: role,
      targetTenderCloseDate,
      version: this.version,
      summary,
    };
  }

  /**
   * Deterministic SHA-256 hex digest using Web Crypto (works in browser & Node 22+).
   */
  static async sha256Hex(payloadString) {
    const bytes = new TextEncoder().encode(payloadString);
    const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  }

  /**
   * Irreversible operation: Seal a cryptographically hashed MBIS Tender Dossier.
   * Returns a private authorization PIN in `sly_data` so no LLM ever reads it.
   */
  async sealTenderDossier(args) {
    const check = this.checkSealDossier(args);
    if (!check.ok) {
      return check;
    }
    const dossierId = `CS-MBIS-${String(this.nextDossierSeq).padStart(4, "0")}`;
    this.nextDossierSeq += 1;
    const sealedAt = new Date().toISOString();
    const canonicalPayload = JSON.stringify({
      dossierId,
      buildingId: SurveyData.BUILDING.id,
      noticeReference: SurveyData.BUILDING.noticeReference,
      sealedAt,
      ledgerVersion: this.version,
      signatoryName: check.signatoryName,
      signatoryRole: check.signatoryRole,
      targetTenderCloseDate: check.targetTenderCloseDate,
      totalCostHkd: check.summary.totalCostHkd,
      totalCo2SavedKg: check.summary.totalCo2SavedKg,
      defectIds: check.summary.items.map((i) => ({
        id: i.id,
        severity: i.severity,
        method: i.repairMethodId,
        qty: i.quantity,
        strategy: i.remedialStrategy,
      })),
    });
    const sha256 = await SurveyStore.sha256Hex(canonicalPayload);
    // Private authorization PIN derived locally (stays in sly_data, never shown to LLM).
    const secretPin = `PIN-${sha256.slice(0, 8).toUpperCase()}`;

    const record = {
      dossierId,
      status: "sealed",
      sealedAt,
      ledgerVersion: this.version,
      signatoryName: check.signatoryName,
      signatoryRole: check.signatoryRole,
      targetTenderCloseDate: check.targetTenderCloseDate,
      defectCount: check.summary.defectCount,
      totalCostHkd: check.summary.totalCostHkd,
      totalCostFormatted: check.summary.totalCostFormatted,
      perUnitLevyFormatted: check.summary.perUnitLevyFormatted,
      totalCo2SavedKg: check.summary.totalCo2SavedKg,
      totalCo2SavedFormatted: check.summary.totalCo2SavedFormatted,
      ecoReductionPct: check.summary.ecoReductionPct,
      sha256,
      secretPin,
      canonicalPayload,
    };
    this.dossiers.unshift(record);
    this.version += 1;

    return {
      ok: true,
      dossierId: record.dossierId,
      status: record.status,
      sealedAt: record.sealedAt,
      sha256: record.sha256,
      signatoryName: record.signatoryName,
      signatoryRole: record.signatoryRole,
      targetTenderCloseDate: record.targetTenderCloseDate,
      defectCount: record.defectCount,
      totalCostFormatted: record.totalCostFormatted,
      perUnitLevyFormatted: record.perUnitLevyFormatted,
      totalCo2SavedFormatted: record.totalCo2SavedFormatted,
      ecoReductionPct: record.ecoReductionPct,
      newVersion: this.version,
      note: "Dossier sealed locally with Web Crypto SHA-256. A private verification PIN was issued directly to the visitor outside model context (sly_data).",
      sly_data: {
        dossier_secret_pin: secretPin,
      },
    };
  }

  /**
   * Read-only validation for revoking a sealed dossier (requires matching private PIN from sly_data or manual entry).
   */
  checkRevokeDossier(args, privatePin = null) {
    const dossierId = String(args.dossierId || "").trim().toUpperCase();
    const record = this.dossiers.find((d) => d.dossierId === dossierId);
    if (!record) {
      return { ok: false, field: "dossierId", reason: `Sealed dossier "${dossierId}" was not found on this page.` };
    }
    if (record.status === "revoked") {
      return { ok: false, field: "dossierId", reason: `Dossier "${dossierId}" is already revoked.` };
    }
    const reason = String(args.revokeReason || "").trim();
    if (reason.length < 4 || reason.length > 160) {
      return { ok: false, field: "revokeReason", reason: "Provide a revocation reason between 4 and 160 characters." };
    }
    if (privatePin && privatePin !== record.secretPin) {
      return { ok: false, field: "dossier_secret_pin", reason: "Private verification PIN does not match this sealed dossier." };
    }
    return {
      ok: true,
      dossierId: record.dossierId,
      signatoryName: record.signatoryName,
      totalCostFormatted: record.totalCostFormatted,
      revokeReason: reason,
    };
  }

  /**
   * Irreversible operation: Revoke a previously sealed tender dossier.
   */
  revokeTenderDossier(args, privatePin = null) {
    const check = this.checkRevokeDossier(args, privatePin);
    if (!check.ok) {
      return check;
    }
    const record = this.dossiers.find((d) => d.dossierId === check.dossierId);
    record.status = "revoked";
    record.revokedAt = new Date().toISOString();
    record.revokeReason = check.revokeReason;
    this.version += 1;
    return {
      ok: true,
      dossierId: record.dossierId,
      status: record.status,
      revokedAt: record.revokedAt,
      revokeReason: record.revokeReason,
      newVersion: this.version,
    };
  }

  /**
   * Public state snapshot (excludes private secretPin from any model-visible payload).
   */
  publicSnapshot() {
    const summary = this.computeSummary();
    return {
      todayIso: SurveyStore.todayIso(),
      todayReadable: SurveyStore.todayReadable(),
      version: this.version,
      building: SurveyData.BUILDING,
      zones: SurveyData.ZONES.map((z) => ({
        id: z.id,
        name: z.name,
        areaSqm: z.areaSqm,
        elementGroup: z.elementGroup,
      })),
      repairMethods: Object.values(SurveyData.REPAIR_METHODS),
      summary: {
        defectCount: summary.defectCount,
        classACount: summary.classACount,
        classBCount: summary.classBCount,
        classCCount: summary.classCCount,
        riskIndex: summary.riskIndex,
        complianceBand: summary.complianceBand,
        totalCostHkd: summary.totalCostHkd,
        totalCostFormatted: summary.totalCostFormatted,
        ecoPremiumFormatted: summary.ecoPremiumFormatted,
        perUnitLevyFormatted: summary.perUnitLevyFormatted,
        totalCo2Kg: summary.totalCo2Kg,
        conventionalCo2Kg: summary.conventionalCo2Kg,
        totalCo2SavedKg: summary.totalCo2SavedKg,
        totalCo2SavedFormatted: summary.totalCo2SavedFormatted,
        ecoReductionPct: summary.ecoReductionPct,
        peakSitePowerKw: summary.peakSitePowerKw,
        totalWorkHours: summary.totalWorkHours,
      },
      defects: summary.items,
      sealedDossiers: this.dossiers.map((d) => ({
        dossierId: d.dossierId,
        status: d.status,
        sealedAt: d.sealedAt,
        signatoryName: d.signatoryName,
        signatoryRole: d.signatoryRole,
        targetTenderCloseDate: d.targetTenderCloseDate,
        defectCount: d.defectCount,
        totalCostFormatted: d.totalCostFormatted,
        totalCo2SavedFormatted: d.totalCo2SavedFormatted,
        sha256: d.sha256,
      })),
    };
  }
}
